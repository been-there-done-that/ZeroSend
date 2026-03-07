<script lang="ts">
    import { onMount } from 'svelte';
    import { IconChevronLeft, IconTrash, IconRefresh, IconCopy, IconCheck, IconAlertTriangle, IconClock } from '@tabler/icons-svelte';
    import { toast } from 'svelte-sonner';
    import { fly, fade } from 'svelte/transition';
    import { goto } from '$app/navigation';
    import { page } from '$app/state';
    import ConfirmationModal from '$lib/components/ConfirmationModal.svelte';
    import type { Domain, DNSRecord } from '$lib/types';

    let domain = $state<Domain | null>(null);
    let dnsRecords = $state<DNSRecord[]>([]);
    let isLoadingDomain = $state(true);
    let isLoadingDNS = $state(true);
    let isVerifying = $state(false);
    let showDeleteConfirm = $state(false);

    onMount(async () => {
        const domainId = page.params.id;
        if (domainId) {
            await Promise.all([
                fetchDomainDetails(domainId),
                fetchDNSRecords(domainId)
            ]);
        }
    });

    async function fetchDomainDetails(id: string) {
        isLoadingDomain = true;
        try {
            const res = await fetch(`/api/v1/domains/${id}`);
            if (res.ok) {
                domain = await res.json();
            } else {
                toast.error('Failed to load domain details');
                // Optional: redirect to list if 404
                if (res.status === 404) goto('/d/domains');
            }
        } catch (e) {
            toast.error('Network error loading domain');
        } finally {
            isLoadingDomain = false;
        }
    }

    async function fetchDNSRecords(id: string) {
        isLoadingDNS = true;
        try {
            const res = await fetch(`/api/v1/domains/${id}/dns`);
            if (res.ok) {
                dnsRecords = await res.json();
            }
        } catch (e) {
            // Error handled by the parallel fetch pattern or just ignored for individual records
        } finally {
            isLoadingDNS = false;
        }
    }

    async function handleVerify() {
        if (!domain) return;
        isVerifying = true;
        try {
            const res = await fetch(`/api/v1/domains/${domain.id}/verify`, { method: 'POST' });
            if (res.ok) {
                const result = await res.json();
                if (result.status === 'verified') {
                    domain.status = 'verified';
                    toast.success('Domain verified successfully!');
                } else {
                    toast.error('DNS records not yet propagated. Please try again later.');
                }
            }
        } catch (e) {
            toast.error('Verification failed');
        } finally {
            isVerifying = false;
        }
    }

    async function handleDelete() {
        if (!domain) return;
        try {
            const res = await fetch(`/api/v1/domains/${domain.id}`, { method: 'DELETE' });
            if (res.ok) {
                toast.success('Domain deleted');
                goto('/d/domains');
            }
        } catch (e) {
            toast.error('Failed to delete domain');
        }
    }

    function copyToClipboard(text: string) {
        navigator.clipboard.writeText(text);
        toast.success('Copied to clipboard');
    }

    function getStatusClass(status: string) {
        switch (status.toUpperCase()) {
            case 'VERIFIED': return 'text-emerald-500';
            case 'PENDING': return 'text-amber-500';
            default: return 'text-muted-foreground';
        }
    }
</script>

