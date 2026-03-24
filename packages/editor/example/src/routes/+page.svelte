<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Editor } from '@zerosend/editor';
  import type { Editor as TiptapEditor, JSONContent } from '@tiptap/core';
  import { createEditorState, variables, initialContent, fontOptions } from '$lib/editor-state.svelte';
  import TextPanel from '$lib/sidebar/TextPanel.svelte';
  import ButtonPanel from '$lib/sidebar/ButtonPanel.svelte';
  import ImagePanel from '$lib/sidebar/ImagePanel.svelte';
  import SectionPanel from '$lib/sidebar/SectionPanel.svelte';
  import ColumnsPanel from '$lib/sidebar/ColumnsPanel.svelte';
  import SpacerPanel from '$lib/sidebar/SpacerPanel.svelte';
  import RepeatPanel from '$lib/sidebar/RepeatPanel.svelte';
  import ThemePanel from '$lib/sidebar/ThemePanel.svelte';

  const es = createEditorState();

  let tiptap: TiptapEditor | null = $state(null);
  let sidebarTx = $state(0);
  let unsubscribe: (() => void) | null = null;
  let mobilePreview = $state(false);

  function handleEditorReady(editor: TiptapEditor) {
    tiptap = editor;
    const handler = () => { sidebarTx += 1; };
    editor.on('transaction', handler);
    unsubscribe = () => editor.off('transaction', handler);
  }

  onDestroy(() => { unsubscribe?.(); });

  let activePanel = $derived.by(() => {
    void sidebarTx;
    if (!tiptap) return 'text';
    if (tiptap.isActive('button')) return 'button';
    if (tiptap.isActive('image')) return 'image';
    if (tiptap.isActive('logo')) return 'logo';
    if (tiptap.isActive('section')) return 'section';
    if (tiptap.isActive('columns')) return 'columns';
    if (tiptap.isActive('spacer')) return 'spacer';
    if (tiptap.isActive('repeat')) return 'repeat';
    return 'text';
  });

  function saveTemplate() {
    if (!tiptap) return;
    const json = tiptap.getJSON();
    const data = JSON.stringify(json, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zerosend-template.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  function loadTemplate() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file || !tiptap) return;
      const text = await file.text();
      const json = JSON.parse(text) as JSONContent;
      tiptap.commands.setContent(json);
      es.lastJson = json;
    };
    input.click();
  }
</script>

<svelte:head>
  <title>ZeroSend Editor</title>
</svelte:head>

