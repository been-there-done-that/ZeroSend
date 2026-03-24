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
    onEditorReady?: (editor: TiptapEditor) => void;
    extensions?: AnyExtension[];
    editable?: boolean;
    autofocus?: FocusPosition;
    showToolbar?: boolean;
    class?: string;
    placeholderUrl?: string;
    variables?: Variables;
  }

  let {
    contentJson,
    contentHtml,
    onUpdate,
    onCreate,
    onEditorReady,
    extensions = [],
    editable = true,
    autofocus = 'end',
    showToolbar = true,
    class: className = '',
    placeholderUrl = '',
    variables = [],
  }: Props = $props();

  let editorElement: HTMLDivElement;
  let editor: TiptapEditor | null = $state(null);
  let txVersion = $state(0);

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
          class: `zerosend-prose ${className}`,
          spellcheck: 'false',
        },
      },
      onCreate: ({ editor: e }) => {
        onCreate?.(e);
        onEditorReady?.(e);
      },
      onUpdate: ({ editor: e }) => {
        onUpdate?.(e);
      },
      onTransaction: () => {
        // Increment counter to trigger Svelte 5 reactivity for derived active states
        txVersion += 1;
      },
    });
  });

  onDestroy(() => {
    editor?.destroy();
  });
</script>

<div class="zerosend-editor">
  {#if editor}
    {#if showToolbar}
      <EditorMenuBar {editor} {txVersion} />
    {/if}
    <TextBubbleMenu {editor} {txVersion} />
    <ImageBubbleMenu {editor} />
    <RepeatBubbleMenu {editor} />
    <SectionBubbleMenu {editor} />
    <SpacerBubbleMenu {editor} />
    <ColumnsBubbleMenu {editor} />
    <NodeBubbleMenu {editor} />
  {/if}
  <div
    class="zerosend-editor-container"
    bind:this={editorElement}
  ></div>
</div>
