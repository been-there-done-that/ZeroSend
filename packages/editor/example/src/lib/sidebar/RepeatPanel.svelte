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
    return editor.getAttributes('repeat');
  });

  let each = $derived((attrs.each as string) ?? 'items');
  let showIfKey = $derived((attrs.showIfKey as string) ?? '');

  function update(key: string, value: string) {
    editor.chain().focus().updateAttributes('repeat', { [key]: value }).run();
  }
</script>

<CollapsibleSection title="Repeat">
  <div class="prop-row">
    <span class="prop-label">Each</span>
    <input class="prop-text-input" type="text" value={each} placeholder="items" oninput={(e) => update('each', (e.target as HTMLInputElement).value)} />
  </div>

  <div class="prop-row">
    <span class="prop-label">Show If</span>
    <input class="prop-text-input" type="text" value={showIfKey} placeholder="Variable key..." oninput={(e) => update('showIfKey', (e.target as HTMLInputElement).value)} />
  </div>
</CollapsibleSection>
