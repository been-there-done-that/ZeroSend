import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

const INTERESTING_NODES = new Set([
  'section',
  'columns',
  'button',
  'image',
  'logo',
  'spacer',
  'repeat',
]);

export const SelectionExtension = Extension.create({
  name: 'selection',

  addProseMirrorPlugins() {
    const { editor } = this;

    return [
      new Plugin({
        key: new PluginKey('selection'),
        props: {
          decorations(state) {
            if (state.selection.empty) {
              return null;
            }

            if (editor.isFocused === true) {
              return null;
            }

            // this is a hack to make sure the selection is visible
            // when the editor is not focused (e.g. when trigger a popover or something similar)
            return DecorationSet.create(state.doc, [
              Decoration.inline(state.selection.from, state.selection.to, {
                class: 'selection bg-blue-200 inline py-1',
              }),
            ]);
          },
        },
      }),
      new Plugin({
        key: new PluginKey('cursor-active-highlight'),
        props: {
          decorations(state) {
            const { $from } = state.selection;
            for (let depth = $from.depth; depth >= 1; depth--) {
              const node = $from.node(depth);
              if (INTERESTING_NODES.has(node.type.name)) {
                const from = $from.before(depth);
                const to = $from.after(depth);
                return DecorationSet.create(state.doc, [
                  Decoration.node(from, to, { class: 'is-cursor-active' }),
                ]);
              }
            }
            return null;
          },
        },
      }),
    ];
  },
});
