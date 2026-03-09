<script lang="ts">
  import type { NodeViewProps } from '@tiptap/core';
  import { NodeViewWrapper } from 'svelte-tiptap';
  import type { ImageUploadOptions } from '../../extensions/image-upload/image-upload';
  import { logoSizes, type AllowedLogoAlignment, type AllowedLogoSize } from './logo';

  let {
    node,
    editor,
    updateAttributes,
    selected,
    getPos,
  }: NodeViewProps = $props();

  let status = $state<'idle' | 'loading' | 'loaded' | 'error'>('idle');

  const attrs = $derived(node.attrs as Record<string, any>);
  const uploadOptions = $derived.by(() => {
    const extension = editor.extensionManager.extensions.find(
      (item) => item.name === 'imageUpload'
    );

    return extension?.options as ImageUploadOptions | undefined;
  });

  const sizePx = $derived(logoSizes[(attrs.size as AllowedLogoSize) || 'sm']);

  $effect(() => {
    if (!attrs.src || attrs.isSrcVariable) {
      status = 'idle';
      return;
    }

    status = 'loading';
    const img = new Image();
    img.src = attrs.src;
    img.onload = () => {
      status = 'loaded';
    };
    img.onerror = () => {
      status = 'error';
    };

    return () => {
      img.src = '';
    };
  });

  async function uploadFile(file: File) {
    if (!uploadOptions?.onImageUpload) {
      return;
    }

    try {
      status = 'loading';
      const src = await uploadOptions.onImageUpload(file);
      updateAttributes({ src });
      status = 'loaded';
    } catch {
      status = 'error';
    }
  }

  function selectNode(event: MouseEvent) {
    event.preventDefault();
    if (!editor.isEditable) {
      return;
    }

    editor.commands.setNodeSelection(getPos());
  }
</script>

<NodeViewWrapper
  class={`zerosend-node-view zerosend-logo-node ${selected ? 'is-selected' : ''}`}
  data-type="logo"
  data-drag-handle={editor.isEditable}
  draggable={editor.isEditable}
>
  <div
    class="zerosend-logo-preview"
    contenteditable="false"
    role="button"
    tabindex="0"
    onclick={selectNode}
    onkeydown={(event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        selectNode(event as unknown as MouseEvent);
      }
    }}
    style={`text-align:${attrs.alignment || 'left'};`}
  >
    {#if attrs.src && status !== 'error' && !attrs.isSrcVariable}
      <img
        class="zerosend-logo-image"
        src={attrs.src}
        alt="Logo"
        style={`width:${sizePx};height:${sizePx};`}
      />
    {:else if attrs.isSrcVariable}
      <div class="zerosend-image-placeholder" style={`min-height:${sizePx};`}>
        Variable logo: {attrs.src || 'src'}
      </div>
    {:else if status === 'loading'}
      <div class="zerosend-image-placeholder" style={`min-height:${sizePx};`}>Uploading logo…</div>
    {:else if status === 'error'}
      <div class="zerosend-image-placeholder is-error" style={`min-height:${sizePx};`}>
        Logo failed to load
      </div>
    {:else}
      <div class="zerosend-image-placeholder" style={`min-height:${sizePx};`}>
        Add a logo
      </div>
    {/if}
  </div>

  {#if selected && editor.isEditable}
    <div class="zerosend-inspector" contenteditable="false">
      {#if uploadOptions?.onImageUpload}
        <label class="zerosend-field">
          <span class="zerosend-field-label">Upload</span>
          <input
            class="zerosend-input"
            type="file"
            accept="image/*"
            onchange={async (event) => {
              const input = event.currentTarget as HTMLInputElement;
              const [file] = input.files ?? [];
              if (file) {
                await uploadFile(file);
              }
            }}
          />
        </label>
      {/if}

      <label class="zerosend-field">
        <span class="zerosend-field-label">Source</span>
        <input
          class="zerosend-input"
          type="url"
          value={attrs.src || ''}
          oninput={(event) =>
            updateAttributes({ src: (event.currentTarget as HTMLInputElement).value })}
        />
      </label>

      <div class="zerosend-grid">
        <label class="zerosend-field">
          <span class="zerosend-field-label">Size</span>
          <select
            class="zerosend-select"
            value={attrs.size || 'sm'}
            onchange={(event) =>
              updateAttributes({
                size: (event.currentTarget as HTMLSelectElement).value as AllowedLogoSize,
              })}
          >
            <option value="sm">Small</option>
            <option value="md">Medium</option>
            <option value="lg">Large</option>
          </select>
        </label>

        <label class="zerosend-field">
          <span class="zerosend-field-label">Alignment</span>
          <select
            class="zerosend-select"
            value={attrs.alignment || 'left'}
            onchange={(event) =>
              updateAttributes({
                alignment: (event.currentTarget as HTMLSelectElement)
                  .value as AllowedLogoAlignment,
              })}
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </label>
      </div>
    </div>
  {/if}
</NodeViewWrapper>
