<script lang="ts">
    import { onMount } from 'svelte';
    import { IconPlus, IconDots, IconTrash, IconChevronRight, IconCheck, IconAlertCircle } from '@tabler/icons-svelte';
    import { toast } from 'svelte-sonner';
    import type { Sender, Domain } from '$lib/types';
    import { scale, fly } from 'svelte/transition';
    import ConfirmationModal from '$lib/components/ConfirmationModal.svelte';

    let senders: Sender[] = $state([]);
    let domains: Domain[] = $state([]);
    let isLoading = $state(true);
    let showAddModal = $state(false);
    let showDeleteConfirm = $state(false);
    let senderToDelete: Sender | null = $state(null);

    // Form state
    let newSender = $state({
        name: '',
        from_email: '',
        reply_to: ''
    });
    let isSubmitting = $state(false);

    onMount(async () => {
        await Promise.all([fetchSenders(), fetchDomains()]);
        isLoading = false;
    });

    async function fetchSenders() {
        try {
            const res = await fetch('/api/v1/senders');
            if (res.ok) senders = await res.json();
        } catch (e) {
            toast.error('Failed to load senders');
        }
    }

    async function fetchDomains() {
        try {
            const res = await fetch('/api/v1/domains');
            if (res.ok) domains = await res.json();
        } catch (e) {
            toast.error('Failed to load domains');
        }
    }

    async function handleAddSender(e: Event) {
        e.preventDefault();
        isSubmitting = true;

        try {
            const res = await fetch('/api/v1/senders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newSender)
            });

            if (res.ok) {
                const added = await res.json();
                senders = [...senders, added];
                showAddModal = false;
                newSender = { name: '', from_email: '', reply_to: '' };
                toast.success('Sender added successfully');
                
                if (!added.is_verified) {
                    toast.info(`Domain for ${added.from_email} is not verified. Check Domains section.`);
                }
            } else {
                const err = await res.json();
                toast.error(err.detail || 'Failed to add sender');
            }
        } catch (e) {
            toast.error('Network error');
        } finally {
            isSubmitting = false;
        }
    }

    async function confirmDelete(sender: Sender) {
        senderToDelete = sender;
        showDeleteConfirm = true;
    }

    async function handleDelete() {
        if (!senderToDelete) return;

        try {
            const res = await fetch(`/api/v1/senders/${senderToDelete.id}`, { method: 'DELETE' });
            if (res.ok) {
                senders = senders.filter(s => s.id !== senderToDelete?.id);
                toast.success('Sender deleted');
            } else {
                toast.error('Failed to delete sender');
            }
        } catch (e) {
            toast.error('Network error');
        } finally {
            showDeleteConfirm = false;
            senderToDelete = null;
        }
    }

    // Check if a sender's domain is verified
    function isVerified(email: string) {
        const domain = email.split('@')[1];
        return domains.some(d => d.name === domain && d.status === 'verified');
    }
</script>

