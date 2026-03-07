<script lang="ts">
    import { onMount } from 'svelte';
    import { page } from '$app/stores';
    import { IconArrowLeft } from '@tabler/icons-svelte';
    import { goto } from '$app/navigation';
    import ContactsTable from '$lib/components/ContactsTable.svelte';

    let groupId = $page.params.groupId;
    let groupName = 'Group Contacts';

    onMount(async () => {
        // Fetch group name
        const res = await fetch('/api/v1/groups');
        if (res.ok) {
            const groups = await res.json();
            const group = groups.find((g: any) => g.id === groupId);
            if (group) groupName = group.name;
        }
    });

    $: apiUrl = `/api/v1/groups/${groupId}/contacts`;
</script>

<div class="max-w-6xl mx-auto px-4 sm:px-6">
    <div class="mb-8 flex flex-col items-start justify-between">
        <button 
            on:click={() => goto('/d/contacts')}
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
            showGroups={false} 
        />
    {/key}
</div>