<div class="shell">
  <header class="topbar">
    <span class="brand">ZeroSend</span>
    <div class="preview-field">
      <span class="preview-label">Preview Text</span>
      <input class="preview-input" placeholder="This is the text that shows up in email notifications" bind:value={es.preheader} />
    </div>
    <div class="topbar-actions">
      {#if tiptap}
        <button class="action-btn icon-only" title="Undo" onclick={() => tiptap?.chain().focus().undo().run()}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
        </button>
        <button class="action-btn icon-only" title="Redo" onclick={() => tiptap?.chain().focus().redo().run()}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.13-9.36L23 10"/></svg>
        </button>
        <span class="topbar-sep"></span>
      {/if}
      <button class="action-btn" onclick={loadTemplate}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        Load
      </button>
      <button class="action-btn" onclick={saveTemplate}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
        Save
      </button>
      <span class="topbar-sep"></span>
      <button class="action-btn" onclick={es.copyHtml}>
        {#if es.copyState === 'copied'}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          Copied
        {:else}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Export HTML
        {/if}
      </button>
      <button class="action-btn" class:active={es.previewMode} onclick={() => (es.previewMode = !es.previewMode)}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        Preview
      </button>
      <button class="action-btn action-primary" onclick={es.downloadHtml}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22 6 12 13 2 6"/></svg>
        Test Email
      </button>
    </div>
  </header>

  <div class="workspace">
    <main class="canvas-area">
      <div class="email-frame">
        <Editor
          contentJson={initialContent}
          variables={variables}
          onUpdate={es.handleUpdate}
          showToolbar={false}
          onEditorReady={handleEditorReady}
        />
      </div>
    </main>

    <aside class="sidebar">
      {#if tiptap}
        {#if activePanel === 'button'}
          <ButtonPanel editor={tiptap} {sidebarTx} />
        {:else if activePanel === 'image'}
          <ImagePanel editor={tiptap} {sidebarTx} nodeType="image" />
        {:else if activePanel === 'logo'}
          <ImagePanel editor={tiptap} {sidebarTx} nodeType="logo" />
        {:else if activePanel === 'section'}
          <SectionPanel editor={tiptap} {sidebarTx} />
        {:else if activePanel === 'columns'}
          <ColumnsPanel editor={tiptap} {sidebarTx} />
        {:else if activePanel === 'spacer'}
          <SpacerPanel editor={tiptap} {sidebarTx} />
        {:else if activePanel === 'repeat'}
          <RepeatPanel editor={tiptap} {sidebarTx} />
        {:else}
          <TextPanel editor={tiptap} {sidebarTx} />
        {/if}

        <div class="sidebar-divider"></div>
        <ThemePanel {es} {fontOptions} />
      {:else}
        <div class="sidebar-empty">
          <span>Loading editor...</span>
        </div>
      {/if}
    </aside>
  </div>
</div>

{#if es.previewMode}
  <div class="preview-overlay">
    <div class="preview-topbar">
      <div class="preview-topbar-center">
        <button class="action-btn" class:active={!mobilePreview} onclick={() => (mobilePreview = false)}>Desktop</button>
        <button class="action-btn" class:active={mobilePreview} onclick={() => (mobilePreview = true)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
          Mobile
        </button>
      </div>
      <button class="action-btn" onclick={() => (es.previewMode = false)}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        Close
      </button>
    </div>
    <div class="preview-body">
      <iframe title="Email Preview" class="preview-iframe" class:mobile={mobilePreview} srcdoc={es.renderedHtml}></iframe>
    </div>
  </div>
{/if}

<style>
  :global(body) {
    margin: 0;
    background: #fafaf9;
    color: #292524;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  }

  .shell {
    display: flex;
    flex-direction: column;
    height: 100vh;
    overflow: hidden;
  }

  /* Top bar */
  .topbar {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0 1rem;
    height: 46px;
    background: #fff;
    border-bottom: 1px solid #e7e5e4;
    flex-shrink: 0;
  }

  .brand {
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: #292524;
    flex-shrink: 0;
  }

  .preview-field {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex: 1;
    min-width: 0;
  }

  .preview-label {
    font-size: 0.72rem;
    font-weight: 600;
    color: #a8a29e;
    white-space: nowrap;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .preview-input {
    flex: 1;
    border: none;
    background: none;
    padding: 0.2rem 0;
    font-size: 0.82rem;
    color: #78716c;
    outline: none;
    min-width: 0;
  }

  .topbar-actions {
    display: flex;
    gap: 0.35rem;
    flex-shrink: 0;
    align-items: center;
  }

  .topbar-sep {
    width: 1px;
    height: 18px;
    background: #e7e5e4;
    flex-shrink: 0;
  }

  .action-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    border: 1px solid #e7e5e4;
    background: #fff;
    color: #57534e;
    padding: 0.3rem 0.7rem;
    border-radius: 6px;
    font-size: 0.75rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 120ms;
    white-space: nowrap;
  }

  .action-btn.icon-only {
    padding: 0.3rem;
  }

  .action-btn:hover {
    border-color: #d6d3d1;
    color: #292524;
  }

  .action-btn.active {
    background: #292524;
    color: #fafaf9;
    border-color: #292524;
  }

  .action-primary {
    background: #292524;
    color: #fafaf9;
    border-color: #292524;
  }

  .action-primary:hover {
    background: #1c1917;
    border-color: #1c1917;
    color: #fff;
  }

  /* Workspace */
  .workspace {
    display: grid;
    grid-template-columns: 1fr 240px;
    flex: 1;
    overflow: hidden;
  }

  /* Canvas */
  .canvas-area {
    overflow-y: auto;
    display: flex;
    justify-content: center;
    padding: 2rem 1.5rem;
    background: #f5f5f4;
  }

  .email-frame {
    width: 100%;
    max-width: 600px;
    background: #fff;
    border-radius: 8px;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
    padding: 2rem;
    min-height: 400px;
    transition: max-width 200ms ease;
  }

  /* Sidebar */
  .sidebar {
    overflow-y: auto;
    background: #fff;
    border-left: 1px solid #e7e5e4;
  }

  :global(.sidebar-section) {
    padding: 0.5rem 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }

  :global(.sidebar-divider) {
    height: 1px;
    background: #e7e5e4;
    margin: 0 0.75rem;
  }

  :global(.section-title) {
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #a8a29e;
    margin-bottom: 0.1rem;
  }

  .sidebar-empty {
    padding: 2rem 1rem;
    text-align: center;
    color: #a8a29e;
    font-size: 0.82rem;
  }

  /* Property rows */
  :global(.prop-row) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    min-height: 22px;
  }

  :global(.prop-label) {
    font-size: 0.68rem;
    color: #78716c;
    flex-shrink: 0;
    min-width: 48px;
  }

  :global(.prop-control) {
    display: flex;
    align-items: center;
    gap: 0.35rem;
  }

  :global(.color-input) {
    width: 1.5rem;
    height: 1.5rem;
    min-width: 1.5rem;
    border: 1px solid #e7e5e4;
    border-radius: 4px;
    padding: 0;
    cursor: pointer;
    appearance: none;
    -webkit-appearance: none;
  }

  :global(.color-input::-webkit-color-swatch-wrapper) { padding: 0; }
  :global(.color-input::-webkit-color-swatch) { border: none; border-radius: 3px; }

  :global(.prop-select) {
    border: 1px solid #e7e5e4;
    border-radius: 5px;
    padding: 0.25rem 0.4rem;
    font-size: 0.75rem;
    background: #fff;
    color: #292524;
    cursor: pointer;
    min-width: 0;
    flex: 1;
    max-width: 140px;
  }

  :global(.prop-range) {
    flex: 1;
    max-width: 140px;
    cursor: pointer;
  }

  :global(.prop-text-input) {
    border: 1px solid #e7e5e4;
    border-radius: 5px;
    padding: 0.25rem 0.4rem;
    font-size: 0.75rem;
    background: #fff;
    color: #292524;
    min-width: 0;
    flex: 1;
    max-width: 140px;
    outline: none;
  }

  :global(.prop-number) {
    border: 1px solid #e7e5e4;
    border-radius: 5px;
    padding: 0.25rem 0.35rem;
    font-size: 0.75rem;
    background: #fff;
    color: #292524;
    width: 3.2rem;
    min-width: 0;
    outline: none;
  }

  :global(.prop-value) {
    font-size: 0.75rem;
    color: #292524;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }

  :global(.prop-grid-4) {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.2rem;
  }

  /* Button groups */
  :global(.btn-group) {
    display: flex;
    gap: 0.1rem;
    background: #f5f5f4;
    border-radius: 5px;
    padding: 0.1rem;
  }

  :global(.mini-btn) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border: none;
    background: transparent;
    color: #78716c;
    cursor: pointer;
    border-radius: 3px;
    transition: all 100ms;
    font-size: 0.65rem;
  }

  :global(.mini-btn:hover) {
    background: #fff;
    color: #292524;
  }

  :global(.mini-btn.active) {
    background: #292524;
    color: #fff;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  }

  /* Link row */
  :global(.link-row) {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    flex: 1;
    border: 1px solid #e7e5e4;
    border-radius: 5px;
    padding: 0.2rem 0.35rem;
    background: #fff;
    min-width: 0;
  }

  :global(.link-input) {
    flex: 1;
    border: none;
    background: none;
    padding: 0.1rem 0;
    font-size: 0.72rem;
    color: #292524;
    outline: none;
    min-width: 0;
  }

  :global(.link-remove) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    border: none;
    background: #fef2f2;
    color: #dc2626;
    cursor: pointer;
    border-radius: 3px;
    flex-shrink: 0;
  }

  /* Preview overlay */
  .preview-overlay {
    position: fixed;
    inset: 0;
    z-index: 1000;
    background: #fafaf9;
    display: flex;
    flex-direction: column;
  }

  .preview-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 1rem;
    height: 46px;
    background: #fff;
    border-bottom: 1px solid #e7e5e4;
    flex-shrink: 0;
  }

  .preview-topbar-center {
    display: flex;
    gap: 0.35rem;
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
  }

  .preview-body {
    flex: 1;
    overflow-y: auto;
    display: flex;
    justify-content: center;
    padding: 2rem;
  }

  .preview-iframe {
    width: 100%;
    max-width: 600px;
    min-height: 600px;
    border: 0;
    border-radius: 8px;
    background: #fff;
    box-shadow: 0 1px 8px rgba(0, 0, 0, 0.06);
    transition: max-width 200ms ease;
  }

  .preview-iframe.mobile {
    max-width: 375px;
  }

  /* Editor overrides */
  :global(.zerosend-editor .zerosend-bubble-menu) {
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid #e7e5e4;
    border-radius: 8px;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
    padding: 0.3rem;
  }

  :global(.zerosend-editor .zerosend-toolbar-button) {
    border: none;
    border-radius: 4px;
    background: transparent;
    color: #78716c;
    padding: 0.3rem;
    transition: all 100ms;
  }

  :global(.zerosend-editor .zerosend-toolbar-button:hover) {
    background: #f5f5f4;
    color: #292524;
  }

  :global(.zerosend-editor .zerosend-toolbar-button.active) {
    background: #292524;
    color: #fff;
  }

  :global(.zerosend-editor .zerosend-link-popover) {
    background: #fff;
    border: 1px solid #e7e5e4;
    border-radius: 6px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  }

  :global(.zerosend-editor .zerosend-link-popover input) {
    border: 1px solid #e7e5e4;
    border-radius: 4px;
  }

  :global(.zerosend-editor .zerosend-link-popover button) {
    border: 1px solid #e7e5e4;
    border-radius: 4px;
    background: #fff;
  }

  :global(.zerosend-editor .zerosend-color-swatch) {
    border-color: #e7e5e4;
    border-radius: 4px;
  }

  :global(.zerosend-editor .zerosend-editor-container) {
    border: none !important;
    margin-top: 0 !important;
    padding: 0 !important;
    border-radius: 0 !important;
  }
</style>
