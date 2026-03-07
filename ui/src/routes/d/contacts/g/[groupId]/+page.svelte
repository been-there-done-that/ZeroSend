<script lang="ts">
    import { page } from '$app/state';
    import { IconArrowLeft } from '@tabler/icons-svelte';
    import { goto } from '$app/navigation';
    import ContactsTable from '$lib/components/ContactsTable.svelte';
    import { api, createQuery } from '$lib/api.svelte';

    let groupId = $derived(page.params.groupId);

    const groupsQuery = createQuery(() => api.groups.list());
    let groupName = $derived.by(() => {
        const group = groupsQuery.data?.find((g) => g.id === groupId);
        return group?.name ?? 'Group Contacts';
    });

    let apiUrl = $derived(`/api/v1/groups/${groupId}/contacts`);
</script>

<div class="max-w-6xl mx-auto px-4 sm:px-6">
    <div class="mb-8 flex flex-col items-start justify-between">
        <button 
            onclick={() => goto('/d/contacts')}
            class="flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors mb-2"
        >
            <IconArrowLeft size={14} /> Back to Overview
        </button>
    </div>

    <!-- Wait for apiUrl reactivity to establish -->
    {#key apiUrl}
        <ContactsTable 
            {apiUrl}
            title={groupName}
            showGroups={true} 
        />
    {/key}
</div>
