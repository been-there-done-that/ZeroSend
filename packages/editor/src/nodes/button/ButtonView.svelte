<script lang="ts">
  import type { NodeViewProps } from '@tiptap/core';
  import { NodeViewWrapper } from 'svelte-tiptap';
  import ButtonLabelInput from './ButtonLabelInput.svelte';
  import { getVariableOptions } from '../../utils/node-options';
  import type {
    AllowedButtonBorderRadius,
    AllowedButtonVariant,
    ButtonAttributes,
  } from './button';
  import tippy, { type Instance } from 'tippy.js';

  const BUTTON_SIZES = {
    small: { x: 24, y: 6 },
    medium: { x: 32, y: 10 },
    large: { x: 40, y: 14 },
  } as const;

  let {
    node,
    editor,
    updateAttributes,
    selected,
    getPos,
  }: NodeViewProps = $props();

  const attrs = $derived(node.attrs as ButtonAttributes);
  const variableOptions = $derived.by(() => {
    try {
      return getVariableOptions(editor);
    } catch {
      return null;
    }
  });

  const resolvedText = $derived.by(() => {
    if (!attrs.isTextVariable) {
      return attrs.text || 'Button';
    }

    return (
      variableOptions?.renderVariable({
        variable: { name: attrs.text, valid: true },
        fallback: attrs.text,
        from: 'button-variable',
        editor,
      }) ??
      attrs.text ??
      'Button'
    );
  });

  const resolvedSize = $derived.by(() => {
    for (const [key, value] of Object.entries(BUTTON_SIZES)) {
      if (attrs.paddingRight === value.x && attrs.paddingTop === value.y) {
        return key as keyof typeof BUTTON_SIZES;
      }
    }

    return 'medium' as const;
  });

  const borderRadiusClass = $derived(
    {
      sharp: 'rounded-none',
      smooth: 'rounded-md',
      round: 'rounded-full',
    }[attrs.borderRadius as AllowedButtonBorderRadius] ?? 'rounded-md'
  );

  let buttonRef: HTMLDivElement | undefined = $state();
  let popoverEl: HTMLDivElement | undefined = $state();
  let tippyInstance: Instance | null = null;

  function selectNode(event: MouseEvent) {
    event.preventDefault();
    if (!editor.isEditable) {
      return;
    }

    editor.commands.setNodeSelection(getPos());
  }

  function updateSize(size: string) {
    const next = BUTTON_SIZES[size as keyof typeof BUTTON_SIZES] ?? BUTTON_SIZES.medium;
    updateAttributes({
      paddingTop: next.y,
      paddingRight: next.x,
      paddingBottom: next.y,
      paddingLeft: next.x,
    });
  }

  $effect(() => {
    if (selected && editor.isEditable && buttonRef && popoverEl) {
      if (!tippyInstance) {
        tippyInstance = tippy(buttonRef, {
          content: popoverEl,
          interactive: true,
          trigger: 'manual',
          placement: 'bottom',
          maxWidth: 320,
          appendTo: () => document.body,
          offset: [0, 8],
          onHide: () => {
            // Deselect when popover closes via outside click
          },
        });
      }
      tippyInstance.show();
    } else if (tippyInstance) {
      tippyInstance.hide();
    }

    return () => {
      tippyInstance?.destroy();
      tippyInstance = null;
    };
  });
</script>

<NodeViewWrapper
  class={`zerosend-node-view zerosend-button-node ${selected ? 'is-selected' : ''}`}
  data-type="button"
  data-drag-handle={editor.isEditable}
  draggable={editor.isEditable}
  style={`text-align: ${attrs.alignment};`}
>
  <div class="zerosend-button-preview" contenteditable="false" bind:this={buttonRef}>
    <button
      class={`zerosend-button ${borderRadiusClass}`}
      type="button"
      onclick={selectNode}
      style={`background:${attrs.variant === 'filled' ? (attrs.buttonColor || 'var(--mly-button-background-color, #111827)') : 'transparent'};color:${attrs.textColor || 'var(--mly-button-text-color, #ffffff)'};border-color:${attrs.buttonColor || 'var(--mly-button-background-color, #111827)'};padding:${attrs.paddingTop || 10}px ${attrs.paddingRight || 32}px ${attrs.paddingBottom || 10}px ${attrs.paddingLeft || 32}px;`}
    >
      {resolvedText}
    </button>
  </div>
</NodeViewWrapper>

<div class="zerosend-button-popover" bind:this={popoverEl} contenteditable="false">
  <ButtonLabelInput
    value={attrs.text}
    isVariable={attrs.isTextVariable}
    oninput={(value) => updateAttributes({ text: value })}
    ontogglevariable={(value) => updateAttributes({ isTextVariable: value })}
  />

  <div class="zerosend-bp-row">
    <input
      class="zerosend-bp-input zerosend-bp-url"
      type="url"
      value={attrs.url}
      placeholder="https://example.com"
      oninput={(event) =>
        updateAttributes({ url: (event.currentTarget as HTMLInputElement).value })}
    />
  </div>

  <div class="zerosend-bp-row">
    <div class="zerosend-bp-colors">
      <label class="zerosend-bp-color-field">
        <input
          type="color"
          value={attrs.buttonColor || '#111827'}
          oninput={(event) =>
            updateAttributes({
              buttonColor: (event.currentTarget as HTMLInputElement).value,
            })}
        />
      </label>
      <label class="zerosend-bp-color-field">
        <input
          type="color"
          value={attrs.textColor || '#ffffff'}
          oninput={(event) =>
            updateAttributes({
              textColor: (event.currentTarget as HTMLInputElement).value,
            })}
        />
      </label>
    </div>

    <select
      class="zerosend-bp-select"
      value={attrs.variant}
      onchange={(event) =>
        updateAttributes({
          variant: (event.currentTarget as HTMLSelectElement)
            .value as AllowedButtonVariant,
        })}
    >
      <option value="filled">Filled</option>
      <option value="outline">Outline</option>
    </select>

    <select
      class="zerosend-bp-select"
      value={attrs.borderRadius}
      onchange={(event) =>
        updateAttributes({
          borderRadius: (event.currentTarget as HTMLSelectElement)
            .value as AllowedButtonBorderRadius,
        })}
    >
      <option value="sharp">Sharp</option>
      <option value="smooth">Smooth</option>
      <option value="round">Round</option>
    </select>
  </div>

  <div class="zerosend-bp-row">
    <select
      class="zerosend-bp-select"
      value={resolvedSize}
      onchange={(event) => updateSize((event.currentTarget as HTMLSelectElement).value)}
    >
      <option value="small">Small</option>
      <option value="medium">Medium</option>
      <option value="large">Large</option>
    </select>

    <select
      class="zerosend-bp-select"
      value={attrs.alignment}
      onchange={(event) =>
        updateAttributes({ alignment: (event.currentTarget as HTMLSelectElement).value })}
    >
      <option value="left">Left</option>
      <option value="center">Center</option>
      <option value="right">Right</option>
    </select>
  </div>
</div>
