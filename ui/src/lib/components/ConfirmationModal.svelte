<script lang="ts">
	import { fade, scale } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { focusTrap } from '$lib/actions';

	let {
		show = $bindable(),
		title,
		message,
		confirmText = 'Confirm',
		cancelText = 'Cancel',
		confirmIcon: ConfirmIcon,
		cancelIcon: CancelIcon,
		onConfirm,
		critical = false
	} = $props();

	let isConfirming = $state(false);

	function close() {
		show = false;
	}
</script>

{#if show}
	<div class="fixed inset-0 z-[100] flex items-center justify-center p-4">
		<!-- Coordinated Backdrop Transition -->
		<button
			class="absolute inset-0 m-0 h-full w-full cursor-default border-0 bg-black/40 p-0"
			onclick={close}
			aria-label="Close"
			tabindex="-1"
			transition:fade={{ duration: 300, easing: cubicOut }}
		></button>

		<!-- Coordinated Content Transition -->
		<div
			class="border-border-default relative w-full max-w-[340px] rounded-md border bg-background p-6 text-center shadow-2xl ring-1 ring-white/5"
			in:scale={{ start: 0.99, duration: 300, easing: cubicOut }}
			out:scale={{ start: 0.99, duration: 200, easing: cubicOut }}
			role="dialog"
			aria-modal="true"
			use:focusTrap={close}
		>
			<h3 class="mb-2 text-base font-semibold tracking-tight text-foreground">
				{title}
			</h3>

			{#if message}
				<p class="mb-6 px-1 text-[13px] leading-relaxed text-muted-foreground">
					{message}
				</p>
			{/if}

			<div class="flex items-center justify-between">
				<button
					onclick={close}
					class="hover:border-border-default flex w-auto cursor-pointer items-center justify-center gap-2 rounded-md border border-border-subtle bg-muted/20 px-4 py-2 text-[13px] font-semibold whitespace-nowrap text-foreground transition-all outline-none hover:bg-muted/40"
				>
					{#if CancelIcon}
						<CancelIcon size={14} />
					{/if}
					{cancelText}
				</button>
				<button
					onclick={async () => {
						isConfirming = true;
						try {
							await onConfirm();
						} finally {
							isConfirming = false;
							close();
						}
					}}
					disabled={isConfirming}
					class="flex w-auto cursor-pointer items-center justify-center gap-2 rounded-md px-4 py-2 text-[13px] font-bold whitespace-nowrap shadow-md transition-all outline-none focus-visible:ring-2 disabled:opacity-50 disabled:cursor-not-allowed {critical
						? 'bg-red-500 text-white hover:bg-red-600 focus-visible:ring-red-500/50'
						: 'bg-accent text-white hover:opacity-90 focus-visible:ring-accent/50'}"
				>
					{#if isConfirming}
						<!-- simple spinner -->
						<svg class="animate-spin -ml-1 mr-1 h-3.5 w-3.5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
							<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
							<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
						</svg>
					{:else if ConfirmIcon}
						<ConfirmIcon size={14} />
					{/if}
					{confirmText}
				</button>
			</div>
		</div>
	</div>
{/if}
