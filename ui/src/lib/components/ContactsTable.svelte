<script lang="ts">
    import { onMount, createEventDispatcher } from 'svelte';
    import { IconEdit, IconTrash, IconSearch, IconChevronDown, IconUsers, IconBlocks } from '@tabler/icons-svelte';
    import { toast } from 'svelte-sonner';
    import ConfirmationModal from './ConfirmationModal.svelte';

    export let apiUrl: string;
    export let title: string;
    export let showGroups: boolean = true; // whether to show pills for groups

    type Contact = {
        id: string;
        email: string;
        first_name?: string;
        last_name?: string;
        unsubscribed: boolean;
        created_at: string;
        updated_at: string;
        groups?: { id: string; name: string }[];
    };

    let contacts: Contact[] = [];
    let isLoading = true;
    let searchQuery = '';
    let selectedContactIds: Set<string> = new Set();
    
    let isAllSelected = false;
    
    // Delete Confirmation
    let showDeleteConfirm = false;
    let deleteConfirmData: { isBulk: boolean; id: string | null } = { isBulk: false, id: null };
    
    // Edit state
    let editingContactId: string | null = null;
    let editEmail = '';
    let editFirstName = '';
    let editLastName = '';
    
    // Bulk action state
    let isSaving = false;
    let isDeleting = false;

    // Groups management modal
    let showGroupModal = false;
    let allGroups: {id: string, name: string}[] = [];
    let processingGroups = false;
    let selectedForGroups: string[] = []; // IDs of contacts being managed
    // Maps groupId -> state (0 = none have it, 1 = some have it, 2 = all have it)
    let groupStates: Record<string, 0 | 1 | 2> = {};
    // Maps groupId -> target action (null = no change, 'add', 'remove')
    let groupActions: Record<string, 'add' | 'remove' | null> = {};

    // We can debounce search
    let searchTimeout: any;

    onMount(fetchContacts);

    async function fetchContacts() {
        isLoading = true;
        try {
            const [contactsRes, groupsRes] = await Promise.all([
                fetch(new URL(apiUrl + (searchQuery ? `?search=${searchQuery}` : ''), window.location.origin)),
                fetch('/api/v1/groups')
            ]);
            
            if (contactsRes.ok) contacts = await contactsRes.json();
            if (groupsRes.ok) allGroups = await groupsRes.json();
            
            selectedContactIds.clear();
            updateSelectAllState();
        } catch (err) {
            toast.error("Network error");
        } finally {
            isLoading = false;
        }
    }

    function handleSearch() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(fetchContacts, 300);
    }

    function toggleSelectAll() {
        if (isAllSelected) {
            selectedContactIds.clear();
        } else {
            contacts.forEach(c => selectedContactIds.add(c.id));
        }
        selectedContactIds = selectedContactIds; // trigger reactivity
        updateSelectAllState();
    }

    function toggleSelect(id: string) {
        if (selectedContactIds.has(id)) {
            selectedContactIds.delete(id);
        } else {
            selectedContactIds.add(id);
        }
        selectedContactIds = selectedContactIds; // trigger reactivity
        updateSelectAllState();
    }

    function updateSelectAllState() {
        isAllSelected = contacts.length > 0 && selectedContactIds.size === contacts.length;
    }

    function startEdit(c: Contact) {
        editingContactId = c.id;
        editEmail = c.email || '';
        editFirstName = c.first_name || '';
        editLastName = c.last_name || '';
    }

    function cancelEdit() {
        editingContactId = null;
    }

    async function saveEdit(c: Contact) {
        isSaving = true;
        try {
            const res = await fetch(`/api/v1/contacts/${c.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: editEmail, first_name: editFirstName, last_name: editLastName })
            });
            if (res.ok) {
                const updated = await res.json();
                contacts = contacts.map(x => x.id === c.id ? { ...x, email: updated.email, first_name: updated.first_name, last_name: updated.last_name } : x);
                editingContactId = null;
                toast.success("Contact updated");
            } else {
                toast.error("Failed to update contact");
            }
        } catch (err) {
            toast.error("Network error");
        } finally {
            isSaving = false;
        }
    }

    function requestDelete(id: string) {
        deleteConfirmData = { isBulk: false, id };
        showDeleteConfirm = true;
    }

    function requestBulkDelete() {
        if (selectedContactIds.size === 0) return;
        deleteConfirmData = { isBulk: true, id: null };
        showDeleteConfirm = true;
    }

    async function executeDelete() {
        showDeleteConfirm = false;
        isDeleting = true;
        
        try {
            let res;
            if (deleteConfirmData.isBulk) {
                const idsToDelete = Array.from(selectedContactIds);
                res = await fetch(`/api/v1/contacts`, {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ contact_ids: idsToDelete })
                });
            } else {
                res = await fetch(`/api/v1/contacts/${deleteConfirmData.id}`, {
                    method: 'DELETE'
                });
            }

            if (res.ok) {
                const msg = deleteConfirmData.isBulk ? `${selectedContactIds.size} contacts deleted` : `Contact deleted`;
                toast.success(msg);
                selectedContactIds.clear();
                selectedContactIds = selectedContactIds;
                updateSelectAllState();
                fetchContacts();
            } else {
                toast.error("Failed to delete");
            }
        } catch (err) {
            toast.error("Error connecting to server");
        } finally {
            isDeleting = false;
        }
    }

    function openGroupModal(targetIds: string[]) {
        selectedForGroups = targetIds;
        groupActions = {};
        groupStates = {};
        
        const targetContacts = contacts.filter(c => selectedForGroups.includes(c.id));
        
        allGroups.forEach(g => {
            const count = targetContacts.filter(c => c.groups?.some(cg => cg.id === g.id)).length;
            if (count === 0) groupStates[g.id] = 0;
            else if (count === targetContacts.length) groupStates[g.id] = 2;
            else groupStates[g.id] = 1; // Mixed
            
            groupActions[g.id] = null;
        });
        
        showGroupModal = true;
    }

    function toggleGroupAction(groupId: string) {
        const currentAction = groupActions[groupId];
        const initialState = groupStates[groupId];
        
        if (initialState === 0) {
            // Currently none have it. Toggle adds it or resets.
            groupActions[groupId] = currentAction === 'add' ? null : 'add';
        } else if (initialState === 2) {
            // Currently all have it. Toggle removes it or resets.
            groupActions[groupId] = currentAction === 'remove' ? null : 'remove';
        } else {
            // Mixed state. Cycle through: Add All -> Remove All -> Mixed
            if (currentAction === null) groupActions[groupId] = 'add';
            else if (currentAction === 'add') groupActions[groupId] = 'remove';
            else groupActions[groupId] = null;
        }
    }

    async function saveGroupChanges() {
        const adds = Object.entries(groupActions).filter(([_, action]) => action === 'add').map(([id]) => id);
        const removes = Object.entries(groupActions).filter(([_, action]) => action === 'remove').map(([id]) => id);
        
        if (adds.length === 0 && removes.length === 0) {
            showGroupModal = false;
            return;
        }

        processingGroups = true;
        try {
            const res = await fetch('/api/v1/contacts/bulk-groups', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contact_ids: selectedForGroups,
                    group_ids_to_add: adds,
                    group_ids_to_remove: removes
                })
            });
            
            if (res.ok) {
                toast.success("Groups updated successfully");
                showGroupModal = false;
                fetchContacts(); // Reload data to show updated groups
            } else {
                toast.error("Failed to update groups");
            }
        } catch (err) {
            toast.error("Network error");
        } finally {
            processingGroups = false;
        }
    }

    const dispatch = createEventDispatcher();

    function formatDate(dateStr: string) {
        if (!dateStr) return '—';
        const d = new Date(dateStr);
        return d.toLocaleDateString(undefined, { 
            year: 'numeric', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit'
        }).replace(',', '');
    }

    function formatShortDate(dateStr: string) {
        if (!dateStr) return '—';
        const d = new Date(dateStr);
        return d.toLocaleDateString(undefined, { 
            month: 'short', day: 'numeric', year: 'numeric'
        });
    }
</script>

<svelte:window on:keydown={(e) => {
    if (e.key === 'Escape') {
        if (showGroupModal) showGroupModal = false;
        if (showDeleteConfirm) showDeleteConfirm = false;
    }
}} />

<div class="flex flex-col gap-4">
    <!-- Header Controls -->
    <div class="flex items-center justify-between">
        <h2 class="text-[16px] font-semibold text-foreground tracking-tight">{title}</h2>
        <div class="relative w-64">
            <IconSearch size={14} class="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input 
                type="text"
                placeholder="Search contacts..."
                bind:value={searchQuery}
                on:input={handleSearch}
                class="w-full pl-9 pr-3 py-1.5 bg-background border border-border-subtle rounded-md text-[13px] text-foreground focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
        </div>
    </div>

    <!-- Bulk Actions bar -->
    {#if selectedContactIds.size > 0}
        <div class="flex items-center gap-4 bg-indigo-500/10 border border-indigo-500/20 px-4 py-2 rounded-lg text-[13px]">
            <span class="text-indigo-600 font-medium">{selectedContactIds.size} selected</span>
            <div class="flex-1"></div>
            <button 
                on:click={() => openGroupModal(Array.from(selectedContactIds))}
                class="px-3 py-1 bg-surface border border-border-subtle rounded hover:bg-hover hover:border-muted-foreground text-foreground transition-all shadow-sm font-medium flex items-center gap-1.5"
            >
                Assign/Remove Groups
            </button>
            <button 
                on:click={requestBulkDelete}
                disabled={isDeleting}
                class="px-3 py-1 bg-red-500/10 border border-red-500/20 rounded hover:bg-red-500/20 text-red-600 transition-all font-medium flex items-center gap-1.5 disabled:opacity-50"
            >
                <IconTrash size={14} /> {isDeleting ? 'Deleting...' : 'Delete'}
            </button>
        </div>
    {/if}

    <!-- Detail Table View -->
    <div class="border border-border-subtle rounded-xl bg-background overflow-hidden min-h-[500px] shadow-sm flex flex-col">
        <div class="bg-surface px-6 py-3 border-b border-border-subtle grid items-center gap-4" style="grid-template-columns: {showGroups ? 'minmax(0, 3fr) minmax(0, 2fr) minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, 1fr) 100px' : 'minmax(0, 3.5fr) minmax(0, 2.5fr) minmax(0, 1.5fr) minmax(0, 1.5fr) 100px'};">
            <div class="text-[10px] font-bold tracking-widest uppercase text-muted-foreground flex items-center gap-3">
                <input type="checkbox" checked={isAllSelected} on:change={toggleSelectAll} class="rounded border-border-subtle text-indigo-600 focus:ring-indigo-500" />
                Email
            </div>
            <div class="text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Name</div>
            {#if showGroups}
                <div class="text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Groups</div>
                <div class="text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Added</div>
                <div class="text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Edited</div>
            {:else}
                <div class="text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Added</div>
                <div class="text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Edited</div>
            {/if}
            <div class="text-right text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Actions</div>
        </div>

        {#if isLoading}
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
                <p class="text-[13px] text-muted-foreground mt-1">Try adjusting your search or add new contacts.</p>
            </div>
        {:else}
            <div class="overflow-y-auto flex-1">
                {#each contacts as contact}
                    {@const isEditing = editingContactId === contact.id}
                    <div class="px-6 py-3 border-b border-border-subtle/50 hover:bg-hover/30 transition-colors grid items-center gap-4 last:border-b-0" style="grid-template-columns: {showGroups ? 'minmax(0, 3fr) minmax(0, 2fr) minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, 1fr) 100px' : 'minmax(0, 3.5fr) minmax(0, 2.5fr) minmax(0, 1.5fr) minmax(0, 1.5fr) 100px'};">
                        <div class="flex items-center gap-3 min-w-0">
                            <input 
                                type="checkbox" 
                                checked={selectedContactIds.has(contact.id)} 
                                on:change={() => toggleSelect(contact.id)} 
                                class="rounded border-border-subtle text-indigo-600 focus:ring-indigo-500 shrink-0"
                            />
                            {#if isEditing}
                                <input type="email" bind:value={editEmail} class="w-full px-2 py-1 text-[12px] bg-background border border-border-subtle rounded min-w-0" />
                            {:else}
                                <div class="font-medium text-[13px] text-foreground truncate" title={contact.email}>{contact.email}</div>
                            {/if}
                        </div>
                        <div class="flex items-center gap-2 min-w-0">
                            {#if isEditing}
                                <input type="text" bind:value={editFirstName} placeholder="First" class="w-1/2 px-2 py-1 text-[12px] bg-background border border-border-subtle rounded min-w-0" />
                                <input type="text" bind:value={editLastName} placeholder="Last" class="w-1/2 px-2 py-1 text-[12px] bg-background border border-border-subtle rounded min-w-0" />
                            {:else}
                                <span class="text-[13px] text-muted-foreground truncate" title={`${contact.first_name || ''} ${contact.last_name || ''}`}>
                                    {(contact.first_name || contact.last_name) ? `${contact.first_name || ''} ${contact.last_name || ''}` : '—'}
                                </span>
                            {/if}
                        </div>
                        
                        {#if showGroups}
                            <div class="flex flex-wrap gap-1 min-w-0">
                                {#if contact.groups && contact.groups.length > 0}
                                    {#each contact.groups.slice(0, 2) as group}
                                        <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-surface border border-border-subtle text-muted-foreground truncate max-w-[80px]" title={group.name}>
                                            {group.name}
                                        </span>
                                    {/each}
                                    {#if contact.groups.length > 2}
                                        <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-surface border border-border-subtle text-muted-foreground">
                                            +{contact.groups.length - 2}
                                        </span>
                                    {/if}
                                {:else}
                                    <span class="text-[11px] text-muted-foreground/50">—</span>
                                {/if}
                            </div>
                            <div class="text-[11px] text-muted-foreground font-mono truncate cursor-help" title={formatDate(contact.created_at)}>{formatShortDate(contact.created_at)}</div>
                            <div class="text-[11px] text-muted-foreground font-mono truncate cursor-help" title={formatDate(contact.updated_at)}>{formatShortDate(contact.updated_at)}</div>
                        {:else}
                            <div class="text-[11px] text-muted-foreground font-mono truncate cursor-help" title={formatDate(contact.created_at)}>{formatShortDate(contact.created_at)}</div>
                            <div class="text-[11px] text-muted-foreground font-mono truncate cursor-help" title={formatDate(contact.updated_at)}>{formatShortDate(contact.updated_at)}</div>
                        {/if}
                        
                        <div class="text-right flex justify-end items-center gap-1.5 h-[28px]">
                            {#if isEditing}
                                <button on:click={() => saveEdit(contact)} disabled={isSaving} class="text-[10px] bg-indigo-50 text-indigo-600 font-bold hover:bg-indigo-500 hover:text-white transition-colors uppercase tracking-widest px-2.5 py-1.5 rounded min-w-fit disabled:opacity-50">
                                    {isSaving ? 'Saving...' : 'Save'}
                                </button>
                                <button on:click={cancelEdit} disabled={isSaving} class="text-[10px] font-bold text-muted-foreground hover:bg-hover hover:text-foreground transition-colors uppercase tracking-widest px-2.5 py-1.5 rounded min-w-fit disabled:opacity-50">Cancel</button>
                            {:else}
                                <button on:click={() => openGroupModal([contact.id])} class="p-1.5 rounded-full hover:bg-hover text-muted-foreground hover:text-indigo-500 transition-colors" title="Manage Groups">
                                    <IconBlocks size={16} />
                                </button>
                                <button on:click={() => startEdit(contact)} class="p-1.5 rounded-full hover:bg-hover text-muted-foreground hover:text-indigo-500 transition-colors" title="Edit Contact">
                                    <IconEdit size={16} />
                                </button>
                            {/if}
                        </div>
                    </div>
                {/each}
            </div>
        {/if}
    </div>
</div>

{#if showGroupModal}
<div class="fixed inset-0 bg-black/20 z-50 flex items-center justify-center p-4">
    <div class="bg-surface border border-border-subtle shadow-xl rounded-xl w-full max-w-md overflow-hidden">
        <div class="px-6 py-4 border-b border-border-subtle flex justify-between items-center">
            <h3 class="text-[16px] font-semibold text-foreground">Manage Groups</h3>
            <button on:click={() => showGroupModal = false} class="text-muted-foreground hover:text-foreground transition-colors">&times;</button>
        </div>
        <div class="p-6 max-h-[60vh] overflow-y-auto">
            <p class="text-[13px] text-muted-foreground mb-4">
                Managing groups for {selectedForGroups.length} contact{selectedForGroups.length === 1 ? '' : 's'}. 
            </p>
            
            <div class="space-y-2">
                {#each allGroups as group}
                    {@const state = groupStates[group.id]}
                    {@const action = groupActions[group.id]}
                    
                    <button 
                        on:click={() => toggleGroupAction(group.id)}
                        class="w-full flex items-center justify-between px-3 py-2.5 rounded border {action === 'add' ? 'border-emerald-500/50 bg-emerald-500/10' : action === 'remove' ? 'border-red-500/50 bg-red-500/10' : 'border-border-subtle hover:bg-hover'} transition-all text-left"
                    >
                        <div class="flex items-center gap-3">
                            <div class="w-4 h-4 rounded border flex items-center justify-center text-[10px] {(state === 2 && action !== 'remove') || action === 'add' ? 'border-emerald-500 bg-emerald-500 font-bold text-background' : state === 1 && action !== 'remove' ? 'border-indigo-500 bg-indigo-500 text-background' : 'border-border-subtle bg-background'} transition-colors">
                                {#if action === 'add' || (state === 2 && action !== 'remove')}
                                    ✓
                                {:else if state === 1 && action !== 'remove'}
                                    -
                                {/if}
                            </div>
                            <span class="text-[13px] font-medium {action === 'remove' ? 'text-muted-foreground line-through' : 'text-foreground'}">
                                {group.name}
                            </span>
                        </div>
                        {#if action === 'add'}
                            <span class="text-[10px] font-bold tracking-widest uppercase text-emerald-600">Adding</span>
                        {:else if action === 'remove'}
                            <span class="text-[10px] font-bold tracking-widest uppercase text-red-600">Removing</span>
                        {:else if state === 2}
                            <span class="text-[10px] font-bold tracking-widest uppercase text-muted-foreground opacity-60">Subscribed</span>
                        {:else if state === 1}
                            <span class="text-[10px] font-bold tracking-widest uppercase text-muted-foreground opacity-60">Mixed</span>
                        {/if}
                    </button>
                {/each}
                {#if allGroups.length === 0}
                    <div class="text-center py-6 text-[13px] text-muted-foreground italic">
                        No groups have been created yet.
                    </div>
                {/if}
            </div>
        </div>
        <div class="px-6 py-4 border-t border-border-subtle bg-muted/10 flex justify-end gap-3">
            <button 
                on:click={() => showGroupModal = false}
                class="px-4 py-2 text-[12px] font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors"
                disabled={processingGroups}
            >
                Cancel
            </button>
            <button 
                on:click={saveGroupChanges}
                class="px-4 py-2 text-[12px] font-bold uppercase tracking-widest bg-foreground text-background hover:opacity-90 transition-opacity rounded disabled:opacity-50"
                disabled={processingGroups}
            >
                {processingGroups ? 'Saving...' : 'Save Changes'}
            </button>
        </div>
    </div>
</div>
{/if}

<ConfirmationModal
    bind:show={showDeleteConfirm}
    title={`Delete Contact${deleteConfirmData.isBulk && selectedContactIds.size > 1 ? 's' : ''}`}
    message={`Are you sure you want to delete ${deleteConfirmData.isBulk ? selectedContactIds.size : 1} contact${(deleteConfirmData.isBulk && selectedContactIds.size > 1) || (!deleteConfirmData.isBulk) ? 's' : ''}? This action cannot be undone.`}
    confirmText="Delete"
    critical={true}
    onConfirm={executeDelete}
/>
