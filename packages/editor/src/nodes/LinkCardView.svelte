<script lang="ts">
  import type { NodeViewProps } from '@tiptap/core';
  import { NodeViewWrapper } from 'svelte-tiptap';

  let {
    node,
    editor,
    updateAttributes,
    selected,
    getPos,
  }: NodeViewProps = $props();

  const attrs = $derived(node.attrs as Record<string, string>);

  function selectNode(event: MouseEvent) {
    event.preventDefault();
    if (!editor.isEditable) {
      return;
    }

    editor.commands.setNodeSelection(getPos());
  }
</script>

<NodeViewWrapper
  class={`zerosend-node-view zerosend-link-card-node ${selected ? 'is-selected' : ''}`}
  data-type="linkCard"
  data-drag-handle={editor.isEditable}
  draggable={editor.isEditable}
>
  <div
    class="zerosend-link-card"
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
    {#if attrs.image}
      <img class="zerosend-link-card-image" src={attrs.image} alt="Link card" />
    {/if}
    <div class="zerosend-link-card-body">
      <div class="zerosend-link-card-title-row">
        <strong>{attrs.title || 'Untitled card'}</strong>
        {#if attrs.badgeText}
          <span class="zerosend-link-card-badge">{attrs.badgeText}</span>
        {:else if attrs.subTitle}
          <span class="zerosend-link-card-subtitle">{attrs.subTitle}</span>
        {/if}
      </div>
      {#if attrs.description}
        <p>{attrs.description}</p>
      {/if}
      {#if attrs.linkTitle}
        <span class="zerosend-link-card-link">{attrs.linkTitle}</span>
      {/if}
    </div>
  </div>

  {#if selected && editor.isEditable}
    <div class="zerosend-inspector" contenteditable="false">
      <label class="zerosend-field">
        <span class="zerosend-field-label">Image</span>
        <input
          class="zerosend-input"
          type="url"
          value={attrs.image || ''}
          oninput={(event) =>
            updateAttributes({ image: (event.currentTarget as HTMLInputElement).value })}
        />
      </label>

      <label class="zerosend-field">
        <span class="zerosend-field-label">Title</span>
        <input
          class="zerosend-input"
          type="text"
          value={attrs.title || ''}
          oninput={(event) =>
            updateAttributes({ title: (event.currentTarget as HTMLInputElement).value })}
        />
      </label>

      <label class="zerosend-field">
        <span class="zerosend-field-label">Description</span>
        <textarea
          class="zerosend-textarea"
          rows="3"
          oninput={(event) =>
            updateAttributes({
              description: (event.currentTarget as HTMLTextAreaElement).value,
            })}
        >{attrs.description || ''}</textarea>
      </label>

      <div class="zerosend-grid">
        <label class="zerosend-field">
          <span class="zerosend-field-label">Link Title</span>
          <input
            class="zerosend-input"
            type="text"
            value={attrs.linkTitle || ''}
            oninput={(event) =>
              updateAttributes({
                linkTitle: (event.currentTarget as HTMLInputElement).value,
              })}
          />
        </label>

        <label class="zerosend-field">
          <span class="zerosend-field-label">Link</span>
          <input
            class="zerosend-input"
            type="url"
            value={attrs.link || ''}
            oninput={(event) =>
              updateAttributes({ link: (event.currentTarget as HTMLInputElement).value })}
          />
        </label>
      </div>

      <div class="zerosend-grid">
        <label class="zerosend-field">
          <span class="zerosend-field-label">Badge</span>
          <input
            class="zerosend-input"
            type="text"
            value={attrs.badgeText || ''}
            oninput={(event) =>
              updateAttributes({
                badgeText: (event.currentTarget as HTMLInputElement).value,
              })}
          />
        </label>

        <label class="zerosend-field">
          <span class="zerosend-field-label">Subtitle</span>
          <input
            class="zerosend-input"
            type="text"
            value={attrs.subTitle || ''}
            oninput={(event) =>
              updateAttributes({
                subTitle: (event.currentTarget as HTMLInputElement).value,
              })}
          />
        </label>
      </div>
    </div>
  {/if}
</NodeViewWrapper>
