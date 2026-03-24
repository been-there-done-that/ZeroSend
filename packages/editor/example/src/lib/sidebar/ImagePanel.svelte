<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import { AlignLeft, AlignCenter, AlignRight } from '@zerosend/editor';
  import CollapsibleSection from './CollapsibleSection.svelte';

  interface Props {
    editor: Editor;
    sidebarTx: number;
    nodeType?: string;
  }

  let { editor, sidebarTx, nodeType = 'image' }: Props = $props();

  let attrs = $derived.by(() => {
    void sidebarTx;
    return editor.getAttributes(nodeType);
  });

  let src = $derived((attrs.src as string) ?? '');
  let alt = $derived((attrs.alt as string) ?? '');
  let width = $derived((attrs.width as string | number) ?? 'auto');
  let height = $derived((attrs.height as string | number) ?? 'auto');
  let borderRadius = $derived((attrs.borderRadius as number) ?? 0);
  let alignment = $derived((attrs.alignment as string) ?? (nodeType === 'logo' ? 'left' : 'center'));
  let externalLink = $derived((attrs.externalLink as string) ?? '');

  function update(key: string, value: string | number) {
    editor.chain().focus().updateAttributes(nodeType, { [key]: value }).run();
  }
</script>

<CollapsibleSection title={nodeType === 'logo' ? 'Logo' : 'Image'}>
  <div class="prop-row" style="gap:0.3rem">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#a8a29e" stroke-width="2" style="flex-shrink:0"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
    <input class="prop-text-input" style="max-width:none" type="url" value={src} placeholder="https://..." oninput={(e) => update('src', (e.target as HTMLInputElement).value)} />
  </div>

  <div class="prop-row">
    <span class="prop-label">W</span>
    <input class="prop-number" type="number" min="0" max="600" value={width === 'auto' ? '' : width} placeholder="auto" oninput={(e) => { const v = (e.target as HTMLInputElement).value; update('width', v ? Number(v) : 'auto'); }} />
    <span class="prop-label" style="min-width:auto">H</span>
    <input class="prop-number" type="number" min="0" max="600" value={height === 'auto' ? '' : height} placeholder="auto" oninput={(e) => { const v = (e.target as HTMLInputElement).value; update('height', v ? Number(v) : 'auto'); }} />
  </div>

  <div class="prop-row">
    {#if nodeType !== 'logo'}
      <span class="prop-label">Radius</span>
      <input type="range" class="prop-range" style="max-width:80px" min="0" max="24" value={borderRadius} oninput={(e) => update('borderRadius', Number((e.target as HTMLInputElement).value))} />
    {/if}
    <span class="prop-label" style="min-width:auto">Align</span>
    <div class="btn-group">
      <button class="mini-btn" class:active={alignment === 'left'} onclick={() => update('alignment', 'left')}>
        {@html AlignLeft}
      </button>
      <button class="mini-btn" class:active={alignment === 'center'} onclick={() => update('alignment', 'center')}>
        {@html AlignCenter}
      </button>
      <button class="mini-btn" class:active={alignment === 'right'} onclick={() => update('alignment', 'right')}>
        {@html AlignRight}
      </button>
    </div>
  </div>

  <div class="prop-row">
    <span class="prop-label">Alt</span>
    <input class="prop-text-input" style="max-width:none" type="text" value={alt} placeholder="Description..." oninput={(e) => update('alt', (e.target as HTMLInputElement).value)} />
  </div>

  <div class="prop-row" style="gap:0.3rem">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#a8a29e" stroke-width="2" style="flex-shrink:0"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
    <input class="prop-text-input" style="max-width:none" type="url" value={externalLink} placeholder="External link..." oninput={(e) => update('externalLink', (e.target as HTMLInputElement).value)} />
  </div>
</CollapsibleSection>
