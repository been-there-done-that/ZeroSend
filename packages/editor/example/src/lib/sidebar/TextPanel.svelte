<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import { Bold, Italic, Underline, Strikethrough, AlignLeft, AlignCenter, AlignRight, BulletList, OrderedList } from '@zerosend/editor';

  interface Props {
    editor: Editor;
    sidebarTx: number;
  }

  let { editor, sidebarTx }: Props = $props();

  let linkUrl = $state('');

  let isBold = $derived.by(() => { void sidebarTx; return editor.isActive('bold'); });
  let isItalic = $derived.by(() => { void sidebarTx; return editor.isActive('italic'); });
  let isUnderline = $derived.by(() => { void sidebarTx; return editor.isActive('underline'); });
  let isStrike = $derived.by(() => { void sidebarTx; return editor.isActive('strike'); });
  let isBullet = $derived.by(() => { void sidebarTx; return editor.isActive('bulletList'); });
  let isOrdered = $derived.by(() => { void sidebarTx; return editor.isActive('orderedList'); });
  let isLink = $derived.by(() => { void sidebarTx; return editor.isActive('link'); });

  let currentBlockType = $derived.by(() => {
    void sidebarTx;
    if (editor.isActive('heading', { level: 1 })) return 'h1';
    if (editor.isActive('heading', { level: 2 })) return 'h2';
    if (editor.isActive('heading', { level: 3 })) return 'h3';
    return 'paragraph';
  });

  let currentTextColor = $derived.by(() => {
    void sidebarTx;
    return (editor.getAttributes('textStyle')?.color as string) ?? '#292524';
  });

  let currentAlign = $derived.by(() => {
    void sidebarTx;
    const attrs = editor.getAttributes('paragraph');
    return (attrs?.textAlign as string) ?? 'left';
  });

  let currentLinkHref = $derived.by(() => {
    void sidebarTx;
    return (editor.getAttributes('link')?.href as string) ?? '';
  });

  $effect(() => { linkUrl = currentLinkHref; });

  function setBlockType(type: string) {
    switch (type) {
      case 'h1': editor.chain().focus().toggleHeading({ level: 1 }).run(); break;
      case 'h2': editor.chain().focus().toggleHeading({ level: 2 }).run(); break;
      case 'h3': editor.chain().focus().toggleHeading({ level: 3 }).run(); break;
      default: editor.chain().focus().setParagraph().run(); break;
    }
  }

  function applyColor(e: Event) {
    editor.chain().focus().setColor((e.target as HTMLInputElement).value).run();
  }

  function applyLink() {
    if (!linkUrl) {
      editor.chain().focus().unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: linkUrl }).run();
    }
  }

  function removeLink() {
    editor.chain().focus().unsetLink().run();
    linkUrl = '';
  }
</script>

<div class="sidebar-section">
  <div class="prop-row">
    <span class="prop-label">Color</span>
    <input type="color" class="color-input" value={currentTextColor} title={currentTextColor} oninput={applyColor} />
    <select class="prop-select" value={currentBlockType} onchange={(e) => setBlockType((e.target as HTMLSelectElement).value)}>
      <option value="paragraph">Paragraph</option>
      <option value="h1">H1</option>
      <option value="h2">H2</option>
      <option value="h3">H3</option>
    </select>
  </div>

  <div class="prop-row">
    <span class="prop-label">Align</span>
    <div class="btn-group">
      <button class="mini-btn" class:active={currentAlign === 'left'} title="Align Left" onclick={() => editor.chain().focus().setTextAlign('left').run()}>
        {@html AlignLeft}
      </button>
      <button class="mini-btn" class:active={currentAlign === 'center'} title="Align Center" onclick={() => editor.chain().focus().setTextAlign('center').run()}>
        {@html AlignCenter}
      </button>
      <button class="mini-btn" class:active={currentAlign === 'right'} title="Align Right" onclick={() => editor.chain().focus().setTextAlign('right').run()}>
        {@html AlignRight}
      </button>
    </div>
  </div>

  <div class="prop-row">
    <span class="prop-label">Style</span>
    <div class="btn-group">
      <button class="mini-btn" class:active={isBold} title="Bold" onclick={() => editor.chain().focus().toggleBold().run()}>
        {@html Bold}
      </button>
      <button class="mini-btn" class:active={isItalic} title="Italic" onclick={() => editor.chain().focus().toggleItalic().run()}>
        {@html Italic}
      </button>
      <button class="mini-btn" class:active={isUnderline} title="Underline" onclick={() => editor.chain().focus().toggleUnderline().run()}>
        {@html Underline}
      </button>
      <button class="mini-btn" class:active={isStrike} title="Strikethrough" onclick={() => editor.chain().focus().toggleStrike().run()}>
        {@html Strikethrough}
      </button>
      <button class="mini-btn" class:active={isBullet} title="Bullet List" onclick={() => editor.chain().focus().toggleBulletList().run()}>
        {@html BulletList}
      </button>
      <button class="mini-btn" class:active={isOrdered} title="Ordered List" onclick={() => editor.chain().focus().toggleOrderedList().run()}>
        {@html OrderedList}
      </button>
    </div>
  </div>

  <div class="prop-row">
    <span class="prop-label">Link</span>
    <div class="link-row">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#a8a29e" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
      <input class="link-input" type="url" placeholder="Enter URL..." bind:value={linkUrl} onkeydown={(e) => { if (e.key === 'Enter') applyLink(); }} onblur={applyLink} />
      {#if isLink}
        <button class="link-remove" onclick={removeLink} title="Remove link">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      {/if}
    </div>
  </div>
</div>
