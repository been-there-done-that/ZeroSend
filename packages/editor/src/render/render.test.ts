import { describe, expect, test } from 'bun:test';
import type { JSONContent } from '@tiptap/core';
import { renderJsonFragment, renderJsonToHtml } from './render';

describe('renderJsonToHtml', () => {
  test('renders a complete html document with heading and paragraph', () => {
    const document: JSONContent = {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 1 },
          content: [{ type: 'text', text: 'Launch Update' }],
        },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Shipping this week.' }],
        },
      ],
    };

    const html = renderJsonToHtml(document, { title: 'Test Email' });

    expect(html).toContain('<!doctype html>');
    expect(html).toContain('<title>Test Email</title>');
    expect(html).toContain('Launch Update');
    expect(html).toContain('Shipping this week.');
  });

  test('renders button, image, columns, and variables', () => {
    const document: JSONContent = {
      type: 'doc',
      content: [
        {
          type: 'button',
          attrs: {
            text: 'Open Dashboard',
            url: 'https://example.com',
            alignment: 'center',
            buttonColor: '#111827',
            textColor: '#ffffff',
            borderRadius: 'round',
          },
        },
        {
          type: 'image',
          attrs: {
            src: 'https://example.com/image.png',
            alt: 'Demo image',
            width: 320,
            height: 180,
          },
        },
        {
          type: 'columns',
          attrs: { gap: 16 },
          content: [
            {
              type: 'column',
              attrs: { width: '50', verticalAlign: 'top' },
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: 'Left column' }],
                },
              ],
            },
            {
              type: 'column',
              attrs: { width: '50', verticalAlign: 'bottom' },
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'variable', attrs: { id: 'firstName', label: 'First Name' } }],
                },
              ],
            },
          ],
        },
      ],
    };

    const html = renderJsonToHtml(document);

    expect(html).toContain('Open Dashboard');
    expect(html).toContain('https://example.com/image.png');
    expect(html).toContain('Left column');
    expect(html).toContain('{{First Name}}');
    expect(html).toContain('<table role="presentation" width="100%"');
  });
});

describe('renderJsonFragment', () => {
  test('renders html block preview content directly', () => {
    const fragment = renderJsonFragment({
      type: 'htmlCodeBlock',
      attrs: { activeTab: 'preview' },
      content: [{ type: 'text', text: '<div>Preview HTML</div>' }],
    });

    expect(fragment).toContain('<div>Preview HTML</div>');
  });

  test('escapes html in code mode', () => {
    const fragment = renderJsonFragment({
      type: 'htmlCodeBlock',
      attrs: { activeTab: 'code' },
      content: [{ type: 'text', text: '<div>Unsafe</div>' }],
    });

    expect(fragment).toContain('&lt;div&gt;Unsafe&lt;/div&gt;');
  });
});
