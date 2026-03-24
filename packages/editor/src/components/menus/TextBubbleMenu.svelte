<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import { BubbleMenu } from 'svelte-tiptap';
  import { isTextSelected } from '../../utils/is-text-selected';
  import {
    Bold,
    Italic,
    Underline,
    Strikethrough,
    Link,
    Type,
  } from '../icons';

  interface Props {
    editor: Editor;
    txVersion: number;
  }

  let { editor, txVersion }: Props = $props();

  let isBoldActive = $derived.by(() => { void txVersion; return editor.isActive('bold'); });
  let isItalicActive = $derived.by(() => { void txVersion; return editor.isActive('italic'); });
  let isUnderlineActive = $derived.by(() => { void txVersion; return editor.isActive('underline'); });
  let isStrikeActive = $derived.by(() => { void txVersion; return editor.isActive('strike'); });
  let isLinkActive = $derived.by(() => { void txVersion; return editor.isActive('link'); });

  let showLinkInput = $state(false);
  let linkUrl = $state('');
  let textColor = $state('#000000');

  function toggleLinkInput() {
    if (showLinkInput) {
      showLinkInput = false;
      linkUrl = '';
      return;
    }
    const previous = editor.getAttributes('link').href ?? '';
    linkUrl = previous;
    showLinkInput = true;
  }

  function applyLink() {
    if (!linkUrl) {
      editor.chain().focus().unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: linkUrl }).run();
    }
    showLinkInput = false;
    linkUrl = '';
  }

  function removeLink() {
    editor.chain().focus().unsetLink().run();
    showLinkInput = false;
    linkUrl = '';
  }

  function handleColorChange(event: Event) {
    const target = event.target as HTMLInputElement;
    textColor = target.value;
    editor.chain().focus().setColor(textColor).run();
  }
</script>

<BubbleMenu
  editor={editor as never}
  pluginKey="zerosend-text-bubble-menu"
  shouldShow={({ editor }) => isTextSelected(editor)}
  options={{ placement: 'top' }}
>
  <div>
    <div class="zerosend-bubble-menu">
      <button
        class:active={isBoldActive}
        class="zerosend-toolbar-button icon-only"
        type="button"
        title="Bold"
        onclick={() => editor.chain().focus().toggleBold().run()}
      >
        {@html Bold}
      </button>
      <button
        class:active={isItalicActive}
        class="zerosend-toolbar-button icon-only"
        type="button"
        title="Italic"
        onclick={() => editor.chain().focus().toggleItalic().run()}
      >
        {@html Italic}
      </button>
      <button
        class:active={isUnderlineActive}
        class="zerosend-toolbar-button icon-only"
        type="button"
        title="Underline"
        onclick={() => editor.chain().focus().toggleUnderline().run()}
      >
        {@html Underline}
      </button>
      <button
        class:active={isStrikeActive}
        class="zerosend-toolbar-button icon-only"
        type="button"
        title="Strikethrough"
        onclick={() => editor.chain().focus().toggleStrike().run()}
      >
        {@html Strikethrough}
      </button>
      <button
        class:active={isLinkActive}
        class="zerosend-toolbar-button icon-only"
        type="button"
        title="Link"
        onclick={toggleLinkInput}
      >
        {@html Link}
      </button>
      <input
        type="color"
        class="zerosend-color-swatch"
        title="Text color"
        value={textColor}
        oninput={handleColorChange}
      />
    </div>
    {#if showLinkInput}
      <div class="zerosend-link-popover">
        <input
          type="url"
          placeholder="https://example.com"
          bind:value={linkUrl}
          onkeydown={(e: KeyboardEvent) => { if (e.key === 'Enter') applyLink(); }}
        />
        <button type="button" onclick={applyLink}>Apply</button>
        <button type="button" onclick={removeLink}>Remove</button>
      </div>
    {/if}
  </div>
</BubbleMenu>
