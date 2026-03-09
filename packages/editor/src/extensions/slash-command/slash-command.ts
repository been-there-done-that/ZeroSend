import type { BlockGroupItem, BlockItem } from '../../blocks/types';
import { Extension } from '@tiptap/core';
import Suggestion, { type SuggestionOptions } from '@tiptap/suggestion';
import tippy, { type GetReferenceClientRect, type Instance } from 'tippy.js';
import { DEFAULT_SLASH_COMMANDS } from './default-commands';
import { filterSlashCommands } from './slash-command-search';

export type SlashCommandOptions = {
  suggestion: Omit<SuggestionOptions, 'editor'>;
};

function isSubCommand(item: BlockItem): item is BlockItem & {
  id: string;
  commands: BlockItem[];
} {
  return 'commands' in item && Array.isArray(item.commands) && !!item.id;
}

type SlashState = {
  selectedGroupIndex: number;
  selectedCommandIndex: number;
  prevQuery: string;
  prevSelectedGroupIndex: number;
  prevSelectedCommandIndex: number;
};

function createSlashCommandElement() {
  const root = document.createElement('div');
  root.className = 'zerosend-slash-menu';
  return root;
}

function renderSlashCommandMenu(options: {
  element: HTMLDivElement;
  groups: BlockGroupItem[];
  state: SlashState;
  command: (item: BlockItem) => void;
}) {
  const { element, groups, state, command } = options;
  element.replaceChildren();

  if (!groups.length) {
    const empty = document.createElement('div');
    empty.className = 'zerosend-command-empty';
    empty.textContent = 'No commands';
    element.append(empty);
    return;
  }

  const list = document.createElement('div');
  list.className = 'zerosend-command-list';

  groups.forEach((group, groupIndex) => {
    const heading = document.createElement('div');
    heading.className = 'zerosend-command-group';
    heading.textContent = group.title;
    list.append(heading);

    group.commands.forEach((item, commandIndex) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'zerosend-command-item';

      if (
        groupIndex === state.selectedGroupIndex &&
        commandIndex === state.selectedCommandIndex
      ) {
        button.classList.add('active');
      }

      const textWrap = document.createElement('span');
      textWrap.className = 'zerosend-command-copy';

      const title = document.createElement('strong');
      title.textContent = item.title;
      textWrap.append(title);

      if (item.description) {
        const description = document.createElement('small');
        description.textContent = item.description;
        textWrap.append(description);
      }

      button.append(textWrap);

      if (isSubCommand(item)) {
        const chevron = document.createElement('span');
        chevron.className = 'zerosend-command-arrow';
        chevron.textContent = '>';
        button.append(chevron);
      }

      button.onmouseenter = () => {
        state.selectedGroupIndex = groupIndex;
        state.selectedCommandIndex = commandIndex;
        renderSlashCommandMenu(options);
      };
      button.onclick = () => command(item);
      list.append(button);
    });
  });

  const footer = document.createElement('div');
  footer.className = 'zerosend-command-footer';
  footer.textContent = 'Up/Down to navigate, Enter to select';

  element.append(list, footer);
}

