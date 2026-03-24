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
    return editor.getAttributes('spacer');
  });

  let height = $derived((attrs.height as number) ?? 8);

  function setHeight(value: number) {
    editor.chain().focus().updateAttributes('spacer', { height: value }).run();
  }
</script>

<CollapsibleSection title="Spacer">
  <div class="prop-row">
    <span class="prop-label">Height</span>
    <input type="range" class="prop-range" min="4" max="96" value={height} oninput={(e) => setHeight(Number((e.target as HTMLInputElement).value))} />
    <span class="prop-value" style="min-width:2rem;text-align:right">{height}px</span>
  </div>
</CollapsibleSection>
