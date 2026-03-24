<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import {
    Bold,
    Italic,
    Underline,
    Strikethrough,
    Link,
    Paragraph,
    H1,
    H2,
    BulletList,
    OrderedList,
    AlignLeft,
    AlignCenter,
    AlignRight,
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
  let isParagraphActive = $derived.by(() => { void txVersion; return editor.isActive('paragraph'); });
  let isH1Active = $derived.by(() => { void txVersion; return editor.isActive('heading', { level: 1 }); });
  let isH2Active = $derived.by(() => { void txVersion; return editor.isActive('heading', { level: 2 }); });
  let isBulletActive = $derived.by(() => { void txVersion; return editor.isActive('bulletList'); });
  let isOrderedActive = $derived.by(() => { void txVersion; return editor.isActive('orderedList'); });
  let isAlignLeft = $derived.by(() => { void txVersion; return editor.isActive({ textAlign: 'left' }); });
  let isAlignCenter = $derived.by(() => { void txVersion; return editor.isActive({ textAlign: 'center' }); });
  let isAlignRight = $derived.by(() => { void txVersion; return editor.isActive({ textAlign: 'right' }); });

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

<div class="zerosend-toolbar" contenteditable="false">
  <div class="zerosend-toolbar-group">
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

  <div class="zerosend-toolbar-group">
    <button
      class:active={isParagraphActive}
      class="zerosend-toolbar-button icon-only"
      type="button"
      title="Paragraph"
      onclick={() => editor.chain().focus().setParagraph().run()}
    >
      {@html Paragraph}
    </button>
    <button
      class:active={isH1Active}
      class="zerosend-toolbar-button icon-only"
      type="button"
      title="Heading 1"
      onclick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
    >
      {@html H1}
    </button>
    <button
      class:active={isH2Active}
      class="zerosend-toolbar-button icon-only"
      type="button"
      title="Heading 2"
      onclick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
    >
      {@html H2}
    </button>
    <button
      class:active={isBulletActive}
      class="zerosend-toolbar-button icon-only"
      type="button"
      title="Bullet List"
      onclick={() => editor.chain().focus().toggleBulletList().run()}
    >
      {@html BulletList}
    </button>
    <button
      class:active={isOrderedActive}
      class="zerosend-toolbar-button icon-only"
      type="button"
      title="Ordered List"
      onclick={() => editor.chain().focus().toggleOrderedList().run()}
    >
      {@html OrderedList}
    </button>
  </div>

  <div class="zerosend-toolbar-group">
    <button
      class:active={isAlignLeft}
      class="zerosend-toolbar-button icon-only"
      type="button"
      title="Align Left"
      onclick={() => editor.chain().focus().setTextAlign('left').run()}
    >
      {@html AlignLeft}
    </button>
    <button
      class:active={isAlignCenter}
      class="zerosend-toolbar-button icon-only"
      type="button"
      title="Align Center"
      onclick={() => editor.chain().focus().setTextAlign('center').run()}
    >
      {@html AlignCenter}
    </button>
    <button
      class:active={isAlignRight}
      class="zerosend-toolbar-button icon-only"
      type="button"
      title="Align Right"
      onclick={() => editor.chain().focus().setTextAlign('right').run()}
    >
      {@html AlignRight}
    </button>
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
