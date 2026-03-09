<script lang="ts">
  import type { NodeViewProps } from '@tiptap/core';
  import { NodeViewWrapper, NodeViewContent } from 'svelte-tiptap';
  import { cn } from '../../utils/classname';
  import type { HtmlCodeBlockAttributes } from './html';

  let { node, updateAttributes }: NodeViewProps = $props();

  let previewElement = $state<HTMLDivElement | null>(null);

  const attrs = $derived(node.attrs as HtmlCodeBlockAttributes);
  const html = $derived.by(() => {
    return node.content.content.reduce((acc, cur) => {
      if (cur.type.name === 'text') {
        return acc + (cur.text ?? '');
      }

      if (cur.type.name === 'variable') {
        const fallback = cur.attrs?.fallback
          ? `,fallback=${cur.attrs.fallback}`
          : '';
        return `${acc}{{${cur.attrs?.id}${fallback}}}`;
      }

      return acc;
    }, '');
  });

  $effect(() => {
    if (!previewElement || attrs.activeTab !== 'preview') {
      return;
    }

    const root = previewElement.shadowRoot ?? previewElement.attachShadow({ mode: 'open' });
    root.innerHTML = '';

    const style = document.createElement('style');
    style.textContent = `
      :host, * { box-sizing: border-box; }
      body, div { margin: 0; }
      blockquote, h1, h2, h3, img, li, ol, p, ul { margin: 0; }
    `;

    const container = document.createElement('div');
    container.innerHTML = html || '<div style="min-height:40px"></div>';

    root.append(style, container);
  });
</script>

<NodeViewWrapper class="zerosend-node-view zerosend-html-node" data-type="htmlCodeBlock">
  <div class="zerosend-html-tabs" contenteditable="false">
    <button
      class={`zerosend-tab ${attrs.activeTab !== 'preview' ? 'is-active' : ''}`}
      type="button"
      onclick={() => updateAttributes({ activeTab: 'code' })}
    >
      Code
    </button>
    <button
      class={`zerosend-tab ${attrs.activeTab === 'preview' ? 'is-active' : ''}`}
      type="button"
      onclick={() => updateAttributes({ activeTab: 'preview' })}
    >
      Preview
    </button>
  </div>

  {#if attrs.activeTab === 'preview'}
    <div class="zerosend-html-preview" bind:this={previewElement} contenteditable="false"></div>
  {:else}
    <pre class="zerosend-code-shell">
      <NodeViewContent as="code" class={cn('zerosend-code-content', attrs.language ? `language-${attrs.language}` : '')} />
    </pre>
  {/if}
</NodeViewWrapper>
