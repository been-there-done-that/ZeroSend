<script lang="ts">
    import { IconUpload, IconCheck, IconAlertTriangle, IconArrowRight, IconX, IconDownload, IconFileSpreadsheet, IconChevronDown } from '@tabler/icons-svelte';
    import { goto } from '$app/navigation';
    import { toast } from 'svelte-sonner';
    import { onMount } from 'svelte';
    import { authState } from '$lib/stores/auth.svelte';
    import CustomSelect from '$lib/components/CustomSelect.svelte';
    import CustomCombobox from '$lib/components/CustomCombobox.svelte';


    // ── State ──
    let step = $state(1); // 1: Upload, 2: Map, 3: Preview, 4: Summary
    let isUploading = $state(false);
    let isImporting = $state(false);
    let errorMsg = $state('');

    // Step 1
    let fileInput = $state<HTMLInputElement>();
    let uploadedFileName = $state('');
    let groupName = $state('');
    let groups = $state<any[]>([]);

    // Step 2 — raw data from backend
    let fileHeaders = $state<string[]>([]);
    let fileRows = $state<any[][]>([]);
    let totalRows = $state(0);
    let previewContacts = $state<{ email: string, first_name: string, last_name: string, custom_data?: any, id: string }[]>([]);


    const SYSTEM_FIELDS = [
        { value: '', label: 'Select field' },
        { value: 'email', label: 'email' },
        { value: 'first_name', label: 'firstName' },
        { value: 'last_name', label: 'lastName' },
        { value: '__skip__', label: '— Skip this column —' },
    ];

    
    // Compute options for a specific header, disabling already used fields
    let getAvailableFields = $derived.by(() => (idx: number) => {
        const usedFields = new Set(
            Object.entries(columnMapping)
                .filter(([id, v]) => Number(id) !== idx && v && v !== '__skip__')
                .map(([_, v]) => v)
        );
        
        return SYSTEM_FIELDS.map(f => ({
            ...f,
            disabled: f.value ? usedFields.has(f.value) : false
        }));
    });

    let columnMapping = $state<Record<number, string>>({});


    // Step 3 — results
    let importResult = $state<any>(null);

    // ── Lifecycle ──
    onMount(async () => {
        try {
            const res = await fetch('/api/v1/groups');
            if (res.ok) groups = await res.json();
        } catch (e) { /* ignore */ }
    });

    // ── Auto-mapping heuristic ──
    function autoMap(headers: string[]) {
        const map: Record<number, string> = {};
        const aliases: Record<string, string[]> = {
            email: ['email', 'email_address', 'emailaddress', 'e-mail', 'mail'],
            first_name: ['first_name', 'firstname', 'first name', 'first', 'fname', 'given_name', 'givenname'],
            last_name: ['last_name', 'lastname', 'last name', 'last', 'lname', 'surname', 'family_name', 'familyname'],
        };
        const used = new Set<string>();

        headers.forEach((header, idx) => {
            const normalised = header.toLowerCase().trim();
            let matched = false;
            for (const [field, aliasList] of Object.entries(aliases)) {
                if (!used.has(field) && aliasList.includes(normalised)) {
                    map[idx] = field;
                    used.add(field);
                    matched = true;
                    break;
                }
            }
            if (!matched) {
                map[idx] = '';
            }
        });
        return map;
    }


    const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    let mappedCount = $derived(Object.values(columnMapping).filter(v => v && v !== '__skip__').length);

    let unmappedCount = $derived(Object.values(columnMapping).filter(v => !v).length);
    let hasEmailMapping = $derived(Object.values(columnMapping).includes('email'));

    // ── Handlers ──

    async function handleFileUpload(e: Event) {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;

        uploadedFileName = file.name;
        isUploading = true;
        errorMsg = '';

        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch('/api/v1/imports/parse-file', {
                method: 'POST',
                body: formData
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.detail || 'Failed to parse file');
            }

            const data = await res.json();
            fileHeaders = data.headers;
            fileRows = data.rows;
            totalRows = data.total;

            if (totalRows === 0) throw new Error('No data rows found in file.');

            columnMapping = autoMap(fileHeaders);
            step = 2;
        } catch (e: any) {
            errorMsg = e.message;
            uploadedFileName = '';
        } finally {
            isUploading = false;
        }
    }

    function removeFile() {
        uploadedFileName = '';
        fileHeaders = [];
        fileRows = [];
        totalRows = 0;
        columnMapping = {};
        if (fileInput) fileInput.value = '';
        previewContacts = [];
        columnMapping = {};
        errorMsg = '';
    }
    async function handleNextStep() {
        if (!hasEmailMapping) {
            errorMsg = 'You must map at least one column to "email".';
            return;
        }

        const emailIdx = fileHeaders.findIndex((_, i) => columnMapping[i] === 'email');
        const firstNameIdx = fileHeaders.findIndex((_, i) => columnMapping[i] === 'first_name');
        const lastNameIdx = fileHeaders.findIndex((_, i) => columnMapping[i] === 'last_name');

        previewContacts = fileRows.map((row, i) => {
            const custom_data: Record<string, any> = {};
            for (let j = 0; j < fileHeaders.length; j++) {
                const mapping = columnMapping[j];
                if (mapping && !['email', 'first_name', 'last_name', '__skip__'].includes(mapping)) {
                    custom_data[mapping] = row[j];
                }
            }

            return {
                id: Math.random().toString(36).substr(2, 9),
                email: (row[emailIdx] ?? '').toString().trim(),
                first_name: firstNameIdx >= 0 ? (row[firstNameIdx] ?? '').toString().trim() : '',
                last_name: lastNameIdx >= 0 ? (row[lastNameIdx] ?? '').toString().trim() : '',
                custom_data: Object.keys(custom_data).length > 0 ? custom_data : undefined
            };
        });

        step = 3;
        errorMsg = '';
    }

    async function handleStartImport() {
        const validContacts = previewContacts.filter(c => validateEmail(c.email));
        if (validContacts.length === 0) {
            errorMsg = 'No valid email addresses found to import.';
            return;
        }

        isImporting = true;

        errorMsg = '';

        try {
            const contacts = previewContacts
                .filter(c => validateEmail(c.email))
                .map(({ id, ...rest }) => rest);


            // Create group if needed
            let group_ids: string[] = [];
            if (groupName.trim()) {
                const existingGroup = groups.find(g => g.name.toLowerCase() === groupName.trim().toLowerCase());
                if (existingGroup) {
                    group_ids.push(existingGroup.id);
                } else {
                    const groupRes = await fetch('/api/v1/groups', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name: groupName.trim() })
                    });
                    if (groupRes.ok) {
                        const groupData = await groupRes.json();
                        group_ids.push(groupData.id);
                    }
                }
            }


            const res = await fetch('/api/v1/imports/bulk', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contacts, group_ids: group_ids.length > 0 ? group_ids : undefined })
            });

            const result = await res.json();
            importResult = result;

            toast.success(`Imported ${importResult.added} contacts!`);
            step = 4;

        } catch (e: any) {
            errorMsg = e.message;
        } finally {
            isImporting = false;
        }
    }
