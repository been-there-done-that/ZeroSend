<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import { BubbleMenu } from 'svelte-tiptap';
  import { isTextSelected } from '../../utils/is-text-selected';
  import { deleteNode } from '../../utils/delete-node';
  import { spacing } from '../../utils/spacing';

  interface Props {
    editor: Editor;
  }

  let { editor }: Props = $props();

  const attrs = $derived(editor.getAttributes('section') as Record<string, any>);
</script>

<BubbleMenu
  editor={editor as never}
  pluginKey="zerosend-section-bubble-menu"
  shouldShow={({ editor }) =>
    editor.isEditable &&
    !isTextSelected(editor) &&
    editor.isActive('section') &&
    !editor.isActive('repeat') &&
    !editor.isActive('columns')}
  options={{ placement: 'top' }}
>
  <div class="zerosend-bubble-menu">
    <span class="zerosend-bubble-label">section</span>

    <select
      class="zerosend-select zerosend-menu-select"
      value={attrs.align || 'left'}
      onchange={(event) =>
        editor.commands.updateSection({
          align: (event.currentTarget as HTMLSelectElement).value,
        })}
    >
      <option value="left">Left</option>
      <option value="center">Center</option>
      <option value="right">Right</option>
    </select>

    <select
      class="zerosend-select zerosend-menu-select"
      value={String(attrs.borderRadius ?? 0)}
      onchange={(event) =>
        editor.commands.updateSection({
          borderRadius: Number((event.currentTarget as HTMLSelectElement).value),
        })}
    >
      <option value="0">Sharp</option>
      <option value="8">Smooth</option>
      <option value="9999">Round</option>
    </select>

    <select
      class="zerosend-select zerosend-menu-select"
      value={String(attrs.paddingTop ?? 0)}
      onchange={(event) => {
        const value = Number((event.currentTarget as HTMLSelectElement).value);
        editor.commands.updateSection({
          paddingTop: value,
          paddingRight: value,
          paddingBottom: value,
          paddingLeft: value,
        });
      }}
    >
      <option value="0">No Padding</option>
      {#each spacing as item}
        <option value={item.value}>{item.name}</option>
      {/each}
    </select>

    <select
      class="zerosend-select zerosend-menu-select"
      value={String(attrs.marginTop ?? 0)}
      onchange={(event) => {
        const value = Number((event.currentTarget as HTMLSelectElement).value);
        editor.commands.updateSection({
          marginTop: value,
          marginRight: value,
          marginBottom: value,
          marginLeft: value,
        });
      }}
    >
      <option value="0">No Margin</option>
      {#each spacing as item}
        <option value={item.value}>{item.name}</option>
      {/each}
    </select>

    <input
      class="zerosend-input zerosend-color-input zerosend-menu-color"
      type="color"
      value={attrs.backgroundColor || '#f7f7f7'}
      oninput={(event) =>
        editor.commands.updateSection({
          backgroundColor: (event.currentTarget as HTMLInputElement).value,
        })}
    />

    <input
      class="zerosend-input zerosend-color-input zerosend-menu-color"
      type="color"
      value={attrs.borderColor || '#e2e2e2'}
      oninput={(event) =>
        editor.commands.updateSection({
          borderColor: (event.currentTarget as HTMLInputElement).value,
        })}
    />

    <input
      class="zerosend-input zerosend-menu-number"
      type="number"
      min="0"
      value={attrs.borderWidth ?? 0}
      placeholder="Border"
      oninput={(event) =>
        editor.commands.updateSection({
          borderWidth: Number((event.currentTarget as HTMLInputElement).value || 0),
        })}
    />

    <input
      class="zerosend-input zerosend-menu-input"
      type="text"
      value={attrs.showIfKey || ''}
      placeholder="show if key"
      oninput={(event) =>
        editor.commands.updateSection({
          showIfKey: (event.currentTarget as HTMLInputElement).value,
        })}
    />

    <button
      class="zerosend-toolbar-button danger"
      type="button"
      onclick={() => deleteNode(editor, 'section')}
    >
      Delete
    </button>
  </div>
</BubbleMenu>
