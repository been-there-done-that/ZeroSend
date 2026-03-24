<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import { AlignLeft, AlignCenter, AlignRight } from '@zerosend/editor';
  import CollapsibleSection from './CollapsibleSection.svelte';

  interface Props {
    editor: Editor;
    sidebarTx: number;
  }

  let { editor, sidebarTx }: Props = $props();

  let attrs = $derived.by(() => {
    void sidebarTx;
    return editor.getAttributes('button');
  });

  let text = $derived((attrs.text as string) ?? 'Button');
  let url = $derived((attrs.url as string) ?? '');
  let buttonColor = $derived((attrs.buttonColor as string) ?? '#111827');
  let textColor = $derived((attrs.textColor as string) ?? '#ffffff');
  let variant = $derived((attrs.variant as string) ?? 'filled');
  let borderRadius = $derived((attrs.borderRadius as string) ?? 'smooth');
  let alignment = $derived((attrs.alignment as string) ?? 'left');
  let paddingTop = $derived((attrs.paddingTop as number) ?? 10);
  let paddingRight = $derived((attrs.paddingRight as number) ?? 32);
  let paddingBottom = $derived((attrs.paddingBottom as number) ?? 10);
  let paddingLeft = $derived((attrs.paddingLeft as number) ?? 32);

  function update(key: string, value: string | number) {
    editor.chain().focus().updateAttributes('button', { [key]: value }).run();
  }
</script>

<CollapsibleSection title="Button">
  <input class="prop-text-input" style="max-width:none" type="text" value={text} placeholder="Button text..." oninput={(e) => update('text', (e.target as HTMLInputElement).value)} />

  <div class="prop-row" style="gap:0.3rem">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#a8a29e" stroke-width="2" style="flex-shrink:0"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
    <input class="prop-text-input" style="max-width:none" type="url" value={url} placeholder="https://..." oninput={(e) => update('url', (e.target as HTMLInputElement).value)} />
  </div>

  <div class="prop-row">
    <span class="prop-label">Colors</span>
    <div class="prop-control">
      <input type="color" class="color-input" value={buttonColor} title="Button: {buttonColor}" oninput={(e) => update('buttonColor', (e.target as HTMLInputElement).value)} />
      <input type="color" class="color-input" value={textColor} title="Text: {textColor}" oninput={(e) => update('textColor', (e.target as HTMLInputElement).value)} />
    </div>
  </div>

  <div class="prop-row">
    <select class="prop-select" style="max-width:none;flex:1" value={variant} onchange={(e) => update('variant', (e.target as HTMLSelectElement).value)}>
      <option value="filled">Filled</option>
      <option value="outline">Outline</option>
    </select>
    <select class="prop-select" style="max-width:none;flex:1" value={borderRadius} onchange={(e) => update('borderRadius', (e.target as HTMLSelectElement).value)}>
      <option value="sharp">Sharp</option>
      <option value="smooth">Smooth</option>
      <option value="round">Round</option>
    </select>
  </div>

  <div class="prop-row">
    <span class="prop-label">Align</span>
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
    <span class="prop-label">Padding</span>
    <div class="prop-grid-4">
      <input type="number" class="prop-number" min="0" max="40" value={paddingTop} placeholder="T" oninput={(e) => update('paddingTop', Number((e.target as HTMLInputElement).value))} />
      <input type="number" class="prop-number" min="0" max="60" value={paddingRight} placeholder="R" oninput={(e) => update('paddingRight', Number((e.target as HTMLInputElement).value))} />
      <input type="number" class="prop-number" min="0" max="40" value={paddingBottom} placeholder="B" oninput={(e) => update('paddingBottom', Number((e.target as HTMLInputElement).value))} />
      <input type="number" class="prop-number" min="0" max="60" value={paddingLeft} placeholder="L" oninput={(e) => update('paddingLeft', Number((e.target as HTMLInputElement).value))} />
    </div>
  </div>
</CollapsibleSection>
