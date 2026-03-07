<script lang="ts">
    import { IconChevronDown, IconCheck, IconX } from '@tabler/icons-svelte';
    import { fly } from 'svelte/transition';

    let {
        options = [],
        value = $bindable() as any,
        placeholder = 'Select...',
        disabled = false,
        className = '',
        multiple = false,
        onchange = (v: any) => {}
    } = $props();

    let isOpen = $state(false);
    let container: HTMLDivElement | undefined = $state();
    const listboxId = 'listbox-' + Math.random().toString(36).substr(2, 9);

    function toggle() {
        if (!disabled) isOpen = !isOpen;
    }

    function isSelected(val: string) {
        if (multiple && Array.isArray(value)) {
            return value.includes(val);
        }
        return value === val;
    }

    let filteredOptions = $derived(
        options.filter(o => multiple ? !isSelected(o.value) : true)
    );

    function select(option: any) {
        if (option.disabled) return;
        
        if (multiple) {
            const currentValues = Array.isArray(value) ? [...value] : [];
            const index = currentValues.indexOf(option.value);
            if (index === -1) {
                currentValues.push(option.value);
            } else {
                currentValues.splice(index, 1);
            }
            value = currentValues;
        } else {
            value = option.value;
            isOpen = false;
        }
        
        if (onchange) onchange(value);
    }

    function removeValue(val: string, e: MouseEvent) {
        e.stopPropagation();
        if (multiple && Array.isArray(value)) {
            value = value.filter(v => v !== val);
            if (onchange) onchange(value);
        }
    }

    function getLabel(val: string) {
        return options.find(o => o.value === val)?.label || val;
    }

    function handleKeyDown(e: KeyboardEvent) {
        if (disabled) return;
        if (e.key === 'Enter' || e.key === ' ') {
            if (isOpen && container?.contains(document.activeElement)) {
                // If focus is on an option, Enter is already handled there
                return;
            }
            e.preventDefault();
            toggle();
        } else if (e.key === 'Escape') {
            isOpen = false;
        }
    }

    function handleClickOutside(e: MouseEvent) {
        if (isOpen && container && !container.contains(e.target as Node)) {
            isOpen = false;
        }
    }
</script>

<svelte:window onclick={handleClickOutside} />

<div 
    class="relative {className} {isOpen ? 'z-[100]' : 'z-auto'}"
    bind:this={container}
    onkeydown={handleKeyDown}
    role="combobox"
    tabindex="0"
    aria-expanded={isOpen}
    aria-haspopup="listbox"
    aria-controls={listboxId}
    aria-label={placeholder}
>
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <div
        role="button"
        tabindex="-1"
        onclick={toggle}
        class="w-full flex items-center justify-between gap-2 px-3 py-1.5 bg-surface border {isOpen ? 'border-indigo-500 ring-2 ring-indigo-500/10' : 'border-border-subtle'} rounded-lg text-[13px] transition-all focus:outline-none {disabled ? 'opacity-50 bg-surface/50 cursor-not-allowed' : 'cursor-pointer hover:border-indigo-500/50'} shadow-sm min-h-[38px]"
    >
        <div class="flex flex-wrap gap-1 items-center overflow-hidden">
            {#if multiple && Array.isArray(value) && value.length > 0}
                {#each value as val}
                    <span class="flex items-center gap-1 bg-indigo-500/10 text-indigo-600 px-1.5 py-0.5 rounded text-[11px] font-medium border border-indigo-500/10">
                        {getLabel(val)}
                        <button 
                            type="button"
                            onclick={(e) => removeValue(val, e)} 
                            class="hover:text-indigo-800 transition-colors cursor-pointer"
                            aria-label="Remove {getLabel(val)}"
                        >
                            <IconX size={10} />
                        </button>
                    </span>
                {/each}
            {:else if !multiple && value}
                <span class="truncate text-foreground font-medium">
                    {getLabel(value.toString())}
                </span>
            {:else}
                <span class="text-muted-foreground truncate">{placeholder}</span>
            {/if}
        </div>
        <IconChevronDown size={14} class="text-muted-foreground shrink-0 transition-transform {isOpen ? 'rotate-180' : ''}" />
    </div>

    {#if isOpen}
        <ul
            id={listboxId}
            role="listbox"
            transition:fly={{ y: 2, duration: 150 }}
            class="absolute z-[100] w-full mt-1.5 bg-background border border-border-subtle rounded-md shadow-[0_10px_40px_-10px_rgba(0,0,0,0.2)] max-h-60 overflow-y-auto py-1.5 outline-none ring-1 ring-black/5"
        >
            {#each filteredOptions as option}
                <li
                    role="option"
                    aria-selected={isSelected(option.value)}
                    class="group flex items-center justify-between px-3 py-2 text-[13px] cursor-pointer transition-colors
                           {option.disabled ? 'opacity-30 cursor-not-allowed grayscale' : 'hover:bg-indigo-500/5 text-foreground hover:text-indigo-600'}
                           {isSelected(option.value) ? 'bg-indigo-500/5 text-indigo-600 font-semibold' : ''}"
                    onclick={() => select(option)}
                    onkeydown={(e) => e.key === 'Enter' && select(option)}
                    tabindex="0"
                >
                    <span class="truncate">{option.label}</span>
                    {#if isSelected(option.value)}
                        <IconCheck size={14} class="text-indigo-500" />
                    {/if}
                </li>
            {/each}
            {#if filteredOptions.length === 0}
                <li class="px-3 py-2 text-[12px] text-muted-foreground italic text-center">
                    {multiple && options.length > 0 ? 'All items selected' : 'No options available'}
                </li>
            {/if}
        </ul>
    {/if}
</div>
