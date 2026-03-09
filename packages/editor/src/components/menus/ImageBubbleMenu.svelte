<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import { BubbleMenu } from 'svelte-tiptap';
  import { isTextSelected } from '../../utils/is-text-selected';

  interface Props {
    editor: Editor;
  }

  let { editor }: Props = $props();

  const isLogo = $derived(editor.isActive('logo'));
  const attrs = $derived.by(() =>
    editor.getAttributes(isLogo ? 'logo' : 'image') as Record<string, any>
  );

  function updateAttrs(next: Record<string, unknown>) {
    if (isLogo) {
      editor.chain().focus().setLogoAttributes(next).run();
      return;
    }

    editor.chain().focus().updateAttributes('image', next).run();
  }
</script>

<BubbleMenu
  editor={editor as never}
  pluginKey="zerosend-image-bubble-menu"
  shouldShow={({ editor }) =>
    editor.isEditable &&
    !isTextSelected(editor) &&
    (editor.isActive('image') || editor.isActive('logo'))}
  options={{ placement: 'top' }}
>
  <div class="zerosend-bubble-menu">
    <span class="zerosend-bubble-label">{isLogo ? 'logo' : 'image'}</span>

    {#if isLogo}
      <select
        class="zerosend-select zerosend-menu-select"
        value={attrs.size || 'sm'}
        onchange={(event) =>
          updateAttrs({ size: (event.currentTarget as HTMLSelectElement).value })}
      >
        <option value="sm">Small</option>
        <option value="md">Medium</option>
        <option value="lg">Large</option>
      </select>
    {/if}

    <select
      class="zerosend-select zerosend-menu-select"
      value={attrs.alignment || 'center'}
      onchange={(event) =>
        updateAttrs({ alignment: (event.currentTarget as HTMLSelectElement).value })}
    >
      <option value="left">Left</option>
      <option value="center">Center</option>
      <option value="right">Right</option>
    </select>

    <input
      class="zerosend-input zerosend-menu-input"
      type="url"
      value={attrs.src || ''}
      placeholder="Source URL"
      oninput={(event) =>
        updateAttrs({ src: (event.currentTarget as HTMLInputElement).value })}
    />

    {#if !isLogo}
      <input
        class="zerosend-input zerosend-menu-input"
        type="url"
        value={attrs.externalLink || ''}
        placeholder="External URL"
        oninput={(event) =>
          updateAttrs({
            externalLink: (event.currentTarget as HTMLInputElement).value,
          })}
      />

      <input
        class="zerosend-input zerosend-menu-number"
        type="number"
        min="1"
        value={attrs.width && attrs.width !== 'auto' ? attrs.width : ''}
        placeholder="W"
        oninput={(event) =>
          updateAttrs({ width: (event.currentTarget as HTMLInputElement).value })}
      />

      <input
        class="zerosend-input zerosend-menu-number"
        type="number"
        min="1"
        value={attrs.height && attrs.height !== 'auto' ? attrs.height : ''}
        placeholder="H"
        oninput={(event) =>
          updateAttrs({ height: (event.currentTarget as HTMLInputElement).value })}
      />

      <input
        class="zerosend-input zerosend-menu-number"
        type="number"
        min="0"
        value={attrs.borderRadius || 0}
        placeholder="Radius"
        oninput={(event) =>
          updateAttrs({
            borderRadius: Number((event.currentTarget as HTMLInputElement).value || 0),
          })}
      />

      <label class="zerosend-checkbox zerosend-menu-checkbox">
        <input
          type="checkbox"
          checked={Boolean(attrs.lockAspectRatio)}
          onchange={(event) =>
            updateAttrs({
              lockAspectRatio: (event.currentTarget as HTMLInputElement).checked,
            })}
        />
        <span>Lock Ratio</span>
      </label>
    {/if}
  </div>
</BubbleMenu>
