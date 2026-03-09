<script lang="ts">
    import { onMount } from 'svelte';
    import { IconChevronLeft, IconTrash, IconRefresh, IconCopy, IconCheck, IconAlertTriangle, IconClock, IconDownload, IconInfoCircle } from '@tabler/icons-svelte';
    import { toast } from 'svelte-sonner';
    import { fly, fade } from 'svelte/transition';
    import { goto } from '$app/navigation';
    import { page } from '$app/state';
    import ConfirmationModal from '$lib/components/ConfirmationModal.svelte';
    import type { Domain, DNSRecord } from '$lib/types';
    import { api, createQuery } from '$lib/api.svelte';

    let isVerifying = $state(false);
    let showDeleteConfirm = $state(false);
    let copiedState = $state<Record<string, boolean>>({});

    const domainId = page.params.id;

    const domainQuery = createQuery(() => api.domains.get(domainId));
    const dnsQuery = createQuery(() => api.domains.dns(domainId));

    // Reactive alias for convenience in template
    let domain = $derived(domainQuery.data);

    async function handleVerify() {
        if (!domain) return;
        isVerifying = true;
        const result = await api.domains.verify(domain.id);
        
        // Force refetch both overall domain metadata and per-record DNS checks from backend
        domainQuery.refetch();
        dnsQuery.refetch();
        
        if (result.error) {
            toast.error('Verification failed');
        } else if (result.data?.status === 'verified') {
            toast.success('Domain verified successfully!');
        } else {
            toast.error('DNS records not completely matched. Check the table below for status.');
        }
        isVerifying = false;
    }

    async function handleDelete() {
        if (!domain) return;
        const result = await api.domains.delete(domain.id);
        if (result.error) {
            toast.error('Failed to delete domain');
        } else {
            toast.success('Domain deleted');
            goto('/d/domains');
        }
    }

    function copyToClipboard(key: string, text: string) {
        navigator.clipboard.writeText(text);
        copiedState[key] = true;
        setTimeout(() => {
            copiedState[key] = false;
        }, 2000);
        toast.success('Copied to clipboard');
    }

    function getStatusClass(status: string) {
        switch (status.toUpperCase()) {
            case 'VERIFIED': return 'text-emerald-500';
            case 'PENDING': return 'text-amber-500';
            default: return 'text-muted-foreground';
        }
    }

    function downloadCsv() {
        if (!dnsQuery.data) return;
        const headers = ['Status', 'Type', 'TTL', 'Priority', 'Name', 'Content'];
        const csvContent = [
            headers.join(','),
            ...dnsQuery.data.map((record: DNSRecord) => {
                // Escape inner double quotes by doubling them, then wrap the whole string in quotes
                const safeName = `"${record.name.replace(/"/g, '""')}"`;
                const safeContent = `"${record.content.replace(/"/g, '""')}"`;
                return [record.status, record.type, record.ttl, record.priority, safeName, safeContent].join(',');
            })
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `${domain?.name}_dns_records.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
</script>


    {#if domainQuery.loading}
        <div class="flex items-start justify-between">
            <div class="space-y-4 w-full max-w-md">
                <div class="h-4 w-20 bg-muted animate-pulse rounded"></div>
                <div class="h-8 w-64 bg-muted animate-pulse rounded"></div>
                <div class="h-4 w-48 bg-muted animate-pulse rounded"></div>
            </div>
            <div class="h-10 w-10 bg-muted animate-pulse rounded-md"></div>
        </div>
    {:else if domainQuery.error}
        <div class="text-center py-12 text-red-500">
            <p>{domainQuery.error}</p>
            <button onclick={() => goto('/d/domains')} class="mt-4 text-muted-foreground hover:text-foreground text-sm">← Back to Domains</button>
        </div>
    {:else if domain}
        <div class="space-y-6">
            <button 
                onclick={() => goto('/d/domains')}
                class="flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
                <IconChevronLeft size={14} />
                Domains
            </button>
            <div class="flex items-center justify-between">
                <div class="space-y-2">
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
                <div class="flex items-center gap-2">
                <div class="flex items-center gap-2">
                    {#if dnsQuery.data && dnsQuery.data.length > 0}
                        <button 
                            onclick={downloadCsv}
                            class="inline-flex items-center gap-2 text-muted-foreground bg-transparent px-3 py-1.5 rounded-md text-[12px] font-bold tracking-tight hover:bg-muted/10 hover:text-foreground transition-colors"
                        >
                            <IconDownload size={14} />
                            DOWNLOAD CSV
                        </button>
                    {/if}
                    <button 
                        onclick={handleVerify}
                        disabled={isVerifying}
                        class="inline-flex items-center gap-2 bg-surface border border-border-subtle px-3 py-1.5 rounded-md text-[12px] font-bold tracking-tight hover:bg-muted/50 transition-colors disabled:opacity-50"
                    >
                        <IconRefresh size={14} class={isVerifying ? 'animate-spin' : ''} />
                        REFRESH
                    </button>
                </div>
                <button 
                    onclick={() => showDeleteConfirm = true}
                    disabled={isVerifying}
                    class="text-red-500 inline-flex items-center gap-2 bg-surface border border-border-subtle px-3 py-1.5 rounded-md text-[12px] font-bold tracking-tight hover:bg-muted/50 transition-colors disabled:opacity-50"
                >
                    <IconTrash size={14} />
                    DELETE
                </button>
                </div>
            </div>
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

        </div>

        <div class="overflow-x-auto">
            <table class="w-full min-w-[800px] table-fixed text-left border-collapse">
                <thead>
                    <tr class="bg-muted/10 align-middle">
                        <th class="w-32 px-6 py-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground align-middle">Status</th>
                        <th class="w-24 px-6 py-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground align-middle">Type</th>
                        <th class="w-24 px-6 py-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground align-middle">TTL</th>
                        <th class="w-24 px-6 py-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground align-middle">Priority</th>
                        <th class="px-6 py-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground align-middle">Name</th>
                        <th class="px-6 py-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground align-middle">Content</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-border-subtle">
                    {#if dnsQuery.loading}
                        {#each Array(5) as _}
                            <tr class="animate-pulse">
                                <td class="px-6 py-4">
                                    <div class="h-3 w-16 bg-muted rounded-full"></div>
                                </td>
                                <td class="px-6 py-4">
                                    <div class="h-3 w-8 bg-muted rounded-full"></div>
                                </td>
                                <td class="px-6 py-4">
                                    <div class="h-3 w-12 bg-muted rounded-full"></div>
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
                            </tr>
                        {/each}
                    {:else if dnsQuery.data}
                        {#each dnsQuery.data as record}
                            <tr class="group hover:bg-muted/5 transition-colors">
                                <td class="px-6 py-4">
                                    <div class="flex items-center gap-1.5 text-[10px] font-black tracking-wider uppercase {record.status === 'VERIFIED' ? 'text-emerald-500' : 'text-amber-500'}">
                                        <div class="w-1.5 h-1.5 rounded-full {record.status === 'VERIFIED' ? 'bg-emerald-500' : 'bg-amber-500'}"></div>
                                        {record.status}
                                    </div>
                                </td>
                                <td class="px-6 py-4">
                                    <div class="group/tooltip relative w-fit flex items-center gap-1.5">
                                        <span class="text-[12px] font-bold text-foreground">{record.type}</span>
                                        <IconInfoCircle size={14} class="text-muted-foreground hover:text-foreground cursor-help transition-colors" />
                                        <div class="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 opacity-0 group-hover/tooltip:opacity-100 transition-opacity bg-surface border border-border-subtle text-foreground text-[11px] p-2.5 rounded-lg shadow-xl z-10 normal-case font-normal leading-relaxed">
                                            {#if record.type === 'CNAME'}
                                                <strong class="font-semibold block mb-0.5 text-[12px]">DKIM Authentication</strong>
                                                Cryptographically signs your emails to prove they originated from your domain and haven't been tampered with.
                                            {:else if record.name.startsWith('us.') || record.name.startsWith('mail.')}
                                                <strong class="font-semibold block mb-0.5 text-[12px]">SPF Authorization</strong>
                                                Publicly lists the servers authorized to send emails on your behalf, significantly reducing spam placement.
                                            {:else}
                                                <strong class="font-semibold block mb-0.5 text-[12px]">DMARC Policy</strong>
                                                Instructs receiving mail servers on how to handle emails that fail authentication, protecting your overall domain reputation from spoofing.
                                            {/if}
                                        </div>
                                    </div>
                                </td>
                                <td class="px-6 py-4">
                                    <span class="text-[12px] text-muted-foreground font-mono">{record.ttl}</span>
                                </td>
                                <td class="px-6 py-4">
                                    <span class="text-[12px] text-muted-foreground font-mono">{record.priority}</span>
                                </td>
                                <td class="px-6 py-4 min-w-0">
                                    <div class="flex items-center justify-between gap-4 w-full">
                                        <span class="text-[12px] font-mono text-foreground truncate min-w-0">{record.name}</span>
                                        <button onclick={() => copyToClipboard('name-' + record.name, record.name)} class="text-muted-foreground hover:text-indigo-500 transition-all shrink-0">
                                            {#if copiedState['name-' + record.name]}
                                                <IconCheck size={14} class="text-emerald-500" />
                                            {:else}
                                                <IconCopy size={14} />
                                            {/if}
                                        </button>
                                    </div>
                                </td>
                                <td class="px-6 py-4 min-w-0">
                                    <div class="flex items-center justify-between gap-4 w-full">
                                        <span class="text-[12px] font-mono text-foreground truncate min-w-0">{record.content}</span>
                                        <button onclick={() => copyToClipboard('content-' + record.content, record.content)} class="text-muted-foreground hover:text-indigo-500 transition-all shrink-0">
                                            {#if copiedState['content-' + record.content]}
                                                <IconCheck size={14} class="text-emerald-500" />
                                            {:else}
                                                <IconCopy size={14} />
                                            {/if}
                                        </button>
                                    </div>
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
