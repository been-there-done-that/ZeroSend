<script lang="ts">
  import { Editor, renderJsonToHtml } from '@zerosend/editor';
  import type { JSONContent } from '@tiptap/core';

  const variables = [
    { name: 'firstName', label: 'First Name' },
    { name: 'company', label: 'Company' },
    { name: 'ctaUrl', label: 'CTA URL' },
    { name: 'items', label: 'Items' },
    { name: 'preheader', label: 'Preheader' },
  ];

  const initialContent: JSONContent = {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 1 },
        content: [{ type: 'text', text: 'Discover ZeroSend' }],
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Craft transactional and lifecycle emails with a block editor that feels closer to Maily. Type / for blocks or @ for variables.' },
        ],
      },
      {
        type: 'paragraph',
        content: [{ type: 'text', text: 'Try inserting a button or an image below.' }],
      },
      {
        type: 'button',
        attrs: {
          text: 'Try ZeroSend Now',
          url: '@ctaUrl',
          isUrlVariable: true,
          alignment: 'left',
          variant: 'filled',
          borderRadius: 'round',
          buttonColor: '#111827',
          textColor: '#ffffff',
          paddingTop: 14,
          paddingRight: 40,
          paddingBottom: 14,
          paddingLeft: 40,
        },
      },
      {
        type: 'paragraph',
        content: [{ type: 'text', text: '' }],
      },
    ],
  };

  let jsonOutput = $state('');
  let renderedHtml = $state(renderJsonToHtml(initialContent));
  let previewMode = $state<'design' | 'preview' | 'split'>('split');
  let copyState = $state<'idle' | 'copied' | 'error'>('idle');

  function handleUpdate(editor: any) {
    const nextJson = editor.getJSON();
    jsonOutput = JSON.stringify(nextJson, null, 2);
    renderedHtml = renderJsonToHtml(nextJson, {
      title: 'ZeroSend launch update',
    });
  }

  async function copyHtml() {
    try {
      await navigator.clipboard.writeText(renderedHtml);
      copyState = 'copied';
      setTimeout(() => {
        copyState = 'idle';
      }, 1500);
    } catch {
      copyState = 'error';
      setTimeout(() => {
        copyState = 'idle';
      }, 1500);
    }
  }

  function downloadHtml() {
    const blob = new Blob([renderedHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'zerosend-email.html';
    anchor.click();
    URL.revokeObjectURL(url);
  }
</script>

<svelte:head>
  <title>ZeroSend Editor</title>
</svelte:head>

<div class="shell">
  <aside class="panel left-rail">
    <div class="rail-top">
      <a class="back-link" href="/">Back</a>
      <span class="brand">ZeroSend</span>
    </div>

    <section class="rail-section">
      <h2>Variables</h2>
      <p>Define merge fields that appear when you type <code>@</code>.</p>

      <div class="variable-list">
        {#each variables as variable}
          <div class="variable-pill">{variable.label}</div>
        {/each}
      </div>
    </section>

    <section class="rail-section">
      <h2>Components</h2>
      <p>Type <code>/</code> inside the canvas to open the command palette.</p>
    </section>
  </aside>

  <main class="workspace">
    <div class="workspace-header">
      <div class="header-fields">
        <div class="field-group">
          <label for="subject">Subject</label>
          <input id="subject" value="ZeroSend launch update" />
        </div>
        <div class="field-group">
          <label for="preheader">Preheader</label>
          <input id="preheader" placeholder="Your email preheader" value="@preheader" />
        </div>
      </div>
      <div class="toolbar-strip">
        <button type="button" class:active={previewMode === 'design'} onclick={() => (previewMode = 'design')}>Design</button>
        <button type="button" class:active={previewMode === 'split'} onclick={() => (previewMode = 'split')}>Split</button>
        <button type="button" class:active={previewMode === 'preview'} onclick={() => (previewMode = 'preview')}>Preview</button>
        <button type="button" onclick={copyHtml}>
          {copyState === 'copied' ? 'Copied' : copyState === 'error' ? 'Failed' : 'Copy HTML'}
        </button>
        <button type="button" onclick={downloadHtml}>Export</button>
      </div>
    </div>

    <div class="editor-stage">
      <div class:preview-grid={previewMode === 'split'} class="preview-layout">
        {#if previewMode !== 'preview'}
          <div class="editor-canvas">
            <Editor
              contentJson={initialContent}
              variables={variables}
              onUpdate={handleUpdate}
            />
          </div>
        {/if}

        {#if previewMode !== 'design'}
          <div class="preview-canvas">
            <iframe title="Email Preview" srcdoc={renderedHtml}></iframe>
          </div>
        {/if}
      </div>
    </div>

    <details class="debug-panel">
      <summary>JSON Output</summary>
      <pre>{jsonOutput}</pre>
    </details>
  </main>

  <aside class="panel right-rail">
    <section class="rail-section">
      <h2>Theme</h2>
      <p>Select a theme to apply to your template.</p>
      <button class="rail-button" type="button">Select theme</button>
    </section>

    <section class="rail-section">
      <h2>Typography</h2>
      <div class="setting-row"><span>Font</span><strong>Inter</strong></div>
      <div class="setting-row"><span>Body</span><strong>#ffffff</strong></div>
      <div class="setting-row"><span>Radius</span><strong>8</strong></div>
      <div class="setting-row"><span>Button</span><strong>#111827</strong></div>
    </section>
  </aside>
</div>

<style>
  :global(body) {
    margin: 0;
    background: #f3f5f7;
    color: #334155;
    font-family: 'IBM Plex Sans', 'Segoe UI', sans-serif;
  }

  .shell {
    min-height: 100vh;
    display: grid;
    grid-template-columns: 260px minmax(0, 1fr) 260px;
    background: #f3f5f7;
  }

  .panel {
    background: #f7f8fa;
    border-right: 1px solid #dde3ea;
    padding: 1rem;
  }

  .right-rail {
    border-right: 0;
    border-left: 1px solid #dce3ec;
  }

  .rail-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 1.25rem;
  }

  .brand {
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #0f172a;
  }

  .back-link {
    color: #64748b;
    text-decoration: none;
    font-size: 0.82rem;
  }

  .rail-section + .rail-section {
    margin-top: 1.25rem;
  }

  .rail-section h2 {
    margin: 0 0 0.5rem;
    font-size: 0.92rem;
    color: #0f172a;
  }

  .rail-section p {
    margin: 0 0 1rem;
    color: #64748b;
    line-height: 1.45;
    font-size: 0.84rem;
  }

  .variable-list {
    display: grid;
    gap: 0.45rem;
  }

  .variable-pill {
    border: 1px solid #d8dee8;
    border-radius: 0.45rem;
    padding: 0.5rem 0.65rem;
    background: #fff;
    font-size: 0.82rem;
  }

  .workspace {
    display: grid;
    grid-template-rows: auto 1fr auto;
    min-width: 0;
  }

  .workspace-header {
    padding: 1rem 1.5rem 0.85rem;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1rem;
    background: #f8fafb;
    border-bottom: 1px solid #dce3ec;
  }

  .header-fields {
    display: grid;
    gap: 0.6rem;
    flex: 1;
  }

  .field-group {
    display: grid;
    gap: 0.2rem;
  }

  .field-group label {
    font-size: 0.76rem;
    font-weight: 600;
    color: #64748b;
  }

  .field-group input {
    border: 0;
    border-bottom: 1px solid #d6dce6;
    background: transparent;
    padding: 0.3rem 0;
    font-size: 0.96rem;
    color: #0f172a;
    outline: none;
  }

  .toolbar-strip {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
    flex-shrink: 0;
  }

  .toolbar-strip button,
  .rail-button {
    border: 1px solid #d8dee8;
    background: #fff;
    border-radius: 0.45rem;
    padding: 0.45rem 0.7rem;
    font: inherit;
    font-size: 0.82rem;
    cursor: pointer;
  }

  .toolbar-strip button.active {
    background: #0f172a;
    color: #fff;
    border-color: #0f172a;
  }

  .editor-stage {
    padding: 1rem;
    overflow: auto;
  }

  .preview-layout {
    display: block;
  }

  .preview-layout.preview-grid {
    display: grid;
    gap: 1rem;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: start;
  }

  .editor-canvas {
    width: min(100%, 760px);
    margin: 0 auto;
    border-radius: 0.6rem;
    background: #ffffff;
    border: 1px solid #dbe2ea;
    box-shadow: 0 8px 28px rgba(148, 163, 184, 0.1);
    padding: 1.25rem 1.25rem 1.5rem;
  }

  .preview-canvas {
    width: min(100%, 760px);
    min-height: 720px;
    margin: 0 auto;
    border-radius: 0.6rem;
    background: #ffffff;
    border: 1px solid #dbe2ea;
    box-shadow: 0 8px 28px rgba(148, 163, 184, 0.1);
    overflow: hidden;
  }

  .preview-canvas iframe {
    display: block;
    width: 100%;
    min-height: 720px;
    border: 0;
    background: #ffffff;
  }

  .debug-panel {
    padding: 0 1rem 1rem;
  }

  .debug-panel summary {
    cursor: pointer;
    color: #64748b;
    font-size: 0.8rem;
  }

  .debug-panel pre {
    overflow: auto;
    background: #fff;
    border: 1px solid #dbe2ea;
    border-radius: 0.6rem;
    padding: 0.8rem;
    font-size: 0.74rem;
  }

  .setting-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.5rem 0;
    border-bottom: 1px solid #e2e8f0;
    color: #64748b;
    font-size: 0.82rem;
  }

  .setting-row strong {
    color: #0f172a;
  }

  @media (max-width: 1200px) {
    .shell {
      grid-template-columns: 220px minmax(0, 1fr);
    }

    .right-rail {
      display: none;
    }
  }

  @media (max-width: 900px) {
    .shell {
      grid-template-columns: 1fr;
    }

    .left-rail {
      display: none;
    }

    .workspace-header,
    .editor-stage,
    .debug-panel {
      padding-left: 1rem;
      padding-right: 1rem;
    }

    .preview-layout.preview-grid {
      grid-template-columns: 1fr;
    }

    .editor-canvas {
      padding: 1rem;
      border-radius: 0.6rem;
    }
  }
</style>
