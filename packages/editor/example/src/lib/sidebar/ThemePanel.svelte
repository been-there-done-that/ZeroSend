<script lang="ts">
  import type { createEditorState } from '$lib/editor-state.svelte';
  import CollapsibleSection from './CollapsibleSection.svelte';

  interface Props {
    es: ReturnType<typeof createEditorState>;
    fontOptions: Array<{ label: string; family: string }>;
  }

  let { es, fontOptions }: Props = $props();
</script>

<CollapsibleSection title="Theme">
  <div class="prop-row">
    <span class="prop-label">Colors</span>
    <div class="prop-control">
      <input type="color" class="color-input" bind:value={es.bodyBg} title="Body: {es.bodyBg}" />
      <input type="color" class="color-input" bind:value={es.containerBg} title="Container: {es.containerBg}" />
      <input type="color" class="color-input" bind:value={es.buttonBg} title="Button: {es.buttonBg}" />
    </div>
  </div>

  <div class="prop-row">
    <span class="prop-label">Font</span>
    <select class="prop-select" bind:value={es.fontFamily}>
      {#each fontOptions as opt}
        <option value={opt.family}>{opt.label}</option>
      {/each}
    </select>
  </div>

  <div class="prop-row">
    <span class="prop-label">Radius</span>
    <input type="range" class="prop-range" style="max-width:80px" min="0" max="24" bind:value={es.borderRadius} />
    <span class="prop-label" style="min-width:auto">Pad</span>
    <input type="range" class="prop-range" style="max-width:80px" min="0" max="48" bind:value={es.containerPadding} />
  </div>
</CollapsibleSection>