<div class="max-w-5xl mx-auto space-y-8">
    <div class="flex items-center justify-between">
        <div>
            <h1 class="text-2xl font-semibold tracking-tight">Senders</h1>
            <p class="text-[13px] text-muted-foreground mt-1 max-w-2xl">
                A sender represents the email address with authorized domain to send emails on your behalf. 
                It helps ensure emails are legitimate, not spoofed, and can be trusted by recipients and mail servers.
            </p>
        </div>
        <button 
            onclick={() => showAddModal = true}
            class="inline-flex items-center gap-2 bg-foreground text-background px-4 py-2 rounded-md text-[13px] font-semibold hover:bg-foreground/90 transition-colors shadow-sm"
        >
            <IconPlus size={16} />
            ADD SENDER
        </button>
    </div>

    <div class="bg-background border border-border-subtle rounded-lg overflow-hidden shadow-sm">
        <table class="w-full text-left border-collapse">
            <thead>
                <tr class="bg-muted/30 border-bottom border-border-subtle">
                    <th class="px-6 py-3 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Sender Name</th>
                    <th class="px-6 py-3 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">From Email</th>
                    <th class="px-6 py-3 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Reply-To</th>
                    <th class="px-6 py-3 text-[11px] font-bold uppercase tracking-widest text-muted-foreground text-right">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-border-subtle">
                {#if isLoading}
                    <tr>
                        <td colspan="4" class="px-6 py-12 text-center text-muted-foreground">
                            <div class="animate-pulse flex flex-col items-center gap-2">
                                <div class="w-8 h-8 rounded-full border-2 border-indigo-500/30 border-t-indigo-500 animate-spin"></div>
                                Loading senders...
                            </div>
                        </td>
                    </tr>
                {:else if senders.length === 0}
                    <tr>
                        <td colspan="4" class="px-6 py-12 text-center text-muted-foreground text-[13px]">
                            No senders found. Add your first sender to start sending emails.
                        </td>
                    </tr>
                {:else}
                    {#each senders as sender}
                        <tr class="group hover:bg-muted/10 transition-colors">
                            <td class="px-6 py-4">
                                <div class="flex items-center gap-2">
                                    <span class="text-[13px] font-medium text-foreground">{sender.name}</span>
                                    {#if isVerified(sender.from_email)}
                                        <div class="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 text-[10px] font-bold uppercase" title="Verified Domain">
                                            <IconCheck size={10} />
                                            Verified
                                        </div>
                                    {:else}
                                        <div class="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 text-[10px] font-bold uppercase" title="Domain not verified">
                                            <IconAlertCircle size={10} />
                                            Pending
                                        </div>
                                    {/if}
                                </div>
                            </td>
                            <td class="px-6 py-4">
                                <span class="text-[13px] text-muted-foreground font-mono">{sender.from_email}</span>
                            </td>
                            <td class="px-6 py-4">
                                <span class="text-[13px] text-muted-foreground font-mono">{sender.reply_to || '-'}</span>
                            </td>
                            <td class="px-6 py-4 text-right">
                                <button 
                                    onclick={() => confirmDelete(sender)}
                                    class="p-2 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 rounded-md transition-all opacity-0 group-hover:opacity-100"
                                >
                                    <IconTrash size={16} />
                                </button>
                            </td>
                        </tr>
                    {/each}
                {/if}
            </tbody>
        </table>
    </div>
</div>

<!-- Add Sender Modal -->
{#if showAddModal}
    <div class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="absolute inset-0 bg-background/80 backdrop-blur-sm" onclick={() => showAddModal = false}></div>
        
        <div 
            class="relative w-full max-w-md bg-background border border-border-subtle rounded-xl shadow-2xl p-6"
            transition:scale={{ duration: 200, start: 0.95 }}
        >
            <div class="flex items-center justify-between mb-6">
                <h2 class="text-lg font-semibold">Add New Sender</h2>
                <button onclick={() => showAddModal = false} class="text-muted-foreground hover:text-foreground">
                    <IconPlus class="rotate-45" size={20} />
                </button>
            </div>

            <form onsubmit={handleAddSender} class="space-y-4">
                <div class="space-y-1.5">
                    <label for="sender-name" class="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Display Name</label>
                    <input 
                        id="sender-name"
                        bind:value={newSender.name}
                        placeholder="e.g. John from ACME"
                        required
                        class="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-[13px] focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                </div>

                <div class="space-y-1.5">
                    <label for="sender-email" class="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">From Email</label>
                    <input 
                        id="sender-email"
                        type="email"
                        bind:value={newSender.from_email}
                        placeholder="john@example.com"
                        required
                        class="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-[13px] focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                    <p class="text-[11px] text-muted-foreground italic">Note: Domain must be verified for emails to be sent reliably.</p>
                </div>

                <div class="space-y-1.5">
                    <label for="sender-reply" class="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Reply-To (Optional)</label>
                    <input 
                        id="sender-reply"
                        type="email"
                        bind:value={newSender.reply_to}
                        placeholder="support@example.com"
                        class="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-[13px] focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                </div>

                <div class="pt-4 flex items-center justify-end gap-3">
                    <button 
                        type="button"
                        onclick={() => showAddModal = false}
                        class="px-4 py-2 text-[13px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
                    >
                        Cancel
                    </button>
                    <button 
                        type="submit"
                        disabled={isSubmitting}
                        class="bg-foreground text-background px-6 py-2 rounded-md text-[13px] font-semibold hover:bg-foreground/90 transition-all disabled:opacity-50 flex items-center gap-2"
                    >
                        {#if isSubmitting}
                            <div class="w-4 h-4 border-2 border-background/30 border-t-background rounded-full animate-spin"></div>
                        {/if}
                        ADD SENDER
                    </button>
                </div>
            </form>
        </div>
    </div>
{/if}

<ConfirmationModal
    bind:show={showDeleteConfirm}
    title="Delete Sender?"
    message="This will permanently remove this sender address. Emails currently using this sender may fail."
    confirmText="Delete Sender"
    confirmIcon={IconTrash}
    cancelIcon={IconPlus}
    onConfirm={handleDelete}
    critical={true}
/>
