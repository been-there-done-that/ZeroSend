<script lang="ts">
  import type { NodeViewProps } from '@tiptap/core';
  import { NodeViewWrapper } from 'svelte-tiptap';
  import type { ImageUploadOptions } from '../../extensions/image-upload/image-upload';

  type ImageState = 'idle' | 'loading' | 'loaded' | 'error';

  let {
    node,
    editor,
    updateAttributes,
    selected,
    getPos,
  }: NodeViewProps = $props();

  let status = $state<ImageState>('idle');
  let isDraggingOver = $state(false);

  const attrs = $derived(node.attrs as Record<string, any>);
  const uploadOptions = $derived.by(() => {
    const extension = editor.extensionManager.extensions.find(
      (item) => item.name === 'imageUpload'
    );

    return extension?.options as ImageUploadOptions | undefined;
  });

  const canUpload = $derived(
    Boolean(uploadOptions?.onImageUpload && editor.isEditable && !attrs.isSrcVariable)
  );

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

      if (attrs.width === 'auto' || attrs.height === 'auto') {
        updateAttributes({
          width: img.naturalWidth,
          height: img.naturalHeight,
          aspectRatio: img.naturalWidth / Math.max(img.naturalHeight, 1),
        });
      }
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

  async function handleFileChange(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const [file] = input.files ?? [];
    if (!file) {
      return;
    }

    await uploadFile(file);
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
  class={`zerosend-node-view zerosend-image-node ${selected ? 'is-selected' : ''} ${isDraggingOver ? 'is-drag-over' : ''}`}
  data-type="image"
  data-drag-handle={editor.isEditable}
  draggable={editor.isEditable}
  ondragover={(event) => {
    if (!canUpload) return;
    event.preventDefault();
    isDraggingOver = true;
  }}
  ondragleave={(event) => {
    if (!canUpload) return;
    event.preventDefault();
    isDraggingOver = false;
  }}
  ondrop={async (event) => {
    if (!canUpload) return;
    event.preventDefault();
    isDraggingOver = false;
    const [file] = event.dataTransfer?.files ?? [];
    if (file) {
      await uploadFile(file);
    }
  }}
>
  <div
    class="zerosend-image-frame"
    contenteditable="false"
    role="button"
    tabindex="0"
    onclick={selectNode}
    onkeydown={(event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        selectNode(event as unknown as MouseEvent);
      }
    }}
  >
    {#if attrs.src && status !== 'error' && !attrs.isSrcVariable}
      <img
        class="zerosend-image"
        src={attrs.src}
        alt={attrs.alt || 'Image'}
        style={`width:${attrs.width && attrs.width !== 'auto' ? `${attrs.width}px` : '100%'};height:${attrs.height && attrs.height !== 'auto' ? `${attrs.height}px` : 'auto'};border-radius:${attrs.borderRadius || 0}px;`}
      />
    {:else if attrs.isSrcVariable}
      <div class="zerosend-image-placeholder">Variable image: {attrs.src || 'src'}</div>
    {:else if status === 'loading'}
      <div class="zerosend-image-placeholder">Uploading image…</div>
    {:else if status === 'error'}
      <div class="zerosend-image-placeholder is-error">Image failed to load</div>
    {:else}
      <div class="zerosend-image-placeholder">
        {canUpload ? 'Drop an image here or use the picker below' : 'Add an image URL'}
      </div>
    {/if}
  </div>

  {#if selected && editor.isEditable}
    <div class="zerosend-inspector" contenteditable="false">
      {#if canUpload}
        <label class="zerosend-field">
          <span class="zerosend-field-label">Upload</span>
          <input class="zerosend-input" type="file" accept="image/*" onchange={handleFileChange} />
        </label>
      {/if}

      <label class="zerosend-field">
        <span class="zerosend-field-label">Source</span>
        <input
          class="zerosend-input"
          type="url"
          value={attrs.src || ''}
          placeholder="https://example.com/image.png"
          oninput={(event) =>
            updateAttributes({ src: (event.currentTarget as HTMLInputElement).value })}
        />
      </label>

      <label class="zerosend-checkbox">
        <input
          type="checkbox"
          checked={Boolean(attrs.isSrcVariable)}
          onchange={(event) =>
            updateAttributes({
              isSrcVariable: (event.currentTarget as HTMLInputElement).checked,
            })}
        />
        <span>Use variable source</span>
      </label>

      <div class="zerosend-grid">
        <label class="zerosend-field">
          <span class="zerosend-field-label">Width</span>
          <input
            class="zerosend-input"
            type="number"
            min="1"
            value={attrs.width && attrs.width !== 'auto' ? attrs.width : ''}
            oninput={(event) =>
              updateAttributes({
                width: Number((event.currentTarget as HTMLInputElement).value || 0),
              })}
          />
        </label>

        <label class="zerosend-field">
          <span class="zerosend-field-label">Height</span>
          <input
            class="zerosend-input"
            type="number"
            min="1"
            value={attrs.height && attrs.height !== 'auto' ? attrs.height : ''}
            oninput={(event) =>
              updateAttributes({
                height: Number((event.currentTarget as HTMLInputElement).value || 0),
              })}
          />
        </label>
      </div>

      <div class="zerosend-grid">
        <label class="zerosend-field">
          <span class="zerosend-field-label">Alignment</span>
          <select
            class="zerosend-select"
            value={attrs.alignment || 'center'}
            onchange={(event) =>
              updateAttributes({ alignment: (event.currentTarget as HTMLSelectElement).value })}
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </label>

        <label class="zerosend-field">
          <span class="zerosend-field-label">Radius</span>
          <input
            class="zerosend-input"
            type="number"
            min="0"
            value={attrs.borderRadius || 0}
            oninput={(event) =>
              updateAttributes({
                borderRadius: Number((event.currentTarget as HTMLInputElement).value || 0),
              })}
          />
        </label>
      </div>

      <label class="zerosend-field">
        <span class="zerosend-field-label">External Link</span>
        <input
          class="zerosend-input"
          type="url"
          value={attrs.externalLink || ''}
          placeholder="https://example.com"
          oninput={(event) =>
            updateAttributes({
              externalLink: (event.currentTarget as HTMLInputElement).value,
            })}
        />
      </label>
    </div>
  {/if}
</NodeViewWrapper>
