import { getVariableOptions } from '../../utils/node-options';
import { processVariables } from '../../utils/variable';
import type { SuggestionOptions } from '@tiptap/suggestion';
import tippy, { type GetReferenceClientRect, type Instance } from 'tippy.js';
import { DEFAULT_VARIABLE_TRIGGER_CHAR, type Variable } from './variable';

function renderVariableMenu(options: {
  element: HTMLDivElement;
  items: Variable[];
  selectedIndex: number;
  onSelect: (item: Variable) => void;
  onHover: (index: number) => void;
}) {
  const { element, items, selectedIndex, onSelect, onHover } = options;
  element.replaceChildren();

  const heading = document.createElement('div');
  heading.className = 'zerosend-variable-heading';
  heading.textContent = 'Variables';
  element.append(heading);

  const list = document.createElement('div');
  list.className = 'zerosend-variable-list';

  if (!items.length) {
    const empty = document.createElement('div');
    empty.className = 'zerosend-variable-empty';
    empty.textContent = 'No result';
    list.append(empty);
  }

  items.forEach((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'zerosend-variable-item';
    if (index === selectedIndex) {
      button.classList.add('active');
    }
    button.textContent = item.label || item.name;
    button.onmouseenter = () => onHover(index);
    button.onclick = () => onSelect(item);
    list.append(button);
  });

  const footer = document.createElement('div');
  footer.className = 'zerosend-variable-footer';
  footer.textContent = 'Up/Down to navigate, Enter to insert';

  element.append(list, footer);
}

export function getVariableSuggestions(
  char: string = DEFAULT_VARIABLE_TRIGGER_CHAR
): Omit<SuggestionOptions, 'editor'> {
  return {
    char,
    items: ({ query, editor }) => {
      const variables = getVariableOptions(editor)?.variables;

      return processVariables(variables, {
        query,
        editor,
        from: 'content-variable',
      });
    },

    render: () => {
      const element = document.createElement('div');
      element.className = 'zerosend-variable-menu';
      let popup: Instance[] | null = null;
      let selectedIndex = 0;
      let currentProps: any;
      let currentItems: Variable[] = [];

      const renderCurrent = (items: Variable[]) => {
        renderVariableMenu({
          element,
          items,
          selectedIndex,
          onSelect: selectItem,
          onHover: (index) => {
            selectedIndex = index;
            renderCurrent(items);
          },
        });
      };

      const selectItem = (item: Variable) => {
        currentProps?.command({
          id: item.name,
          required: item.required ?? true,
          hideDefaultValue: item.hideDefaultValue ?? false,
          label: item.label,
        });
      };

      return {
        onStart: (props) => {
          currentProps = props;
          currentItems = props.items;
          selectedIndex = 0;
          renderCurrent(currentItems);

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
            placement: 'bottom-start',
            maxWidth: 'none',
          });
        },

        onUpdate(props) {
          currentProps = props;
          currentItems = props.items;
          selectedIndex = 0;
          renderCurrent(currentItems);

          if (!props.clientRect) {
            return;
          }

          popup?.[0]?.setProps({
            getReferenceClientRect: props.clientRect as GetReferenceClientRect,
          });
        },

        onKeyDown(props) {
          currentProps = props;
          if (props.event.key === 'Escape') {
            popup?.[0].hide();
            return true;
          }

          if (!currentItems.length) {
            return false;
          }

          if (props.event.key === 'ArrowUp') {
            props.event.preventDefault();
            selectedIndex =
              (selectedIndex + currentItems.length - 1) % currentItems.length;
            renderCurrent(currentItems);
            return true;
          }

          if (props.event.key === 'ArrowDown') {
            props.event.preventDefault();
            selectedIndex = (selectedIndex + 1) % currentItems.length;
            renderCurrent(currentItems);
            return true;
          }

          if (props.event.key === 'Enter') {
            props.event.preventDefault();
            const item = currentItems[selectedIndex];
            if (!item) {
              return false;
            }
            selectItem(item);
            return true;
          }

          return false;
        },

        onExit() {
          if (!popup || !popup?.[0]) {
            return;
          }

          popup?.[0].destroy();
        },
      };
    },
  };
}
