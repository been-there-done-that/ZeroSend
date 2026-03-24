export { default as Editor } from './Editor.svelte';
export { setEditorContext, getEditorContext, type EditorContext } from './context.svelte';

// Re-export extensions and types
export * from './extensions/index';
export * from './blocks/types';
export * from './shared';
export * from './render';
export * from './components/icons';
