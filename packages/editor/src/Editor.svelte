<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { Editor as TiptapEditor } from '@tiptap/core';
  import type { JSONContent, AnyExtension, FocusPosition } from '@tiptap/core';
  import { setEditorContext } from './context.svelte';
  import { MailyKit } from './extensions/maily-kit';
  import { SelectionExtension } from './extensions/selection/selection';
  import { TrailingNode } from './extensions/tailing-node/tailing-node';

  interface Props {
    contentJson?: JSONContent;
    contentHtml?: string;
    onUpdate?: (editor: TiptapEditor) => void;
    onCreate?: (editor: TiptapEditor) => void;
    extensions?: AnyExtension[];
    editable?: boolean;
    autofocus?: FocusPosition;
    class?: string;
    placeholderUrl?: string;
  }

  let {
    contentJson,
    contentHtml,
    onUpdate,
    onCreate,
    extensions = [],
    editable = true,
    autofocus = 'end',
    class: className = '',
    placeholderUrl = '',
  }: Props = $props();

  let editorElement: HTMLDivElement;
  let editor: TiptapEditor | null = $state(null);

  setEditorContext({ placeholderUrl });

  onMount(() => {
    const content = contentJson
      ? contentJson.type === 'doc'
        ? contentJson
        : { type: 'doc', content: contentJson }
      : contentHtml || {
          type: 'doc',
          content: [{ type: 'paragraph', content: [] }],
        };

    const defaultExtensions: AnyExtension[] = [
      MailyKit,
      SelectionExtension,
      TrailingNode,
    ];

    // Merge: user extensions override defaults with same name
    const mergedExtensions = [
      ...defaultExtensions.filter(
        (ext) => !extensions.some((e) => e.name === ext.name)
      ),
      ...extensions,
    ];

    editor = new TiptapEditor({
      element: editorElement,
      extensions: mergedExtensions,
      content,
      editable,
      autofocus,
      editorProps: {
        attributes: {
          class: `prose w-full focus:outline-none ${className}`,
          spellcheck: 'false',
        },
      },
      onCreate: ({ editor: e }) => {
        onCreate?.(e);
      },
      onUpdate: ({ editor: e }) => {
        onUpdate?.(e);
      },
      onTransaction: () => {
        // Force Svelte reactivity on editor state changes
        editor = editor;
      },
    });
  });

  onDestroy(() => {
    editor?.destroy();
  });
</script>

<div class="zerosend-editor">
  <div
    class="mt-4 rounded border border-gray-200 bg-white p-4"
    bind:this={editorElement}
  ></div>
</div>

<style>
  .zerosend-editor :global(.ProseMirror) {
    min-height: 200px;
    outline: none;
  }

  .zerosend-editor :global(.ProseMirror p.is-editor-empty:first-child::before) {
    color: #adb5bd;
    content: attr(data-placeholder);
    float: left;
    height: 0;
    pointer-events: none;
  }
</style>
