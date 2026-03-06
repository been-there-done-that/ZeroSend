<script lang="ts">
    import { onMount } from 'svelte';
    import { 
        IconUsers, IconPlus, IconUpload, IconChevronDown, 
        IconDotsVertical, IconArrowLeft, IconEdit, IconTrash,
        IconFolder, IconFolderOpen
    } from '@tabler/icons-svelte';
    import { slide } from 'svelte/transition';
    import { goto } from '$app/navigation';
    import { toast } from 'svelte-sonner';

    type ViewState = 'overview' | 'detail';
    type Contact = {
        id: string;
        email: string;
        first_name?: string;
        last_name?: string;
        unsubscribed: boolean;
        created_at: string;
        updated_at: string;
    };
    type Group = {
        id: string;
        name: string;
        contact_count: number;
    };

    let view: ViewState = 'overview';
    let contacts: Contact[] = [];
    let groups: Group[] = [];
    let selectedItem: { id: string, name: string, type: 'global' | 'group' } | null = null;
    let isLoading = true;
    let isDetailLoading = false;

    // Accordion state
    let expandedGroupId: string | null = null;
    let groupPreviews: Record<string, Contact[]> = {};
    let loadingPreviews: Record<string, boolean> = {};

    // Dropdowns
    let showAddDropdown = false;

    onMount(fetchOverview);

    async function fetchOverview() {
        isLoading = true;
        try {
            const [contactsRes, groupsRes] = await Promise.all([
                fetch('/api/v1/contacts'),
                fetch('/api/v1/groups')
            ]);
            
            if (contactsRes.ok) contacts = await contactsRes.json();
            if (groupsRes.ok) groups = await groupsRes.json();
        } catch (err) {
            toast.error("Failed to load audience data");
        } finally {
            isLoading = false;
        }
    }

    async function selectCategory(id: string, name: string, type: 'global' | 'group') {
        selectedItem = { id, name, type };
        view = 'detail';
        isDetailLoading = true;
        
        try {
            const url = type === 'global' ? '/api/v1/contacts' : `/api/v1/groups/${id}/contacts`;
            const res = await fetch(url);
            if (res.ok) {
                contacts = await res.json();
            }
        } catch (err) {
            toast.error("Failed to load contacts for this group");
        } finally {
            isDetailLoading = false;
        }
    }

    async function toggleGroup(id: string) {
        if (expandedGroupId === id) {
            expandedGroupId = null;
            return;
        }
        expandedGroupId = id;
        
        if (!groupPreviews[id]) {
            loadingPreviews[id] = true;
            try {
                const res = await fetch(`/api/v1/groups/${id}/contacts`);
                if (res.ok) {
                    const data = await res.json();
                    groupPreviews[id] = data.slice(0, 5);
                }
            } catch (err) {
                toast.error("Failed to preview contacts.");
            } finally {
                loadingPreviews[id] = false;
            }
        }
    }

    async function deleteContact(id: string) {
        if (!confirm("Are you sure you want to delete this contact?")) return;
        
        try {
            const res = await fetch(`/api/v1/contacts/${id}`, { method: 'DELETE' });
            if (res.ok) {
                toast.success("Contact deleted");
                contacts = contacts.filter(c => c.id !== id);
                // Update counts in background
                fetchOverview();
            } else {
                throw new Error("Failed to delete");
            }
        } catch (err) {
            toast.error("Error deleting contact");
        }
    }

    function formatDate(dateStr: string) {
        if (!dateStr) return '—';
        const d = new Date(dateStr);
        return d.toLocaleDateString(undefined, { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function toggleAdd() { showAddDropdown = !showAddDropdown; }
    function closeDropdowns() { showAddDropdown = false; }
</script>

<svelte:window on:click={(e) => {
    const target = e.target as HTMLElement;
    if (!target.closest('.dropdown-trigger')) closeDropdowns();
}} />

<div class="max-w-6xl mx-auto px-4 sm:px-6">
    <div class="mb-8 flex items-end justify-between">
        <div>
            {#if view === 'detail'}
                <button 
                    on:click={() => { view = 'overview'; selectedItem = null; fetchOverview(); }}
                    class="flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors mb-2"
                >
                    <IconArrowLeft size={14} /> Back to Overview
                </button>
                <h1 class="text-[22px] font-semibold text-foreground tracking-tight">
                    {selectedItem?.name}
                </h1>
            {:else}
                <h1 class="text-[22px] font-semibold text-foreground tracking-tight">Audience</h1>
            {/if}
        </div>

        <div class="flex items-center gap-3">
            <div class="relative dropdown-trigger">
                <button 
                    on:click={toggleAdd}
                    class="flex items-center gap-2 px-4 py-2 text-[11px] font-bold tracking-widest uppercase text-background bg-foreground border border-foreground rounded hover:opacity-90 transition-opacity shadow-sm"
                >
                    Add Contacts <IconChevronDown size={14} />
                </button>
                {#if showAddDropdown}
                    <div class="absolute right-0 mt-2 w-48 bg-background border border-border-subtle rounded-lg shadow-xl z-50 overflow-hidden py-1">
                        <button 
                            on:click={() => goto('/d/contacts/import')}
                            class="w-full text-left px-4 py-2.5 text-[13px] hover:bg-hover transition-colors flex items-center gap-2"
                        >
                            <IconUpload size={14} class="opacity-50" /> Import File
                        </button>
                        <button class="w-full text-left px-4 py-2.5 text-[13px] hover:bg-hover transition-colors flex items-center gap-2">
                            <IconPlus size={14} class="opacity-50" /> Add Manually
                        </button>
                    </div>
                {/if}
            </div>
        </div>
    </div>

    {#if view === 'overview'}
        <div class="space-y-0.5 relative pl-4">
            <!-- Continuous vertical tree trunk from root to the child groups container -->
            <!-- Root icon center: pl-4(16) + px-5(20) + 5px(w-2.5 center) = 41px absolute, or 25px relative to this pl-4 wrapper -->
            <div class="absolute left-[25px] top-[40px] h-[36px] w-px bg-border-subtle z-0"></div>

            <!-- Global Contacts (Root Node) -->
            <button 
                on:click={() => selectCategory('all', 'Global Contacts', 'global')}
                class="w-full text-left bg-background border border-border-subtle rounded-md px-5 py-4 hover:bg-muted/30 transition-colors group flex items-center justify-between relative z-10"
            >
                <div>
                    <div class="flex items-center gap-2 mb-1.5">
                        <IconFolder size={12} class="text-muted-foreground/50 group-hover:text-foreground transition-colors" />
                        <span class="text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Global List</span>
                    </div>
                    <h3 class="text-[16px] font-medium text-foreground">Global Contacts</h3>
                    <p class="text-[12px] text-muted-foreground mt-0.5">All subscribers across all lists.</p>
                </div>
                <div class="text-right">
                    <div class="text-[20px] font-bold text-foreground font-mono leading-none">
                        {isLoading ? '...' : contacts.length}
                    </div>
                    <div class="text-[10px] text-muted-foreground uppercase tracking-widest mt-1 opacity-70">Total Items</div>
                </div>
            </button>

            <!-- Grouped by Name (Lists - Child Nodes) -->
            <div class="pt-6 relative z-10">
                <div class="pl-8 relative">
                    {#if isLoading}
                        {#each Array(3) as _}
                            <div class="h-10 bg-surface/30 rounded-md animate-pulse ml-4 mb-1"></div>
                        {/each}
                    {:else}
                        {#each groups as group, index}
                            {@const isLastGroup = index === groups.length - 1}
                            <div class="relative flex flex-col mb-1">
                                <!-- Vertical continuous line connecting downwards -->
                                <!-- Center of root is 25px. The pl-8 adds 32px. So we offset by 25-32 = -7px to align. -->
                                {#if !isLastGroup}
                                    <div class="absolute -left-[7px] top-0 bottom-[-4px] border-l border-border-subtle z-0"></div>
                                {/if}
                                <!-- L-shaped tree branch for this specific group -->
                                <div class="absolute -left-[7px] top-0 w-[11px] h-[22px] border-l border-b border-border-subtle rounded-bl-[6px] z-0"></div>
                                
                                <div class="relative z-10">
                                    <button 
                                        on:click={() => toggleGroup(group.id)}
                                        class="w-full text-left flex items-center justify-between px-3 py-2.5 rounded-md {expandedGroupId === group.id ? 'bg-muted/40 font-medium' : 'hover:bg-muted/30'} transition-colors group"
                                    >
                                        <div class="flex items-center gap-3">
                                            {#if expandedGroupId === group.id}
                                                <IconFolderOpen size={16} class="text-indigo-500" stroke={1.5} />
                                            {:else}
                                                <IconFolder size={16} class="text-emerald-500 opacity-70 group-hover:opacity-100 transition-opacity" stroke={1.5} />
                                            {/if}
                                            <span class="text-[14px] font-medium text-foreground group-hover:text-indigo-600 transition-colors">{group.name}</span>
                                        </div>
                                        <div class="flex items-center gap-2">
                                            <div class="font-mono text-[12px] text-muted-foreground mr-1">
                                                {group.contact_count} <span class="uppercase tracking-widest text-[9px] ml-1 opacity-70 pr-2 border-r border-border-subtle">contacts</span>
                                            </div>
                                            <IconChevronDown size={14} class="text-muted-foreground transition-transform duration-200 {expandedGroupId === group.id ? 'rotate-180' : ''}" />
                                        </div>
                                    </button>

                                    <!-- Accordion Content -->
                                    {#if expandedGroupId === group.id}
                                        <div class="mb-2 pl-3" transition:slide={{ duration: 250, axis: 'y' }}>
                                            {#if loadingPreviews[group.id]}
                                                <div class="py-6 flex justify-center">
                                                    <div class="animate-spin h-4 w-4 border-2 border-indigo-500 border-t-transparent rounded-full"></div>
                                                </div>
                                            {:else if groupPreviews[group.id]}
                                                {#if groupPreviews[group.id].length === 0}
                                                    <div class="py-4 text-[12px] text-muted-foreground italic text-center">No contacts in this group yet.</div>
                                                {:else}
                                                    <div class="py-1">
                                                        {#each groupPreviews[group.id] as contact, cIdx}
                                                            {@const isLastPreview = cIdx === groupPreviews[group.id].length - 1}
                                                            <div class="relative flex items-center py-1.5 px-3 mb-0.5 text-[13px] text-foreground hover:bg-muted/30 rounded-md group/item">
                                                                <!-- Child Vertical trunk connecting upwards to the parent group node -->
                                                                <!-- The parent group folder icon is size 16. Center = px-3(12) + 8 = 20px. -->
                                                                <!-- Child list is pl-3(12). Child offset is left: -(12px context) = 0 offset? -->
                                                                <!-- Wait, 20px - 12px (pl-3) = 8px offset. It should be -left-[...]+something. -->
                                                                {#if !isLastPreview || group.contact_count > 5}
                                                                    <div class="absolute left-[0px] top-0 bottom-[-2px] border-l border-border-subtle z-0"></div>
                                                                {/if}
                                                                <!-- Child L-shape -->
                                                                <div class="absolute left-[0px] top-0 w-[14px] h-[18px] border-l border-b border-border-subtle rounded-bl-[6px] z-0"></div>
                                                                
                                                                <div class="w-5 flex justify-center opacity-40 group-hover/item:opacity-70 transition-opacity">
                                                                    <IconUsers size={12} />
                                                                </div>
                                                                <span class="truncate ml-1">{contact.email}</span>
                                                            </div>
                                                        {/each}
                                                        
                                                        {#if group.contact_count > 5}
                                                            <div class="relative flex items-center py-1 px-3 mt-1">
                                                                <div class="absolute left-[0px] top-0 w-[14px] h-[18px] border-l border-b border-border-subtle rounded-bl-[6px] z-0"></div>
                                                                <span class="text-[12px] text-muted-foreground italic ml-5 opacity-60">+{group.contact_count - 5} more...</span>
                                                            </div>
                                                        {/if}
                                                    </div>
                                                {/if}

                                                <div class="relative p-1.5 pt-2 mt-1 ml-4 border-t border-border-subtle/50">
                                                    <button 
                                                        on:click={() => selectCategory(group.id, group.name, 'group')}
                                                        class="w-full py-1.5 text-center text-[10px] font-bold tracking-[0.2em] uppercase text-indigo-500 hover:text-indigo-600 hover:bg-indigo-50/50 rounded transition-colors"
                                                    >
                                                        Manage all {group.contact_count} contacts
                                                    </button>
                                                </div>
                                            {/if}
                                        </div>
                                    {/if}
                                </div>
                            </div>
                        {/each}
                        {#if groups.length === 0}
                            <div class="ml-4 py-6 text-left text-muted-foreground flex items-center gap-3 opacity-60">
                                <div class="absolute -left-4 top-1/2 -mt-px w-4 h-px bg-border-subtle"></div>
                                <span class="text-[13px] italic">No nested groups created yet.</span>
                            </div>
                        {/if}
                    {/if}
                </div>
            </div>
        </div>
    {:else}
        <!-- Detail Table View -->
        <div class="border border-border-subtle rounded-xl bg-background overflow-hidden min-h-[500px] shadow-sm">
            <div class="bg-surface px-6 py-3 border-b border-border-subtle grid grid-cols-12 items-center gap-4">
                <div class="col-span-4 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Email</div>
                <div class="col-span-3 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Name</div>
                <div class="col-span-2 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Created At</div>
                <div class="col-span-2 text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Edited At</div>
                <div class="col-span-1 text-right text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Actions</div>
            </div>

            {#if isDetailLoading}
                <div class="p-12 flex flex-col items-center justify-center gap-3">
                    <div class="animate-spin h-6 w-6 border-2 border-indigo-500 border-t-transparent rounded-full"></div>
                    <span class="text-[13px] text-muted-foreground">Loading contacts...</span>
                </div>
            {:else if contacts.length === 0}
                <div class="p-20 text-center flex flex-col items-center">
                    <div class="w-16 h-16 bg-surface border border-border-subtle rounded-lg flex items-center justify-center text-muted-foreground mb-4 shadow-sm">
                        <IconUsers size={32} stroke={1.5} />
                    </div>
                    <h3 class="text-[15px] font-semibold text-foreground">No contacts found</h3>
                    <p class="text-[13px] text-muted-foreground mt-1">This list is currently empty.</p>
                </div>
            {:else}
                <div class="overflow-y-auto">
                    {#each contacts as contact}
                        <div class="px-6 py-4 border-b border-border-subtle/50 hover:bg-hover/30 transition-colors grid grid-cols-12 items-center gap-4 last:border-b-0">
                            <div class="col-span-4 font-medium text-[13px] text-foreground truncate">{contact.email}</div>
                            <div class="col-span-3 text-[13px] text-muted-foreground truncate">
                                {(contact.first_name || contact.last_name) ? `${contact.first_name || ''} ${contact.last_name || ''}` : '—'}
                            </div>
                            <div class="col-span-2 text-[12px] text-muted-foreground font-mono">{formatDate(contact.created_at)}</div>
                            <div class="col-span-2 text-[12px] text-muted-foreground font-mono">{formatDate(contact.updated_at)}</div>
                            <div class="col-span-1 text-right flex justify-end gap-1">
                                <button class="p-1.5 rounded-full hover:bg-hover text-muted-foreground hover:text-indigo-500 transition-colors" title="Edit">
                                    <IconEdit size={16} />
                                </button>
                                <button 
                                    on:click={() => deleteContact(contact.id)}
                                    class="p-1.5 rounded-full hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors" 
                                    title="Delete"
                                >
                                    <IconTrash size={16} />
                                </button>
                            </div>
                        </div>
                    {/each}
                </div>
            {/if}
        </div>
    {/if}
</div>
