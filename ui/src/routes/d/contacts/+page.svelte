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
    import AddContactModal from '$lib/components/AddContactModal.svelte';
    import type { Contact, Group } from '$lib/types';

    let contacts = $state<Contact[]>([]);
    let groups = $state<Group[]>([]);
    let isLoading = $state(true);

    // Accordion state
    let expandedGroupId = $state<string | null>(null);
    let groupPreviews = $state<Record<string, Contact[]>>({});
    let loadingPreviews = $state<Record<string, boolean>>({});

    // Dropdowns
    let showAddDropdown = $state(false);
    let showAddModal = $state(false);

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
        if (type === 'global') {
            goto('/d/contacts/all');
        } else {
            goto(`/d/contacts/g/${id}`);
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

    // Delete functionality fully moved to table components

    // formatDate moved to table components

    function toggleAdd() { showAddDropdown = !showAddDropdown; }
    function closeDropdowns() { showAddDropdown = false; }
</script>

<svelte:window onclick={(e) => {
    const target = e.target as HTMLElement;
    if (!target.closest('.dropdown-trigger')) closeDropdowns();
}} />

<div class="max-w-6xl mx-auto px-4 sm:px-6">
    <div class="mb-8 flex items-end justify-between">
        <div>
            <h1 class="text-[22px] font-semibold text-foreground tracking-tight">Audience</h1>
        </div>

        <div class="flex items-center gap-3">
            <div class="relative dropdown-trigger">
                <button 
                    onclick={toggleAdd}
                    class="flex items-center gap-2 px-4 py-2 text-[11px] font-bold tracking-widest uppercase text-background bg-foreground border border-foreground rounded hover:opacity-90 transition-opacity shadow-sm"
                >
                    Add Contacts <IconChevronDown size={14} />
                </button>
                {#if showAddDropdown}
                    <div class="absolute right-0 mt-2 w-48 bg-background border border-border-subtle rounded-lg shadow-xl z-50 overflow-hidden py-1">
                        <button 
                            onclick={() => goto('/d/contacts/import')}
                            class="w-full text-left px-4 py-2.5 text-[13px] hover:bg-hover transition-colors flex items-center gap-2"
                        >
                            <IconUpload size={14} class="opacity-50" /> Import File
                        </button>
                        <button 
                            onclick={() => { showAddModal = true; showAddDropdown = false; }}
                            class="w-full text-left px-4 py-2.5 text-[13px] hover:bg-hover transition-colors flex items-center gap-2"
                        >
                            <IconPlus size={14} class="opacity-50" /> Add Manually
                        </button>
                    </div>
                {/if}
            </div>
        </div>
    </div>

    <div class="space-y-0.5 relative pl-4">
        <!-- Continuous vertical tree trunk from root to the child groups container -->
        <!-- Root icon center: pl-4(16) + px-5(20) + 5px(w-2.5 center) = 41px absolute, or 25px relative to this pl-4 wrapper -->
        <div class="absolute left-[25px] top-[40px] h-[36px] w-px bg-border-subtle z-0"></div>

        <!-- Global Contacts (Root Node) -->
        <button 
            onclick={() => selectCategory('all', 'Global Contacts', 'global')}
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
                                    onclick={() => toggleGroup(group.id)}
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
                                                            {#if !isLastPreview || (group.contact_count && group.contact_count > 5)}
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
                                                    
                                                    {#if group.contact_count && group.contact_count > 5}
                                                        <div class="relative flex items-center py-1 px-3 mt-1">
                                                            <div class="absolute left-[0px] top-0 w-[14px] h-[18px] border-l border-b border-border-subtle rounded-bl-[6px] z-0"></div>
                                                            <span class="text-[12px] text-muted-foreground italic ml-5 opacity-60">+{group.contact_count - 5} more...</span>
                                                        </div>
                                                    {/if}
                                                </div>
                                            {/if}

                                            <div class="relative p-1.5 pt-2 mt-1 ml-4 border-t border-border-subtle/50">
                                                <button 
                                                    onclick={() => selectCategory(group.id, group.name, 'group')}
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
</div>

<AddContactModal bind:show={showAddModal} onSuccess={fetchOverview} />
