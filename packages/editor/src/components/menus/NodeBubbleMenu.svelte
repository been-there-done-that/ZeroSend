<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import { BubbleMenu } from 'svelte-tiptap';
  import { isCustomNodeSelected } from '../../utils/is-custom-node-selected';
  import { deleteNode } from '../../utils/delete-node';

  interface Props {
    editor: Editor;
  }

  let { editor }: Props = $props();

  const supportedNodeTypes = [
    'button',
    'linkCard',
    'htmlCodeBlock',
  ];

  const currentType = $derived.by(() => {
    for (const type of supportedNodeTypes) {
      if (editor.isActive(type)) {
        return type;
      }
    }

    return null;
  });

  const supportsAlignment = $derived(
    currentType === 'button' || currentType === 'image' || currentType === 'logo'
  );

  function applyAlignment(alignment: 'left' | 'center' | 'right') {
    if (!currentType || !supportsAlignment) {
      return;
    }

    editor.chain().focus().updateAttributes(currentType, { alignment }).run();
  }

  function toggleHtmlPreview() {
    if (currentType !== 'htmlCodeBlock') {
      return;
    }

    const activeTab = editor.getAttributes('htmlCodeBlock').activeTab ?? 'code';
    editor
      .chain()
      .focus()
      .updateAttributes('htmlCodeBlock', {
        activeTab: activeTab === 'preview' ? 'code' : 'preview',
      })
      .run();
  }
</script>

<BubbleMenu
  editor={editor as never}
  pluginKey="zerosend-node-bubble-menu"
  shouldShow={({ editor, view }) => isCustomNodeSelected(editor, view.dom)}
  options={{ placement: 'top' }}
>
  <div class="zerosend-bubble-menu">
    <span class="zerosend-bubble-label">{currentType ?? 'node'}</span>

    {#if supportsAlignment}
      <button class="zerosend-toolbar-button" type="button" onclick={() => applyAlignment('left')}>
        Left
      </button>
      <button class="zerosend-toolbar-button" type="button" onclick={() => applyAlignment('center')}>
        Center
      </button>
      <button class="zerosend-toolbar-button" type="button" onclick={() => applyAlignment('right')}>
        Right
      </button>
    {/if}

    {#if currentType === 'htmlCodeBlock'}
      <button class="zerosend-toolbar-button" type="button" onclick={toggleHtmlPreview}>
        Toggle Preview
      </button>
    {/if}

    {#if currentType}
      <button
        class="zerosend-toolbar-button danger"
        type="button"
        onclick={() => deleteNode(editor, currentType)}
      >
        Delete
      </button>
    {/if}
  </div>
</BubbleMenu>
