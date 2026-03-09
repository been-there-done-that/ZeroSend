<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import { BubbleMenu } from 'svelte-tiptap';
  import { isTextSelected } from '../../utils/is-text-selected';

  interface Props {
    editor: Editor;
  }

  let { editor }: Props = $props();

  function setLink() {
    const previous = editor.getAttributes('link').href ?? '';
    const href = window.prompt('Link URL', previous);

    if (href === null) {
      return;
    }

    if (!href) {
      editor.chain().focus().unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
  }
</script>

<BubbleMenu
  editor={editor as never}
  pluginKey="zerosend-text-bubble-menu"
  shouldShow={({ editor }) => isTextSelected(editor)}
  options={{ placement: 'top' }}
>
  <div class="zerosend-bubble-menu">
    <button
      class:active={editor.isActive('bold')}
      class="zerosend-toolbar-button"
      type="button"
      onclick={() => editor.chain().focus().toggleBold().run()}
    >
      Bold
    </button>
    <button
      class:active={editor.isActive('italic')}
      class="zerosend-toolbar-button"
      type="button"
      onclick={() => editor.chain().focus().toggleItalic().run()}
    >
      Italic
    </button>
    <button
      class:active={editor.isActive('underline')}
      class="zerosend-toolbar-button"
      type="button"
      onclick={() => editor.chain().focus().toggleUnderline().run()}
    >
      Underline
    </button>
    <button
      class:active={editor.isActive('link')}
      class="zerosend-toolbar-button"
      type="button"
      onclick={setLink}
    >
      Link
    </button>
  </div>
</BubbleMenu>
