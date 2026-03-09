<script lang="ts">
  import type { NodeViewProps } from '@tiptap/core';
  import { NodeViewWrapper, NodeViewContent } from 'svelte-tiptap';

  let { editor, getPos, node, selected, updateAttributes }: NodeViewProps = $props();
</script>

<NodeViewWrapper
  class={`zerosend-node-view zerosend-repeat-node ${selected ? 'is-selected' : ''}`}
  data-type="repeat"
  data-drag-handle={editor.isEditable}
  draggable={editor.isEditable}
>
  <div class="zerosend-repeat-header" contenteditable="false">
    <span class="zerosend-repeat-badge">Repeat</span>
    {#if selected && editor.isEditable}
      <input
        class="zerosend-input zerosend-repeat-input"
        type="text"
        value={node.attrs.each || 'items'}
        placeholder="items"
        oninput={(event) =>
          updateAttributes({ each: (event.currentTarget as HTMLInputElement).value })}
      />
    {:else}
      <button
        class="zerosend-repeat-trigger"
        type="button"
        onclick={() => editor.commands.setNodeSelection(getPos())}
      >
        each: {node.attrs.each || 'items'}
      </button>
    {/if}
  </div>
  <NodeViewContent class="zerosend-repeat-content" />
</NodeViewWrapper>
