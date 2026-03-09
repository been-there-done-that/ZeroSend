import { setContext, getContext } from 'svelte';

export interface EditorContext {
    placeholderUrl?: string;
}

const EDITOR_CTX_KEY = Symbol('zerosend-editor-context');

export function setEditorContext(ctx: EditorContext): void {
    setContext(EDITOR_CTX_KEY, ctx);
}

export function getEditorContext(): EditorContext {
    return getContext<EditorContext>(EDITOR_CTX_KEY);
}
