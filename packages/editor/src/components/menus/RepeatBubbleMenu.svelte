<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import { BubbleMenu } from 'svelte-tiptap';
  import { isTextSelected } from '../../utils/is-text-selected';

  interface Props {
    editor: Editor;
  }

  let { editor }: Props = $props();

  const attrs = $derived(editor.getAttributes('repeat') as Record<string, any>);
</script>

<BubbleMenu
  editor={editor as never}
  pluginKey="zerosend-repeat-bubble-menu"
  shouldShow={({ editor }) =>
    editor.isEditable && !isTextSelected(editor) && editor.isActive('repeat')}
  options={{ placement: 'top' }}
>
  <div class="zerosend-bubble-menu">
    <span class="zerosend-bubble-label">repeat</span>
    <input
      class="zerosend-input zerosend-menu-input"
      type="text"
      value={attrs.each || ''}
      placeholder="items"
      oninput={(event) =>
        editor.commands.updateRepeat({
          each: (event.currentTarget as HTMLInputElement).value,
        })}
    />
    <input
      class="zerosend-input zerosend-menu-input"
      type="text"
      value={attrs.showIfKey || ''}
      placeholder="show if key"
      oninput={(event) =>
        editor.commands.updateRepeat({
          showIfKey: (event.currentTarget as HTMLInputElement).value,
        })}
    />
  </div>
</BubbleMenu>