</script>

<div class="max-w-3xl mx-auto px-4 sm:px-6 py-12">
    <!-- Header -->
    <div class="mb-8 flex items-end justify-between">
        <div>
            <h1 class="text-[22px] font-semibold text-foreground mb-1.5 tracking-tight">Import Contacts</h1>
            <p class="text-[13px] text-muted-foreground">Add contacts to your audience via CSV, XLSX, or JSON.</p>
        </div>
        {#if step < 4}
            <button 
                onclick={() => goto('/d/contacts')} 
                class="text-[11px] font-bold tracking-widest uppercase text-muted-foreground hover:text-foreground transition-all"
            >
                Cancel
            </button>
        {/if}
    </div>


    {#if errorMsg}
        <div class="mb-6 bg-red-500/10 border border-red-500/20 p-4 rounded-xl flex items-start gap-3">
            <IconAlertTriangle class="text-red-500 flex-shrink-0 mt-0.5" size={18} />
            <div class="flex-1">
                <p class="text-[13px] text-red-400">{errorMsg}</p>
            </div>
            <button onclick={() => errorMsg = ''} class="text-red-400 hover:text-red-300">
                <IconX size={16} />
            </button>
        </div>
    {/if}

    <!-- Wizard Steps -->
    <div class="space-y-0">

        <!-- ╔═══════════════════════════════════╗ -->
        <!-- ║  STEP 1 — Upload your file        ║ -->
        <!-- ╚═══════════════════════════════════╝ -->
        <div class="flex gap-6 pb-10 {step !== 1 ? 'opacity-30 pointer-events-none' : ''}">
            <div class="flex flex-col items-center pt-1">
                <div class="w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold {step > 1 ? 'bg-green-500/15 text-green-500 border border-green-500/30' : 'bg-foreground text-background'}">
                    {#if step > 1}<IconCheck size={16} />{:else}1{/if}
                </div>
                <div class="w-px flex-1 bg-border-subtle mt-3"></div>
            </div>
            <div class="flex-1 pt-1">
                <h2 class="text-[15px] font-semibold {step === 1 ? 'text-foreground' : 'text-muted-foreground'} mb-1">Upload your file</h2>
                <p class="text-[13px] text-muted-foreground mb-6">Make sure your file is formatted correctly. <a href="/api/v1/imports/template" download="contacts_template.csv" class="text-foreground underline underline-offset-4 decoration-border-subtle hover:decoration-foreground transition-colors">Download CSV template</a>.</p>

                <div class="flex gap-4 items-start">
                    {#if !uploadedFileName}
                        <input 
                            type="file" 
                            accept=".csv,.xlsx,.json" 
                            class="hidden" 
                            bind:this={fileInput}
                            onchange={handleFileUpload}
                        />
                        <button 
                            onclick={() => fileInput?.click()}
                            disabled={isUploading}
                            class="w-full border-2 border-dashed border-border-subtle rounded-xl p-8 flex flex-col items-center justify-center text-center hover:border-muted-foreground hover:bg-hover/30 transition-all cursor-pointer group disabled:opacity-50 disabled:cursor-wait"
                        >
                            <div class="w-12 h-12 bg-surface border border-border-subtle rounded-lg flex items-center justify-center text-muted-foreground mb-3 shadow-sm group-hover:border-muted-foreground transition-colors">
                                {#if isUploading}
                                    <div class="w-6 h-6 border-2 border-border-subtle border-t-foreground rounded-full animate-spin"></div>
                                {:else}
                                    <IconFileSpreadsheet size={24} stroke={1.5} />
                                {/if}
                            </div>
                            <span class="text-[13px] font-medium text-foreground">
                                {#if isUploading}Parsing file…{:else}Select a file to upload{/if}
                            </span>
                            <span class="text-[11px] text-muted-foreground mt-1">or drag and drop your CSV, XLSX, or JSON file here.</span>
                        </button>
                    {:else}
                        <div class="flex-1 border border-border-subtle rounded-xl p-4 flex items-center justify-between bg-surface">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 bg-background border border-border-subtle rounded-lg flex items-center justify-center text-muted-foreground shadow-sm">
                                    <IconFileSpreadsheet size={20} stroke={1.5} />
                                </div>
                                <span class="text-[13px] font-medium text-foreground">{uploadedFileName}</span>
                            </div>
                            <button onclick={removeFile} class="w-7 h-7 rounded-full flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-500 transition-all">
                                <IconX size={16} />
                            </button>
                        </div>
                    {/if}
                </div>
            </div>
        </div>


        <!-- ╔═══════════════════════════════════╗ -->
        <!-- ║  STEP 2 — Map the fields          ║ -->
        <!-- ╚═══════════════════════════════════╝ -->
        <div class="flex gap-6 pb-10 {step < 2 ? 'opacity-30 pointer-events-none' : ''} {step > 2 ? 'opacity-50 pointer-events-none' : ''}">
            <div class="flex flex-col items-center pt-1">
                <div class="w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold {step > 2 ? 'bg-green-500/15 text-green-500 border border-green-500/30' : step === 2 ? 'bg-foreground text-background' : 'bg-surface border border-border-subtle text-muted-foreground'}">
                    {#if step > 2}<IconCheck size={16} />{:else}2{/if}
                </div>
                <div class="w-px flex-1 bg-border-subtle mt-3"></div>
            </div>
            <div class="flex-1 pt-1">
                <h2 class="text-[15px] font-semibold text-foreground mb-1">Map the fields</h2>
                <p class="text-[13px] text-muted-foreground mb-4">Match the columns from your uploaded file to the correct fields in ZeroSend.</p>

                {#if step >= 2 && fileHeaders.length > 0}
                    <div class="flex items-center gap-4 mb-4 text-[12px]">
                        <span class="flex items-center gap-1.5 text-green-500 font-medium">
                            <IconCheck size={14} /> {mappedCount} Mapped
                        </span>
                        {#if unmappedCount > 0}
                            <span class="flex items-center gap-1.5 text-amber-500 font-medium">
                                <IconAlertTriangle size={14} /> {unmappedCount} Unmapped
                            </span>
                        {/if}
                        <span class="ml-auto text-muted-foreground">We found <strong class="text-foreground">{totalRows}</strong> contacts to import</span>
                    </div>

                    <div class="border border-border-subtle rounded-xl bg-background shadow-sm overflow-visible">
                        <div class="grid grid-cols-12 gap-0 bg-surface px-6 py-2 border-b border-border-subtle items-center rounded-t-xl">
                            <div class="col-span-5 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Field From File</div>
                            <div class="col-span-4 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Map To Field</div>
                            <div class="col-span-3 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Status</div>
                        </div>
                        {#each fileHeaders as header, idx}
                            <div class="grid grid-cols-12 gap-0 px-6 py-1 border-b border-border-subtle/50 last:border-b-0 items-center min-h-[48px] last:rounded-b-xl">
                                <div class="col-span-5 flex items-center gap-2">
                                    {#if columnMapping[idx] && columnMapping[idx] !== '__skip__'}
                                        <div class="w-4 h-4 rounded-full bg-green-500/10 flex items-center justify-center flex-shrink-0 border border-green-500/20"><IconCheck size={10} class="text-green-500" /></div>
                                    {:else if columnMapping[idx] === '__skip__'}
                                        <div class="w-4 h-4 rounded-full bg-surface border border-border-subtle flex items-center justify-center flex-shrink-0"><IconX size={10} class="text-muted-foreground" /></div>
                                    {:else}
                                        <div class="w-4 h-4 rounded-full bg-amber-500/10 flex items-center justify-center flex-shrink-0 border border-amber-500/20"><IconAlertTriangle size={10} class="text-amber-500" /></div>
                                    {/if}
                                    <span class="text-[13px] font-medium text-foreground truncate max-w-[180px]">{header}</span>
                                </div>
                                <div class="col-span-4 pr-6">
                                    <CustomSelect
                                        bind:value={columnMapping[idx]}
                                        options={getAvailableFields(idx)}
                                        placeholder="Select field"
                                    />
                                </div>

                                <div class="col-span-3 flex items-center">
                                    {#if columnMapping[idx] && columnMapping[idx] !== '__skip__'}
                                        <span class="text-[10px] font-bold text-green-500 uppercase tracking-[0.1em] px-2 py-0.5 bg-green-500/10 rounded-full border border-green-500/20">Mapped</span>
                                    {:else if columnMapping[idx] === '__skip__'}
                                        <span class="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.1em] px-2 py-0.5 bg-surface rounded-full border border-border-subtle">Skipped</span>
                                    {:else}
                                        <span class="text-[10px] font-bold text-amber-500 uppercase tracking-[0.1em] px-2 py-0.5 bg-amber-500/10 rounded-full border border-amber-500/20">Unmapped</span>
                                    {/if}
                                </div>
                            </div>
                        {/each}
                    </div>

                    <div class="mt-6 flex items-center justify-between">
                        <button 
                            onclick={() => step = 1}
                            class="text-[11px] font-bold tracking-widest uppercase text-muted-foreground hover:text-foreground transition-all"
                        >
                            Back to Upload
                        </button>
                        <button 
                            onclick={handleNextStep}
                            disabled={!hasEmailMapping}
                            class="flex items-center justify-center gap-2 px-5 py-2 text-[11px] font-bold tracking-widest uppercase text-background bg-foreground border border-foreground rounded hover:bg-foreground/90 transition-all disabled:opacity-20 shadow-sm active:scale-[0.98]"
                        >
                            Next: Preview Data <IconArrowRight size={14} />
                        </button>
                    </div>
                {/if}
            </div>
        </div>

        <!-- ╔═══════════════════════════════════╗ -->
        <!-- ║  STEP 3 — Preview & Edit          ║ -->
        <!-- ╚═══════════════════════════════════╝ -->
        <div class="flex gap-6 pb-10 {step !== 3 ? 'opacity-30 pointer-events-none' : ''}">
            <div class="flex flex-col items-center pt-1">
                <div class="w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold {step > 3 ? 'bg-green-500/15 text-green-500 border border-green-500/30' : step === 3 ? 'bg-foreground text-background' : 'bg-surface border border-border-subtle text-muted-foreground'}">
                    {#if step > 3}<IconCheck size={16} />{:else}3{/if}
                </div>
                <div class="w-px flex-1 bg-border-subtle mt-3"></div>
            </div>
            <div class="flex-1 pt-1">
                <h2 class="text-[15px] font-semibold {step === 3 ? 'text-foreground' : 'text-muted-foreground'} mb-1">Preview and edit contacts</h2>
                <p class="text-[13px] text-muted-foreground mb-4">Review and fix any issues before starting the final import.</p>

                {#if step === 3}
                    <div class="border border-border-subtle rounded-xl bg-background overflow-hidden">
                        <div class="grid grid-cols-12 gap-0 bg-surface px-4 py-2 border-b border-border-subtle items-center">
                            <div class="col-span-5 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Email</div>
                            <div class="col-span-3 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">First Name</div>
                            <div class="col-span-4 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Last Name</div>
                        </div>
                        <div class="max-h-[300px] overflow-y-auto">
                            {#each previewContacts as contact}
                                <div class="grid grid-cols-12 gap-2 px-4 py-1.5 border-b border-border-subtle/50 last:border-b-0 items-center">
                                    <div class="col-span-5 relative">
                                        {#if !validateEmail(contact.email)}
                                            <IconAlertTriangle size={12} class="absolute right-2 top-1/2 -translate-y-1/2 text-amber-500" />
                                        {/if}
                                        <input 
                                            bind:value={contact.email}
                                            class="w-full bg-transparent border-none text-[13px] py-1 focus:ring-1 focus:ring-indigo-500 rounded px-1 {validateEmail(contact.email) ? 'text-foreground' : 'text-amber-500 bg-amber-500/5'}"
                                        />
                                    </div>
                                    <div class="col-span-3">
                                        <input 
                                            bind:value={contact.first_name}
                                            class="w-full bg-transparent border-none text-[13px] py-1 focus:ring-1 focus:ring-indigo-500 rounded px-1"
                                        />
                                    </div>
                                    <div class="col-span-4">
                                        <input 
                                            bind:value={contact.last_name}
                                            class="w-full bg-transparent border-none text-[13px] py-1 focus:ring-1 focus:ring-indigo-500 rounded px-1"
                                        />
                                    </div>
                                </div>
                            {/each}
                        </div>
                    </div>

                    <div class="mt-8 mb-6 flex flex-col items-end gap-1.5 px-1">
                        <div class="flex items-center gap-3 text-[13px]">
                            <span class="text-muted-foreground">Total contacts found in file</span>
                            <span class="font-bold text-foreground tabular-nums w-12 text-right">{previewContacts.length}</span>
                        </div>
                        <div class="flex items-center gap-3 text-[13px]">
                            <span class="text-green-600/70 font-medium">Valid contacts ready for import</span>
                            <span class="font-bold text-green-500 tabular-nums w-12 text-right">{previewContacts.filter(c => validateEmail(c.email)).length}</span>
                        </div>
                        <div class="flex items-center gap-3 text-[13px]">
                            <span class="text-red-500/60 font-medium">Invalid rows (will be skipped)</span>
                            <span class="font-bold text-red-500 tabular-nums w-12 text-right">{previewContacts.filter(c => !validateEmail(c.email)).length}</span>
                        </div>
                    </div>

                    <div class="p-5 bg-surface border border-border-subtle rounded-xl flex items-center justify-between shadow-sm z-30 relative">
                        <div class="flex items-end gap-6 flex-1">
                            <div class="w-64">
                                <label class="block text-[10px] font-bold tracking-widest uppercase text-muted-foreground mb-1.5 px-1" for="importGroup">Save Contacts Into</label>
                                <CustomCombobox
                                    bind:value={groupName}
                                    options={[...groups.map(g => ({ value: g.name, label: g.name }))]}
                                    allowCustom={true}
                                    placeholder="Global Contacts (No Group)"
                                />
                            </div>
                            <div class="flex-1 max-w-sm">
                                <button 
                                    onclick={handleStartImport}
                                    disabled={isImporting || !previewContacts.some(c => validateEmail(c.email))}
                                    class="w-full h-[38px] flex items-center justify-center gap-2 px-6 py-2 text-[11px] font-bold tracking-widest uppercase text-background bg-foreground border border-foreground rounded hover:bg-foreground/90 transition-all disabled:opacity-20 shadow-sm active:scale-[0.98]"
                                >
                                    {#if isImporting}
                                        <div class="w-3 h-3 border-2 border-background/30 border-t-background rounded-full animate-spin"></div>
                                        Processing...
                                    {:else}
                                        Start Importing <IconArrowRight size={14} />
                                    {/if}
                                </button>
                            </div>
                        </div>
                    </div>

                    <button 
                        onclick={() => step = 2}
                        class="mt-4 text-[11px] font-bold tracking-widest uppercase text-muted-foreground hover:text-foreground transition-all"
                    >
                        Back to Mapping
                    </button>
                {/if}
            </div>
        </div>

        <!-- ╔═══════════════════════════════════╗ -->
        <!-- ║  STEP 4 — Import Summary          ║ -->
        <!-- ╚═══════════════════════════════════╝ -->
        <div class="flex gap-6 pb-4 {step !== 4 ? 'opacity-30 pointer-events-none' : ''}">
            <div class="flex flex-col items-center pt-1">
                <div class="w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold {step === 4 ? 'bg-green-500/15 text-green-500 border border-green-500/30' : 'bg-surface border border-border-subtle text-muted-foreground'}">
                    {#if step === 4}<IconCheck size={16} />{:else}4{/if}
                </div>
            </div>
            <div class="flex-1 pt-1">
                <h2 class="text-[15px] font-semibold {step === 4 ? 'text-foreground' : 'text-muted-foreground'} mb-1">Import summary</h2>

                {#if step === 4 && importResult}
                    <div class="mt-6 max-w-2xl bg-transparent relative overflow-hidden">
                        
                        <div class="flex items-start gap-4 mb-6">
                            <div class="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white flex-shrink-0 shadow-sm">
                                <svg class="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                                </svg>
                            </div>
                            <div class="pt-0.5">
                                <div class="text-[14px] text-foreground flex items-baseline gap-1.5">
                                    <span class="font-bold">ZeroSend</span> 
                                    <span class="text-muted-foreground font-mono text-[11px] opacity-70">&lt;no-reply@zerosend.com&gt;</span>
                                </div>
                                <div class="text-[11px] text-muted-foreground mt-0.5 font-medium flex items-center gap-1 cursor-pointer w-max hover:text-foreground">to me <IconChevronDown size={10} /></div>
                            </div>
                        </div>

                        <div class="text-[14px] font-mono text-foreground leading-relaxed pb-4">
                            <p class="mb-5">Hi {#if authState.user?.name}@{authState.user.name.split(' ')[0].toLowerCase()}{:else}there{/if},</p>
                            <p class="mb-5">The contact import process has finished successfully.</p>
                            
                            <ul class="list-disc pl-5 mb-6 space-y-2.5 marker:text-foreground font-mono">
                                <li><strong class="font-bold text-foreground">Total records found:</strong> {importResult.total}</li>
                                <li><strong class="font-bold text-foreground">Imported:</strong> {importResult.added}</li>
                                <li><strong class="font-bold text-foreground">Skipped/Failed:</strong> {importResult.skipped}</li>
                                <li><strong class="font-bold text-foreground">Duplicates updated:</strong> {importResult.duplicates}</li>
                            </ul>

                            {#if groupName}
                                <div class="mb-8 text-indigo-600 font-mono text-[13px] flex items-center gap-2">
                                    <IconCheck size={16} stroke={2.5} /> 
                                    <span>Added to <strong class="font-bold">{groupName}</strong> list.</span>
                                </div>
                            {/if}

                            <p class="mb-8 text-[13px] font-mono mt-4 text-muted-foreground">You can view or manage them from your Contacts page.</p>

                            <div class="flex items-center gap-4 border-t border-border-subtle pt-6 mt-4">
                                <button
                                    onclick={() => goto('/d/contacts')}
                                    class="px-5 py-2.5 text-[11px] font-bold tracking-widest uppercase text-background bg-[#131B2A] border border-[#131B2A] rounded hover:opacity-90 transition-all shadow-sm active:scale-[0.98] flex items-center gap-2"
                                >
                                    VIEW CONTACTS <IconArrowRight size={14} />
                                </button>
                                <button
                                    onclick={() => {
                                        step = 1;
                                        removeFile();
                                    }}
                                    class="px-5 py-2.5 text-[11px] font-bold tracking-widest uppercase text-muted-foreground hover:text-foreground transition-all"
                                >
                                    IMPORT MORE
                                </button>
                            </div>
                        </div>
                    </div>
                {/if}
            </div>
        </div>
    </div>
</div>
