import type { Editor } from '@tiptap/core';
import { type VariableOptions } from '../nodes/variable/variable';

export function getNodeOptions<T extends Record<string, unknown>>(
  editor: Editor,
  name: string
): T {
  const node = editor.extensionManager.extensions.find(
    (extension) => extension.name === name
  );

  if (!node) {
    throw new Error(`Node ${name} not found`);
  }

  return node.options as T;
}

export function getVariableOptions(editor: Editor) {
  return getNodeOptions<VariableOptions>(editor, 'variable');
}
