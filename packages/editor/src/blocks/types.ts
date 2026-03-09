import type { Editor, Range } from '@tiptap/core';
import type { Component } from 'svelte';

export interface CommandProps {
    editor: Editor;
    range: Range;
}

export type BlockItem = {
    title: string;
    description?: string;
    searchTerms: string[];
    icon?: Component;
    render?: (editor: Editor) => Component | null | true;
    preview?: string | ((editor: Editor) => Component | null);
} & (
        | {
            command: (options: CommandProps) => void;
            id?: never;
            commands?: never;
        }
        | {
            /**
             * id to be used for the slash command query
             * `headers.` will go inside the header subcommand
             */
            id: string;
            command?: never;
            commands: BlockItem[];
        }
    );

export type BlockGroupItem = {
    title: string;
    commands: BlockItem[];
};