<div class="max-w-5xl mx-auto space-y-8">
    {#if isLoadingDomain}
        <div class="flex items-start justify-between">
            <div class="space-y-4 w-full max-w-md">
                <div class="h-4 w-20 bg-muted animate-pulse rounded"></div>
                <div class="h-8 w-64 bg-muted animate-pulse rounded"></div>
                <div class="h-4 w-48 bg-muted animate-pulse rounded"></div>
            </div>
            <div class="h-10 w-10 bg-muted animate-pulse rounded-md"></div>
        </div>
    {:else if domain}
        <div class="flex items-start justify-between">
            <div class="space-y-2">
                <button 
                    onclick={() => goto('/d/domains')}
                    class="flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground transition-colors mb-4"
                >
                    <IconChevronLeft size={14} />
                    Domains
                </button>
                <div class="flex items-center gap-3">
                    <h1 class="text-2xl font-bold tracking-tight">{domain.name}</h1>
                    {#if domain.status === 'verified'}
                        <div class="flex items-center gap-1.5 px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-600 text-[10px] font-black tracking-wider uppercase">
                            <div class="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                            Verified
                        </div>
                    {:else}
                        <div class="flex items-center gap-1.5 px-2 py-1 rounded-md bg-red-500/10 text-red-600 text-[10px] font-black tracking-wider uppercase">
                            <div class="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></div>
                            Unverified
                        </div>
                    {/if}
                </div>
                <p class="text-[13px] text-muted-foreground">
                    Region: <span class="text-foreground font-medium">{domain.region}</span> • Created on: <span class="text-foreground font-medium">{new Date(domain.created_at).toLocaleDateString()}</span>
                </p>
            </div>
            <button 
                onclick={() => showDeleteConfirm = true}
                class="p-2 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 rounded-md transition-colors"
            >
                <IconTrash size={20} />
            </button>
        </div>

        {#if domain.status !== 'verified'}
            <div class="bg-red-500/5 border border-red-500/20 rounded-xl p-4 flex gap-4" in:fly={{ y: -10, duration: 200 }}>
                <div class="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center shrink-0">
                    <IconAlertTriangle size={20} class="text-red-500" />
                </div>
                <div>
                    <h3 class="text-sm font-semibold text-red-600">No DNS records found</h3>
                    <p class="text-[13px] text-red-600/80 mt-1">Please add the DNS records below to verify domain ownership.</p>
                </div>
            </div>
        {/if}
    {/if}

    <div class="bg-background border border-border-subtle rounded-xl shadow-sm overflow-hidden">
        <div class="px-6 py-4 flex items-center justify-between border-b border-border-subtle">
            <div>
                <h2 class="text-sm font-bold tracking-tight">DNS Records (DKIM, SPF, and DMARC)</h2>
                <p class="text-[12px] text-muted-foreground mt-0.5">Enable email signing and specify authorized senders. If you need help, read <button type="button" class="text-indigo-500 hover:underline">documentation</button>.</p>
            </div>
            <button 
                onclick={handleVerify}
                disabled={isVerifying}
                class="inline-flex items-center gap-2 bg-surface border border-border-subtle px-3 py-1.5 rounded-md text-[12px] font-bold tracking-tight hover:bg-muted/50 transition-colors disabled:opacity-50"
            >
                <IconRefresh size={14} class={isVerifying ? 'animate-spin' : ''} />
                REFRESH
            </button>
        </div>

        <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
                <thead>
                    <tr class="bg-muted/10">
                        <th class="px-6 py-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Status</th>
                        <th class="px-6 py-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Type</th>
                        <th class="px-6 py-3 text-[10px) font-black uppercase tracking-widest text-muted-foreground">Name</th>
                        <th class="px-6 py-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Content</th>
                        <th class="px-6 py-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground">TTL</th>
                        <th class="px-6 py-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Priority</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-border-subtle">
                    {#if isLoadingDNS}
                        {#each Array(5) as _}
                            <tr class="animate-pulse">
                                <td class="px-6 py-4">
                                    <div class="h-3 w-16 bg-muted rounded-full"></div>
                                </td>
                                <td class="px-6 py-4">
                                    <div class="h-3 w-8 bg-muted rounded-full"></div>
                                </td>
                                <td class="px-6 py-4">
                                    <div class="h-3 w-32 bg-muted rounded-full"></div>
                                </td>
                                <td class="px-6 py-4">
                                    <div class="h-3 w-48 bg-muted rounded-full"></div>
                                </td>
                                <td class="px-6 py-4">
                                    <div class="h-3 w-12 bg-muted rounded-full"></div>
                                </td>
                                <td class="px-6 py-4">
                                    <div class="h-3 w-8 bg-muted rounded-full"></div>
                                </td>
                            </tr>
                        {/each}
                    {:else}
                        {#each dnsRecords as record}
                            <tr class="group hover:bg-muted/5 transition-colors">
                                <td class="px-6 py-4">
                                    <div class="flex items-center gap-1.5 text-[10px] font-black tracking-wider uppercase {record.status === 'VERIFIED' ? 'text-emerald-500' : 'text-amber-500'}">
                                        <div class="w-1.5 h-1.5 rounded-full {record.status === 'VERIFIED' ? 'bg-emerald-500' : 'bg-amber-500'}"></div>
                                        {record.status}
                                    </div>
                                </td>
                                <td class="px-6 py-4">
                                    <span class="text-[12px] font-bold text-foreground">{record.type}</span>
                                </td>
                                <td class="px-6 py-4">
                                    <div class="flex items-center gap-2 group/copy">
                                        <span class="text-[12px] font-mono text-foreground truncate max-w-[200px]">{record.name}</span>
                                        <button onclick={() => copyToClipboard(record.name)} class="text-muted-foreground hover:text-indigo-500 opacity-0 group-hover/copy:opacity-100 transition-all">
                                            <IconCopy size={14} />
                                        </button>
                                    </div>
                                </td>
                                <td class="px-6 py-4">
                                    <div class="flex items-center gap-2 group/copy">
                                        <span class="text-[12px] font-mono text-foreground truncate max-w-[300px]">{record.content}</span>
                                        <button onclick={() => copyToClipboard(record.content)} class="text-muted-foreground hover:text-indigo-500 opacity-0 group-hover/copy:opacity-100 transition-all">
                                            <IconCopy size={14} />
                                        </button>
                                    </div>
                                </td>
                                <td class="px-6 py-4">
                                    <span class="text-[12px] text-muted-foreground font-mono">{record.ttl}</span>
                                </td>
                                <td class="px-6 py-4">
                                    <span class="text-[12px] text-muted-foreground font-mono">{record.priority}</span>
                                </td>
                            </tr>
                        {/each}
                    {/if}
                </tbody>
            </table>
        </div>
    </div>

    <div class="flex items-center gap-2 text-[12px] text-muted-foreground italic px-2">
        <IconClock size={14} />
        DNS propagation can take anywhere from a few minutes to a few hours, depending on your provider.
    </div>
</div>

<ConfirmationModal
    bind:show={showDeleteConfirm}
    title="Remove Domain?"
    message="This will permanently remove this domain. You will no longer be able to send emails from addresses associated with this domain."
    confirmText="Remove Domain"
    confirmIcon={IconTrash}
    cancelIcon={IconChevronLeft}
    onConfirm={handleDelete}
    critical={true}
/>
