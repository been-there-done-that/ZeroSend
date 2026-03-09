<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { Editor as TiptapEditor } from '@tiptap/core';
  import type { JSONContent, AnyExtension, FocusPosition } from '@tiptap/core';
  import './styles/editor.css';
  import { setEditorContext } from './context.svelte';
  import { MailyKit } from './extensions/maily-kit';
  import { SlashCommandExtension } from './extensions/slash-command/slash-command';
  import { SelectionExtension } from './extensions/selection/selection';
  import { TrailingNode } from './extensions/tailing-node/tailing-node';
  import { VariableExtension, type Variables } from './nodes/variable/variable';
  import { getVariableSuggestions } from './nodes/variable/variable-suggestions';
  import { InlineImageExtension } from './nodes/inline-image/inline-image';
  import { HTMLCodeBlockExtension } from './nodes/html/html';
  import EditorMenuBar from './components/toolbar/EditorMenuBar.svelte';
  import TextBubbleMenu from './components/menus/TextBubbleMenu.svelte';
  import NodeBubbleMenu from './components/menus/NodeBubbleMenu.svelte';
  import ImageBubbleMenu from './components/menus/ImageBubbleMenu.svelte';
  import RepeatBubbleMenu from './components/menus/RepeatBubbleMenu.svelte';
  import SectionBubbleMenu from './components/menus/SectionBubbleMenu.svelte';
  import SpacerBubbleMenu from './components/menus/SpacerBubbleMenu.svelte';
  import ColumnsBubbleMenu from './components/menus/ColumnsBubbleMenu.svelte';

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
    variables?: Variables;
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
    variables = [],
  }: Props = $props();

  let editorElement: HTMLDivElement;
  let editor: TiptapEditor | null = $state(null);

  setEditorContext({
    get placeholderUrl() {
      return placeholderUrl;
    },
  });

  onMount(() => {
    const content: string | JSONContent = contentJson
      ? contentJson.type === 'doc'
        ? contentJson
        : { type: 'doc', content: [contentJson] }
      : contentHtml || {
          type: 'doc',
          content: [{ type: 'paragraph', content: [] }],
        };

    const defaultExtensions: AnyExtension[] = [
      MailyKit,
      InlineImageExtension,
      HTMLCodeBlockExtension,
      VariableExtension.configure({
        variables,
        suggestion: getVariableSuggestions(),
      }),
      SlashCommandExtension,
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
  {#if editor}
    <EditorMenuBar {editor} />
    <TextBubbleMenu {editor} />
    <ImageBubbleMenu {editor} />
    <RepeatBubbleMenu {editor} />
    <SectionBubbleMenu {editor} />
    <SpacerBubbleMenu {editor} />
    <ColumnsBubbleMenu {editor} />
    <NodeBubbleMenu {editor} />
  {/if}
  <div
    class="mt-4 rounded border border-gray-200 bg-white p-4"
    bind:this={editorElement}
  ></div>
</div>
