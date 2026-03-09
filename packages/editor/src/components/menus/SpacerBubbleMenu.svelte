<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import { BubbleMenu } from 'svelte-tiptap';
  import { spacing } from '../../utils/spacing';

  interface Props {
    editor: Editor;
  }

  let { editor }: Props = $props();

  const attrs = $derived(editor.getAttributes('spacer') as Record<string, any>);
</script>

<BubbleMenu
  editor={editor as never}
  pluginKey="zerosend-spacer-bubble-menu"
  shouldShow={({ editor }) => editor.isEditable && editor.isActive('spacer')}
  options={{ placement: 'top' }}
>
  <div class="zerosend-bubble-menu">
    <span class="zerosend-bubble-label">spacer</span>
    {#each spacing as item}
      <button
        class:active={Number(attrs.height) === item.value}
        class="zerosend-toolbar-button"
        type="button"
        onclick={() => editor.commands.setSpacerSize(item.value)}
      >
        {item.short}
      </button>
    {/each}
    <input
      class="zerosend-input zerosend-menu-input"
      type="text"
      value={attrs.showIfKey || ''}
      placeholder="show if key"
      oninput={(event) =>
        editor.commands.setSpacerShowIfKey(
          (event.currentTarget as HTMLInputElement).value
        )}
    />
  </div>
</BubbleMenu>
