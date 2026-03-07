<script lang="ts">
    import { onMount } from 'svelte';
    import { IconPlus, IconWorld, IconTrash, IconChevronRight, IconCheck, IconAlertCircle, IconClock } from '@tabler/icons-svelte';
    import { toast } from 'svelte-sonner';
    import type { Domain } from '$lib/types';
    import { fly, scale } from 'svelte/transition';
    import { goto } from '$app/navigation';
    import { focusTrap } from '$lib/actions';

    let domains: Domain[] = $state([]);
    let isLoading = $state(true);
    let showAddModal = $state(false);
    let domainName = $state('');
    let isSubmitting = $state(false);

    onMount(async () => {
        await fetchDomains();
        isLoading = false;
    });

    async function fetchDomains() {
        try {
            const res = await fetch('/api/v1/domains');
            if (res.ok) domains = await res.json();
        } catch (e) {
            toast.error('Failed to load domains');
        }
    }

    async function handleAddDomain(e: Event) {
        e.preventDefault();
        isSubmitting = true;

        try {
            const res = await fetch('/api/v1/domains', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: domainName })
            });

            if (res.ok) {
                const added = await res.json();
                domains = [...domains, added];
                showAddModal = false;
                domainName = '';
                toast.success('Domain added. Please configure DNS records.');
                goto(`/d/domains/${added.id}`);
            } else {
                const err = await res.json();
                toast.error(err.detail || 'Failed to add domain');
            }
        } catch (e) {
            toast.error('Network error');
        } finally {
            isSubmitting = false;
        }
    }

    function formatDate(dateStr: string) {
        return new Date(dateStr).toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    }
</script>

<div class="max-w-5xl mx-auto space-y-8">
    <div class="flex items-center justify-between">
        <div>
            <h1 class="text-2xl font-semibold tracking-tight">Domains</h1>
            <p class="text-[13px] text-muted-foreground mt-1 max-w-2xl">
                Add and manage authorized domains used for sending emails to ensure proper authentication and delivery.
            </p>
        </div>
        <button 
            onclick={() => showAddModal = true}
            class="inline-flex items-center gap-2 bg-foreground text-background px-4 py-2 rounded-md text-[13px] font-semibold hover:bg-foreground/90 transition-colors shadow-sm"
        >
            <IconPlus size={16} />
            ADD DOMAIN
        </button>
    </div>

    {#if isLoading}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            {#each Array(2) as _}
                <div class="h-40 bg-muted/20 animate-pulse rounded-xl border border-border-subtle"></div>
            {/each}
        </div>
    {:else if domains.length === 0}
        <div class="flex flex-col items-center justify-center py-20 bg-muted/10 rounded-xl border border-dashed border-border-subtle">
            <IconWorld size={48} class="text-muted-foreground/30 mb-4" />
            <h3 class="text-sm font-medium text-foreground">No domains added</h3>
            <p class="text-[13px] text-muted-foreground mt-1 mb-6">Add a domain to start sending emails from your own address.</p>
            <button 
                onclick={() => showAddModal = true}
                class="bg-foreground text-background px-4 py-2 rounded-md text-[13px] font-semibold hover:bg-foreground/90 transition-colors"
            >
                Add your first domain
            </button>
        </div>
    {:else}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            {#each domains as domain}
                <button 
                    onclick={() => goto(`/d/domains/${domain.id}`)}
                    class="group relative flex flex-col bg-background border border-border-subtle hover:border-indigo-500/50 rounded-xl transition-all shadow-sm hover:shadow-md text-left overflow-hidden"
                >
                    <div class="p-6">
                        <div class="flex items-start justify-between mb-8">
                            <h3 class="text-lg font-bold tracking-tight text-foreground">{domain.name}</h3>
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

                        <div class="flex gap-10">
                            <div>
                                <p class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Added On</p>
                                <p class="text-[13px] font-medium text-foreground">{formatDate(domain.created_at)}</p>
                            </div>
                            <div>
                                <p class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Region</p>
                                <p class="text-[13px] font-medium text-foreground">{domain.region}</p>
                            </div>
                        </div>
                    </div>

                    <div class="mt-auto px-6 py-3 bg-muted/30 border-t border-border-subtle flex items-center justify-between group-hover:bg-indigo-500/5 transition-colors">
                        <span class="text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground group-hover:text-indigo-600">DNS RECORDS</span>
                        <IconChevronRight size={14} class="text-muted-foreground group-hover:text-indigo-600 transition-transform group-hover:translate-x-1" />
                    </div>
                </button>
            {/each}
        </div>
    {/if}
</div>

<!-- Add Domain Modal -->
{#if showAddModal}
    <div class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="absolute inset-0 bg-background/80 backdrop-blur-sm" onclick={() => showAddModal = false}></div>
        
        <div 
            class="relative w-full max-w-md bg-background border border-border-subtle rounded-xl shadow-2xl p-6"
            transition:scale={{ duration: 200, start: 0.95 }}
            use:focusTrap={() => showAddModal = false}
        >
            <div class="flex items-center justify-between mb-6">
                <h2 class="text-lg font-semibold">Verify New Domain</h2>
                <button onclick={() => showAddModal = false} class="text-muted-foreground hover:text-foreground">
                    <IconPlus class="rotate-45" size={20} />
                </button>
            </div>

            <form onsubmit={handleAddDomain} class="space-y-4">
                <div class="space-y-1.5">
                    <label for="domain-name" class="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Domain Name</label>
                    <input 
                        id="domain-name"
                        bind:value={domainName}
                        placeholder="e.g. acme.com"
                        required
                        class="w-full bg-surface border border-border-subtle rounded-md px-3 py-2 text-[13px] focus:outline-none focus:border-indigo-500 transition-colors"
                    />
                    <p class="text-[11px] text-muted-foreground italic">You will need to add DNS records to your domain provider.</p>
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
                        disabled={isSubmitting || !domainName}
                        class="bg-foreground text-background px-6 py-2 rounded-md text-[13px] font-semibold hover:bg-foreground/90 transition-all disabled:opacity-50 flex items-center gap-2"
                    >
                        {#if isSubmitting}
                            <div class="w-4 h-4 border-2 border-background/30 border-t-background rounded-full animate-spin"></div>
                        {/if}
                        ADD DOMAIN
                    </button>
                </div>
            </form>
        </div>
    </div>
{/if}
