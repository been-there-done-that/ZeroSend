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
    return editor.getAttributes('columns');
  });

  let gap = $derived((attrs.gap as number) ?? 8);

  function update(key: string, value: number) {
    editor.chain().focus().updateAttributes('columns', { [key]: value }).run();
  }
</script>

<CollapsibleSection title="Columns">
  <div class="prop-row">
    <span class="prop-label">Gap</span>
    <input type="range" class="prop-range" min="0" max="32" value={gap} oninput={(e) => update('gap', Number((e.target as HTMLInputElement).value))} />
  </div>
</CollapsibleSection>
