<script lang="ts">
  import type { Editor } from '@tiptap/core';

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

<div class="zerosend-toolbar" contenteditable="false">
  <div class="zerosend-toolbar-group">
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

  <div class="zerosend-toolbar-group">
    <button
      class:active={editor.isActive('paragraph')}
      class="zerosend-toolbar-button"
      type="button"
      onclick={() => editor.chain().focus().setParagraph().run()}
    >
      P
    </button>
    <button
      class:active={editor.isActive('heading', { level: 1 })}
      class="zerosend-toolbar-button"
      type="button"
      onclick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
    >
      H1
    </button>
    <button
      class:active={editor.isActive('heading', { level: 2 })}
      class="zerosend-toolbar-button"
      type="button"
      onclick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
    >
      H2
    </button>
    <button
      class:active={editor.isActive('bulletList')}
      class="zerosend-toolbar-button"
      type="button"
      onclick={() => editor.chain().focus().toggleBulletList().run()}
    >
      Bullets
    </button>
    <button
      class:active={editor.isActive('orderedList')}
      class="zerosend-toolbar-button"
      type="button"
      onclick={() => editor.chain().focus().toggleOrderedList().run()}
    >
      Numbers
    </button>
  </div>

  <div class="zerosend-toolbar-group">
    <button
      class="zerosend-toolbar-button"
      type="button"
      onclick={() => editor.chain().focus().setTextAlign('left').run()}
    >
      Left
    </button>
    <button
      class="zerosend-toolbar-button"
      type="button"
      onclick={() => editor.chain().focus().setTextAlign('center').run()}
    >
      Center
    </button>
    <button
      class="zerosend-toolbar-button"
      type="button"
      onclick={() => editor.chain().focus().setTextAlign('right').run()}
    >
      Right
    </button>
  </div>
 </div>
