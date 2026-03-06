<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import { IconChevronDown, IconCheck } from '@tabler/icons-svelte';
    import { fly } from 'svelte/transition';

    export let options: { value: string, label: string, disabled?: boolean }[] = [];
    export let value = '';
    export let placeholder = 'Select...';
    export let disabled = false;
    export let className = '';
    export let allowCustom = false;

    const dispatch = createEventDispatcher();
    let isOpen = false;
    let container: HTMLDivElement;
    let inputElement: HTMLInputElement;

    let searchQuery = '';
    let isFocused = false;

    $: {
        if (!isFocused) {
            const selected = options.find(o => o.value === value);
            searchQuery = selected ? selected.label : (allowCustom ? value : '');
        }
    }

    $: filteredOptions = searchQuery && isFocused
        ? options.filter(o => o.label.toLowerCase().includes(searchQuery.toLowerCase()))
        : options;

    function toggle() {
        if (disabled) return;
        isOpen = !isOpen;
        if (isOpen) {
            setTimeout(() => inputElement?.focus(), 0);
        }
    }

    function select(option: typeof options[0]) {
        if (option.disabled) return;
        value = option.value;
        searchQuery = option.label;
        isOpen = false;
        dispatch('change', value);
    }

    function handleInput(e: Event) {
        const target = e.target as HTMLInputElement;
        searchQuery = target.value;
        isOpen = true;
        if (allowCustom) {
            value = searchQuery;
            dispatch('change', value);
        }
    }

    function handleFocus() {
        isFocused = true;
        isOpen = true;
    }

    function handleBlur() {
        setTimeout(() => {
            isFocused = false;
            if (!allowCustom) {
                const selected = options.find(o => o.value === value);
                searchQuery = selected ? selected.label : '';
            }
        }, 200);
    }

    function handleKeyDown(e: KeyboardEvent) {
        if (disabled) return;
        if (e.key === 'Enter') {
            const exactMatch = options.find(o => o.label.toLowerCase() === searchQuery.toLowerCase());
            if (exactMatch) {
                select(exactMatch);
            } else if (allowCustom && searchQuery) {
                value = searchQuery;
                isOpen = false;
            }
            e.preventDefault();
        } else if (e.key === 'Escape') {
            isOpen = false;
            inputElement?.blur();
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
    role="combobox"
    aria-expanded={isOpen}
    aria-haspopup="listbox"
    aria-controls="combobox-listbox"
>
    <div class="relative w-full">
        <input
            bind:this={inputElement}
            type="text"
            {disabled}
            placeholder={placeholder}
            bind:value={searchQuery}
            on:input={handleInput}
            on:focus={handleFocus}
            on:blur={handleBlur}
            on:keydown={handleKeyDown}
            class="w-full flex items-center justify-between gap-2 px-3 py-2 bg-background border {isOpen ? 'border-indigo-500 ring-2 ring-indigo-500/10' : 'border-border-subtle'} rounded text-[13px] transition-all focus:outline-none disabled:opacity-50 disabled:bg-surface/50 shadow-sm hover:border-indigo-500/50 pr-8"
        />
        <button 
            type="button" 
            on:click={toggle} 
            class="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            tabindex="-1"
        >
            <IconChevronDown size={14} class="transition-transform {isOpen ? 'rotate-180' : ''}" />
        </button>
    </div>

    {#if isOpen && (filteredOptions.length > 0 || (allowCustom && searchQuery))}
        <ul
            id="combobox-listbox"
            role="listbox"
            transition:fly={{ y: 2, duration: 150 }}
            class="absolute z-[100] w-full mt-1.5 bg-background border border-border-subtle rounded-md shadow-[0_10px_40px_-10px_rgba(0,0,0,0.2)] max-h-68 overflow-y-auto py-1.5 outline-none ring-1 ring-black/5"
        >
            {#each filteredOptions as option}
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
            
            {#if allowCustom && searchQuery && !options.find(o => o.label.toLowerCase() === searchQuery.toLowerCase())}
                <li
                    role="option"
                    aria-selected={value === searchQuery}
                    class="group flex items-center justify-between px-3 py-2 text-[13px] cursor-pointer transition-colors hover:bg-indigo-500/5 text-indigo-600 italic border-t border-border-subtle mt-1"
                    on:click={() => { value = searchQuery; isOpen = false; }}
                    on:keydown={(e) => { if (e.key === 'Enter') { value = searchQuery; isOpen = false; } }}
                    tabindex="0"
                >
                    <span class="truncate pr-2">Create "{searchQuery}"</span>
                </li>
            {/if}
        </ul>
    {/if}
</div>
