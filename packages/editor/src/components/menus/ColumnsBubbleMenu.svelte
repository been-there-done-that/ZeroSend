<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import { BubbleMenu } from 'svelte-tiptap';
  import { isTextSelected } from '../../utils/is-text-selected';
  import type { AllowedColumnVerticalAlign } from '../../nodes/columns/column';
  import {
    addColumn,
    getClosestNodeByName,
    getColumnWidths,
    removeColumn,
    updateColumnWidth,
  } from '../../utils/columns';

  interface Props {
    editor: Editor;
  }

  let { editor }: Props = $props();

  const columnsAttrs = $derived(editor.getAttributes('columns') as Record<string, any>);
  const activeColumn = $derived.by(() => getClosestNodeByName(editor, 'column')?.node ?? null);
  const currentColumnId = $derived(activeColumn?.attrs?.columnId ?? null);
  const currentColumnAttrs = $derived.by(() => editor.getAttributes('column') as Record<string, any>);
  const widths = $derived.by(() => getColumnWidths(editor));
  const currentIndex = $derived.by(() =>
    widths.findIndex((item) => item.id === currentColumnId)
  );
</script>

<BubbleMenu
  editor={editor as never}
  pluginKey="zerosend-columns-bubble-menu"
  shouldShow={({ editor }) =>
    editor.isEditable &&
    !isTextSelected(editor) &&
    (editor.isActive('columns') || editor.isActive('column')) &&
    !editor.isActive('section') &&
    !editor.isActive('repeat')}
  options={{ placement: 'top' }}
>
  <div class="zerosend-bubble-menu">
    <span class="zerosend-bubble-label">columns</span>

    <button class="zerosend-toolbar-button" type="button" onclick={() => addColumn(editor)}>
      Add
    </button>
    <button class="zerosend-toolbar-button" type="button" onclick={() => removeColumn(editor)}>
      Remove
    </button>

    <select
      class="zerosend-select zerosend-menu-select"
      value={String(columnsAttrs.gap ?? 8)}
      onchange={(event) =>
        editor.commands.updateColumns({
          gap: Number((event.currentTarget as HTMLSelectElement).value),
        })}
    >
      <option value="0">No Gap</option>
      <option value="4">XS Gap</option>
      <option value="8">Small Gap</option>
      <option value="16">Medium Gap</option>
      <option value="24">Large Gap</option>
      <option value="32">XL Gap</option>
    </select>

    {#if currentIndex >= 0}
      <select
        class="zerosend-select zerosend-menu-select"
        value={String(widths[currentIndex]?.width ?? 'auto')}
        onchange={(event) =>
          updateColumnWidth(
            editor,
            currentIndex,
            (event.currentTarget as HTMLSelectElement).value
          )}
      >
        <option value="auto">Auto Width</option>
        <option value="25">25%</option>
        <option value="33.33">33%</option>
        <option value="50">50%</option>
        <option value="66.66">66%</option>
        <option value="75">75%</option>
        <option value="100">100%</option>
      </select>
    {/if}

    <select
      class="zerosend-select zerosend-menu-select"
      value={currentColumnAttrs.verticalAlign || 'top'}
      onchange={(event) =>
        editor.commands.updateColumn({
          verticalAlign: (event.currentTarget as HTMLSelectElement)
            .value as AllowedColumnVerticalAlign,
        })}
    >
      <option value="top">Top</option>
      <option value="middle">Middle</option>
      <option value="bottom">Bottom</option>
    </select>
  </div>
</BubbleMenu>
