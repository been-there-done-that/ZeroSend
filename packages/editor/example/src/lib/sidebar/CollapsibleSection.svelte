<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    defaultOpen?: boolean;
    children: Snippet;
  }

  let { title, defaultOpen = true, children }: Props = $props();
  let open = $state(defaultOpen);
</script>

<div class="sidebar-section">
  <button class="section-title section-toggle" onclick={() => (open = !open)}>
    <svg class="chevron" class:collapsed={!open} width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
    {title}
  </button>
  {#if open}
    {@render children()}
  {/if}
</div>

<style>
  .section-toggle {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    border: none;
    background: none;
    padding: 0;
    cursor: pointer;
    user-select: none;
  }
  .chevron {
    transition: transform 120ms;
    flex-shrink: 0;
  }
  .chevron.collapsed {
    transform: rotate(-90deg);
  }
</style>
