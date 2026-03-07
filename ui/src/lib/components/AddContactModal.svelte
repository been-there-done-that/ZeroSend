<script lang="ts">
	import { fade, scale } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { focusTrap } from '$lib/actions';
	import { toast } from 'svelte-sonner';
    import { IconUserPlus, IconX } from '@tabler/icons-svelte';
    import CustomSelect from './CustomSelect.svelte';
    import { onMount } from 'svelte';

	let {
		show = $bindable(),
		onSuccess
	} = $props();

    let email = $state('');
    let firstName = $state('');
    let lastName = $state('');
    let selectedGroupIds = $state<string[]>([]);
    let isSaving = $state(false);
    let groups = $state<{id: string, name: string}[]>([]);

	function close() {
		show = false;
        email = '';
        firstName = '';
        lastName = '';
        selectedGroupIds = [];
	}

    onMount(async () => {
        try {
            const res = await fetch('/api/v1/groups');
            if (res.ok) {
                groups = await res.json();
            }
        } catch (err) {
            console.error("Failed to load groups for modal");
        }
    });

    async function handleSave() {
        if (!email) {
            toast.error("Email is required");
            return;
        }

        isSaving = true;
        try {
            const res = await fetch('/api/v1/contacts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email,
                    first_name: firstName || null,
                    last_name: lastName || null,
                    group_ids: selectedGroupIds.length > 0 ? selectedGroupIds : null
                })
            });

            if (res.ok) {
                toast.success("Contact added successfully");
                if (onSuccess) onSuccess();
                close();
            } else {
                const data = await res.json();
                toast.error(data.detail || "Failed to add contact");
            }
        } catch (err) {
            toast.error("Error connecting to server");
        } finally {
            isSaving = false;
        }
    }

    $inspect(selectedGroupIds)
</script>

{#if show}
	<div class="fixed inset-0 z-[100] flex items-center justify-center p-4">
		<!-- Backdrop -->
		<button
			class="absolute inset-0 m-0 h-full w-full cursor-default border-0 bg-black/40 p-0 backdrop-blur-sm"
			onclick={close}
			aria-label="Close"
			tabindex="-1"
			transition:fade={{ duration: 200, easing: cubicOut }}
		></button>

		<!-- Modal -->
		<div
			class="border-border-default relative w-full max-w-[400px] rounded-xl border bg-background p-0 shadow-2xl ring-1 ring-white/5"
			in:scale={{ start: 0.98, duration: 200, easing: cubicOut }}
			out:scale={{ start: 0.98, duration: 150, easing: cubicOut }}
			role="dialog"
			aria-modal="true"
			use:focusTrap={close}
		>
            <!-- Header -->
            <div class="px-6 py-4 border-b border-border-subtle flex items-center justify-between bg-surface/50 rounded-t-xl">
                <div class="flex items-center gap-2">
                    <div class="p-1.5 bg-indigo-500/10 rounded-md text-indigo-500">
                        <IconUserPlus size={18} />
                    </div>
                    <h3 class="text-[15px] font-semibold tracking-tight text-foreground">
                        Add Contact Manually
                    </h3>
                </div>
                <button onclick={close} class="p-1 text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-hover">
                    <IconX size={16} />
                </button>
            </div>

            <!-- Body -->
            <div class="p-6 space-y-4">
                <div class="space-y-1.5">
                    <label for="email" class="text-[11px] font-bold uppercase tracking-widest text-muted-foreground ml-0.5">Email Address <span class="text-red-500">*</span></label>
                    <input 
                        id="email"
                        type="email" 
                        bind:value={email}
                        placeholder="e.g. john@example.com"
                        class="w-full bg-surface border border-border-subtle rounded-lg px-3 py-2 text-[13px] text-foreground focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                        onkeydown={(e) => e.key === 'Enter' && handleSave()}
                    />
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div class="space-y-1.5">
                        <label for="first_name" class="text-[11px] font-bold uppercase tracking-widest text-muted-foreground ml-0.5">First Name</label>
                        <input 
                            id="first_name"
                            type="text" 
                            bind:value={firstName}
                            placeholder="John"
                            class="w-full bg-surface border border-border-subtle rounded-lg px-3 py-2 text-[13px] text-foreground focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                            onkeydown={(e) => e.key === 'Enter' && handleSave()}
                        />
                    </div>
                    <div class="space-y-1.5">
                        <label for="last_name" class="text-[11px] font-bold uppercase tracking-widest text-muted-foreground ml-0.5">Last Name</label>
                        <input 
                            id="last_name"
                            type="text" 
                            bind:value={lastName}
                            placeholder="Doe"
                            class="w-full bg-surface border border-border-subtle rounded-lg px-3 py-2 text-[13px] text-foreground focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                            onkeydown={(e) => e.key === 'Enter' && handleSave()}
                        />
                    </div>
                </div>

                <div class="space-y-1.5">
                    <label for="groups" class="text-[11px] font-bold uppercase tracking-widest text-muted-foreground ml-0.5">Assign to Groups</label>
                    <CustomSelect 
                        multiple={true}
                        options={groups.map(g => ({ value: g.id, label: g.name }))}
                        bind:value={selectedGroupIds}
                        placeholder="Select groups..."
                    />
                </div>
            </div>

            <!-- Footer -->
			<div class="px-6 py-4 bg-surface/50 border-t border-border-subtle flex items-center justify-end gap-3 rounded-b-xl">
				<button
					onclick={close}
                    disabled={isSaving}
					class="px-4 py-2 text-[12px] font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
				>
					Cancel
				</button>
				<button
					onclick={handleSave}
                    disabled={isSaving}
					class="px-4 py-2 text-[12px] font-bold uppercase tracking-widest bg-foreground text-background hover:opacity-90 transition-opacity rounded-lg disabled:opacity-50 min-w-[100px]"
				>
					{isSaving ? 'Saving...' : 'Add Contact'}
				</button>
			</div>
		</div>
	</div>
{/if}
