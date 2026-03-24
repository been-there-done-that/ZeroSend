import { renderJsonToHtml } from '@zerosend/editor';
import type { JSONContent } from '@tiptap/core';
import type { RendererThemeOptions } from '@zerosend/editor';

export const variables = [
  { name: 'firstName', label: 'First Name' },
  { name: 'company', label: 'Company' },
  { name: 'ctaUrl', label: 'CTA URL' },
  { name: 'items', label: 'Items' },
  { name: 'preheader', label: 'Preheader' },
];

export const initialContent: JSONContent = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 1 },
      content: [{ type: 'text', text: 'Discover ZeroSend' }],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Craft transactional and lifecycle emails with a block editor that feels closer to Maily. Type / for blocks or @ for variables.',
        },
      ],
    },
    {
      type: 'paragraph',
      content: [{ type: 'text', text: 'Try inserting a button or an image below.' }],
    },
    {
      type: 'button',
      attrs: {
        text: 'Try ZeroSend Now',
        url: '@ctaUrl',
        isUrlVariable: true,
        alignment: 'left',
        variant: 'filled',
        borderRadius: 'round',
        buttonColor: '#111827',
        textColor: '#ffffff',
        paddingTop: 14,
        paddingRight: 40,
        paddingBottom: 14,
        paddingLeft: 40,
      },
    },
    {
      type: 'paragraph',
    },
  ],
};

export const fontOptions = [
  {
    label: 'Inter',
    family: 'Inter',
    fallback: 'sans-serif' as const,
    url: 'https://rsms.me/inter/font-files/Inter-Regular.woff2?v=3.19',
  },
  { label: 'Georgia', family: 'Georgia', fallback: 'serif' as const, url: '' },
  { label: 'Arial', family: 'Arial', fallback: 'sans-serif' as const, url: '' },
  { label: 'Verdana', family: 'Verdana', fallback: 'sans-serif' as const, url: '' },
];

export function createEditorState() {
  let bodyBg = $state('#ffffff');
  let containerBg = $state('#ffffff');
  let buttonBg = $state('#111827');
  let buttonColor = $state('#ffffff');
  let fontFamily = $state('Inter');
  let borderRadius = $state('0');
  let containerPadding = $state('8');
  let subject = $state('ZeroSend launch update');
  let preheader = $state('@preheader');
  let lastJson: JSONContent = $state(initialContent);
  let copyState = $state<'idle' | 'copied' | 'error'>('idle');
  let previewMode = $state(false);

  const theme: RendererThemeOptions = $derived.by(() => {
    const selectedFont = fontOptions.find((f) => f.family === fontFamily) ?? fontOptions[0]!;
    return {
      body: { backgroundColor: bodyBg },
      container: {
        backgroundColor: containerBg,
        borderRadius: `${borderRadius}px`,
        paddingTop: `${containerPadding}px`,
        paddingRight: `${containerPadding}px`,
        paddingBottom: `${containerPadding}px`,
        paddingLeft: `${containerPadding}px`,
      },
      button: { backgroundColor: buttonBg, color: buttonColor },
      font: selectedFont.url
        ? {
            fontFamily: selectedFont.family,
            fallbackFontFamily: selectedFont.fallback,
            webFont: { url: selectedFont.url, format: 'woff2' as const },
          }
        : { fontFamily: selectedFont.family, fallbackFontFamily: selectedFont.fallback },
    };
  });

  const renderedHtml = $derived(renderJsonToHtml(lastJson, { title: subject, theme, preheader }));

  function handleUpdate(editor: any) {
    lastJson = editor.getJSON();
  }

  async function copyHtml() {
    try {
      await navigator.clipboard.writeText(renderedHtml);
      copyState = 'copied';
      setTimeout(() => { copyState = 'idle'; }, 1500);
    } catch {
      copyState = 'error';
      setTimeout(() => { copyState = 'idle'; }, 1500);
    }
  }

  function downloadHtml() {
    const blob = new Blob([renderedHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'zerosend-email.html';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return {
    get bodyBg() { return bodyBg; },
    set bodyBg(v: string) { bodyBg = v; },
    get containerBg() { return containerBg; },
    set containerBg(v: string) { containerBg = v; },
    get buttonBg() { return buttonBg; },
    set buttonBg(v: string) { buttonBg = v; },
    get buttonColor() { return buttonColor; },
    set buttonColor(v: string) { buttonColor = v; },
    get fontFamily() { return fontFamily; },
    set fontFamily(v: string) { fontFamily = v; },
    get borderRadius() { return borderRadius; },
    set borderRadius(v: string) { borderRadius = v; },
    get containerPadding() { return containerPadding; },
    set containerPadding(v: string) { containerPadding = v; },
    get subject() { return subject; },
    set subject(v: string) { subject = v; },
    get preheader() { return preheader; },
    set preheader(v: string) { preheader = v; },
    get lastJson() { return lastJson; },
    set lastJson(v: JSONContent) { lastJson = v; },
    get copyState() { return copyState; },
    get previewMode() { return previewMode; },
    set previewMode(v: boolean) { previewMode = v; },
    get theme() { return theme; },
    get renderedHtml() { return renderedHtml; },
    handleUpdate,
    copyHtml,
    downloadHtml,
  };
}
