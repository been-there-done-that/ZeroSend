<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import { IconChevronDown, IconCheck } from '@tabler/icons-svelte';
    import { fly } from 'svelte/transition';

    export let options: { value: string, label: string, disabled?: boolean }[] = [];
    export let value = '';
    export let placeholder = 'Select...';
    export let disabled = false;
    export let className = '';

    const dispatch = createEventDispatcher();
    let isOpen = false;
    let selectedLabel = '';
    let container: HTMLDivElement;

    $: {
        const selected = options.find(o => o.value === value);
        selectedLabel = selected ? selected.label : '';
    }

    function toggle() {
        if (!disabled) isOpen = !isOpen;
    }

    function select(option: typeof options[0]) {
        if (option.disabled) return;
        value = option.value;
        isOpen = false;
        dispatch('change', value);
    }

    function handleKeyDown(e: KeyboardEvent) {
        if (disabled) return;
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggle();
        } else if (e.key === 'Escape') {
            isOpen = false;
        } else if (e.key === 'ArrowDown' && isOpen) {
            e.preventDefault();
            const index = options.findIndex(o => o.value === value);
            const nextIndex = (index + 1) % options.length;
            value = options[nextIndex].value;
        } else if (e.key === 'ArrowUp' && isOpen) {
            e.preventDefault();
            const index = options.findIndex(o => o.value === value);
            const prevIndex = (index - 1 + options.length) % options.length;
            value = options[prevIndex].value;
        }
    }

    function handleClickOutside(e: MouseEvent) {
        if (isOpen && container && !container.contains(e.target as Node)) {
            isOpen = false;
        }
    }
</script>

<svelte:window on:click={handleClickOutside} />

<div 
    class="relative {className} {isOpen ? 'z-[100]' : 'z-auto'}"
    bind:this={container}
    on:keydown={handleKeyDown}
    role="combobox"
    tabindex="-1"
    aria-expanded={isOpen}
    aria-haspopup="listbox"
    aria-controls="select-listbox"
>
    <button
        type="button"
        on:click={toggle}
        {disabled}
        class="w-full flex items-center justify-between gap-2 px-3 py-1.5 bg-background border {isOpen ? 'border-indigo-500 ring-2 ring-indigo-500/10' : 'border-border-subtle'} rounded text-[13px] transition-all focus:outline-none disabled:opacity-50 disabled:bg-surface/50 shadow-sm hover:border-indigo-500/50"
    >
        <span class="truncate {value ? 'text-foreground font-medium' : 'text-muted-foreground'}">
            {selectedLabel || placeholder}
        </span>
        <IconChevronDown size={14} class="text-muted-foreground transition-transform {isOpen ? 'rotate-180' : ''}" />
    </button>

    {#if isOpen}
        <ul
            id="select-listbox"
            role="listbox"
            transition:fly={{ y: 2, duration: 150 }}
            class="absolute z-[100] w-full mt-1.5 bg-background border border-border-subtle rounded-md shadow-[0_10px_40px_-10px_rgba(0,0,0,0.2)] max-h-68 overflow-y-auto py-1.5 outline-none ring-1 ring-black/5"
        >
            {#each options as option}
                <li
                    role="option"
                    aria-selected={value === option.value}
                    class="group flex items-center justify-between px-3 py-2 text-[13px] cursor-pointer transition-colors
                           {option.disabled ? 'opacity-30 cursor-not-allowed grayscale' : 'hover:bg-indigo-500/5 text-foreground hover:text-indigo-600'}
                           {value === option.value ? 'bg-indigo-500/5 text-indigo-600 font-semibold' : ''}"
                    on:click={() => select(option)}
                    on:keydown={(e) => e.key === 'Enter' && select(option)}
                    tabindex="0"
                >
                    <span class="truncate">{option.label}</span>
                    {#if value === option.value}
                        <IconCheck size={14} class="text-indigo-500" />
                    {/if}
                </li>
            {/each}
        </ul>
    {/if}
</div>