export function getSlashCommandSuggestions(
  groups: BlockGroupItem[] = DEFAULT_SLASH_COMMANDS
): Omit<SuggestionOptions, 'editor'> {
  return {
    char: '/',
    command: () => {},
    items: ({ query, editor }) => filterSlashCommands({ query, editor, groups }),
    allow: ({ editor }) => !editor.isActive('htmlCodeBlock'),
    render: () => {
      let popup: Instance[] | null = null;
      const element = createSlashCommandElement();
      const state: SlashState = {
        selectedGroupIndex: 0,
        selectedCommandIndex: 0,
        prevQuery: '',
        prevSelectedGroupIndex: 0,
        prevSelectedCommandIndex: 0,
      };
      let currentProps: any;
      let currentGroups: BlockGroupItem[] = [];
      let currentQuery = '';

      const selectItem = (item: BlockItem) => {
        if (!currentProps) {
          return;
        }

        item.command?.({
          editor: currentProps.editor,
          range: currentProps.range,
        });
      };

      return {
        onStart: (props) => {
          currentProps = props;
          currentGroups = props.items;
          currentQuery = props.query;
          state.selectedGroupIndex = 0;
          state.selectedCommandIndex = 0;
          renderSlashCommandMenu({
            element,
            groups: currentGroups,
            state,
            command: selectItem,
          });

          if (!props.clientRect) {
            return;
          }

          popup = tippy('body', {
            getReferenceClientRect: props.clientRect as GetReferenceClientRect,
            appendTo: () => document.body,
            content: element,
            showOnCreate: true,
            interactive: true,
            trigger: 'manual',
            placement: 'top-start',
            maxWidth: 'none',
          });
        },
        onUpdate: (props) => {
          currentProps = props;
          currentGroups = props.items;
          currentQuery = props.query;
          state.selectedGroupIndex = 0;
          state.selectedCommandIndex = 0;
          renderSlashCommandMenu({
            element,
            groups: currentGroups,
            state,
            command: selectItem,
          });

          popup?.[0]?.setProps({
            getReferenceClientRect: props.clientRect as GetReferenceClientRect,
          });
        },
        onKeyDown: (props) => {
          if (props.event.key === 'Escape') {
            popup?.[0]?.hide();
            return true;
          }

          const groups = currentGroups;
          if (!groups.length) {
            return false;
          }

          switch (props.event.key) {
            case 'ArrowUp': {
              props.event.preventDefault();
              let commandIndex = state.selectedCommandIndex - 1;
              let groupIndex = state.selectedGroupIndex;
              if (commandIndex < 0) {
                groupIndex = state.selectedGroupIndex - 1;
                if (groupIndex < 0) {
                  groupIndex = groups.length - 1;
                }
                commandIndex = groups[groupIndex].commands.length - 1;
              }
              state.selectedGroupIndex = groupIndex;
              state.selectedCommandIndex = commandIndex;
              renderSlashCommandMenu({ element, groups, state, command: selectItem });
              return true;
            }
            case 'ArrowDown': {
              props.event.preventDefault();
              let groupIndex = state.selectedGroupIndex;
              let commandIndex = state.selectedCommandIndex + 1;
              if (commandIndex >= groups[groupIndex].commands.length) {
                groupIndex = (groupIndex + 1) % groups.length;
                commandIndex = 0;
              }
              state.selectedGroupIndex = groupIndex;
              state.selectedCommandIndex = commandIndex;
              renderSlashCommandMenu({ element, groups, state, command: selectItem });
              return true;
            }
            case 'ArrowRight': {
              const item = groups[state.selectedGroupIndex]?.commands[state.selectedCommandIndex];
              if (!item || !isSubCommand(item)) {
                return false;
              }

              props.event.preventDefault();
              selectItem(item);
              state.prevQuery = currentQuery;
              state.prevSelectedGroupIndex = state.selectedGroupIndex;
              state.prevSelectedCommandIndex = state.selectedCommandIndex;
              return true;
            }
            case 'ArrowLeft': {
              const group = groups[state.selectedGroupIndex] as BlockGroupItem & { id?: string };
              if (!group?.id) {
                return false;
              }

              props.event.preventDefault();
              currentProps.editor
                .chain()
                .focus()
                .insertContentAt(currentProps.range, `/${state.prevQuery}`)
                .run();
              return true;
            }
            case 'Enter': {
              props.event.preventDefault();
              const item = groups[state.selectedGroupIndex]?.commands[state.selectedCommandIndex];
              if (!item) {
                return false;
              }
              selectItem(item);
              return true;
            }
            default:
              return false;
          }
        },
        onExit: () => {
          popup?.[0]?.destroy();
          popup = null;
        },
      };
    },
  };
}

export const SlashCommandExtension = Extension.create<SlashCommandOptions>({
  name: 'slash-command',
  addOptions() {
    return {
      suggestion: getSlashCommandSuggestions(),
    };
  },
  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        ...this.options.suggestion,
      }),
    ];
  },
});
