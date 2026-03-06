<script lang="ts">
    import { onMount } from 'svelte';
    import { 
        IconUsers, IconPlus, IconUpload, IconChevronDown, 
        IconDotsVertical, IconArrowLeft, IconEdit, IconTrash 
    } from '@tabler/icons-svelte';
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
        <div class="space-y-4">
            <!-- Global Contacts -->
            <button 
                on:click={() => selectCategory('all', 'Global Contacts', 'global')}
                class="w-full text-left bg-background border border-border-subtle rounded-xl p-6 hover:border-indigo-500/50 hover:shadow-md transition-all group flex items-center justify-between"
            >
                <div>
                    <div class="flex items-center gap-2 mb-1">
                        <div class="w-2.5 h-2.5 rounded-full border border-muted-foreground/50"></div>
                        <span class="text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Global List</span>
                    </div>
                    <h3 class="text-[17px] font-semibold text-foreground">Global Contacts</h3>
                    <p class="text-[13px] text-muted-foreground mt-1">All subscribers across all lists.</p>
                </div>
                <div class="text-right">
                    <div class="text-[24px] font-bold text-foreground font-mono leading-none">
                        {isLoading ? '...' : contacts.length}
                    </div>
                    <div class="text-[11px] text-muted-foreground uppercase tracking-widest mt-1">Total Items</div>
                </div>
            </button>

            <!-- Grouped by Name (Lists) -->
            <div class="pt-4">
                <h2 class="text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground mb-4 pl-1">Grouped by Name</h2>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {#if isLoading}
                        {#each Array(2) as _}
                            <div class="h-24 bg-surface/50 border border-border-subtle rounded-xl animate-pulse"></div>
                        {/each}
                    {:else}
                        {#each groups as group}
                            <button 
                                on:click={() => selectCategory(group.id, group.name, 'group')}
                                class="text-left bg-background border border-border-subtle rounded-xl p-5 hover:border-indigo-500/50 hover:shadow-md transition-all group flex items-center justify-between"
                            >
                                <div>
                                    <div class="flex items-center gap-2 mb-1">
                                        <div class="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                                        <span class="text-[10px] font-bold tracking-widest uppercase text-muted-foreground">Group</span>
                                    </div>
                                    <h3 class="text-[15px] font-semibold text-foreground group-hover:text-indigo-500 transition-colors">{group.name}</h3>
                                </div>
                                <div class="text-right">
                                    <div class="text-[18px] font-bold text-foreground font-mono leading-none">
                                        {group.contact_count}
                                    </div>
                                    <div class="text-[10px] text-muted-foreground uppercase tracking-widest mt-1">Contacts</div>
                                </div>
                            </button>
                        {/each}
                        {#if groups.length === 0}
                            <div class="col-span-full py-12 text-center border border-dashed border-border-subtle rounded-xl bg-surface/20">
                                <p class="text-[13px] text-muted-foreground">No groups created yet.</p>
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
