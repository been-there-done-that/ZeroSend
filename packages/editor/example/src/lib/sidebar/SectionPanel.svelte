<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import CollapsibleSection from './CollapsibleSection.svelte';

  interface Props {
    editor: Editor;
    sidebarTx: number;
  }

  let { editor, sidebarTx }: Props = $props();

  let attrs = $derived.by(() => {
    void sidebarTx;
    return editor.getAttributes('section');
  });

  let backgroundColor = $derived((attrs.backgroundColor as string) ?? '#f7f7f7');
  let borderWidth = $derived((attrs.borderWidth as number) ?? 0);
  let borderColor = $derived((attrs.borderColor as string) ?? '#e2e2e2');
  let borderRadius = $derived((attrs.borderRadius as number) ?? 0);
  let paddingTop = $derived((attrs.paddingTop as number) ?? 0);
  let paddingRight = $derived((attrs.paddingRight as number) ?? 0);
  let paddingBottom = $derived((attrs.paddingBottom as number) ?? 0);
  let paddingLeft = $derived((attrs.paddingLeft as number) ?? 0);
  let showIfKey = $derived((attrs.showIfKey as string) ?? '');

  function update(key: string, value: string | number) {
    editor.chain().focus().updateAttributes('section', { [key]: value }).run();
  }
</script>

<CollapsibleSection title="Section">
  <div class="prop-row">
    <span class="prop-label">Colors</span>
    <div class="prop-control">
      <input type="color" class="color-input" value={backgroundColor} title={backgroundColor} oninput={(e) => update('backgroundColor', (e.target as HTMLInputElement).value)} />
      <input type="color" class="color-input" value={borderColor} title={borderColor} oninput={(e) => update('borderColor', (e.target as HTMLInputElement).value)} />
    </div>
  </div>

  <div class="prop-row">
    <span class="prop-label">Border</span>
    <input type="range" class="prop-range" min="0" max="4" value={borderWidth} oninput={(e) => update('borderWidth', Number((e.target as HTMLInputElement).value))} />
    <span class="prop-label" style="min-width:auto">Radius</span>
    <input type="range" class="prop-range" min="0" max="24" value={borderRadius} oninput={(e) => update('borderRadius', Number((e.target as HTMLInputElement).value))} />
  </div>

  <div class="prop-row">
    <span class="prop-label">Padding</span>
    <div class="prop-grid-4">
      <input type="number" class="prop-number" min="0" max="48" value={paddingTop} placeholder="T" oninput={(e) => update('paddingTop', Number((e.target as HTMLInputElement).value))} />
      <input type="number" class="prop-number" min="0" max="48" value={paddingRight} placeholder="R" oninput={(e) => update('paddingRight', Number((e.target as HTMLInputElement).value))} />
      <input type="number" class="prop-number" min="0" max="48" value={paddingBottom} placeholder="B" oninput={(e) => update('paddingBottom', Number((e.target as HTMLInputElement).value))} />
      <input type="number" class="prop-number" min="0" max="48" value={paddingLeft} placeholder="L" oninput={(e) => update('paddingLeft', Number((e.target as HTMLInputElement).value))} />
    </div>
  </div>

  <div class="prop-row">
    <span class="prop-label">Show If</span>
    <input class="prop-text-input" type="text" value={showIfKey} placeholder="Variable key..." oninput={(e) => update('showIfKey', (e.target as HTMLInputElement).value)} />
  </div>
</CollapsibleSection>
