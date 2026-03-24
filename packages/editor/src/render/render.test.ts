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

describe('responsive meta tags', () => {
  test('includes apple and format-detection meta tags', () => {
    const html = renderJsonToHtml({ type: 'doc', content: [] });
    expect(html).toContain('<meta name="x-apple-disable-message-reformatting" />');
    expect(html).toContain('<meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no" />');
  });

  test('includes responsive CSS with zs-row and zs-col', () => {
    const html = renderJsonToHtml({ type: 'doc', content: [] });
    expect(html).toContain('@media (max-width: 425px)');
    expect(html).toContain('.zs-row');
    expect(html).toContain('.zs-col');
  });

  test('includes responsive image rules', () => {
    const html = renderJsonToHtml({ type: 'doc', content: [] });
    expect(html).toContain('img{max-width:100% !important;height:auto !important;}');
  });

  test('includes responsive heading font sizes', () => {
    const html = renderJsonToHtml({ type: 'doc', content: [] });
    expect(html).toContain('h1{font-size:32px !important;}');
    expect(html).toContain('h2{font-size:26px !important;}');
    expect(html).toContain('h3{font-size:22px !important;}');
  });
});

describe('web font @font-face', () => {
  test('emits @font-face when theme has webFont', () => {
    const html = renderJsonToHtml(
      { type: 'doc', content: [] },
      {
        theme: {
          font: {
            fontFamily: 'CustomFont',
            fallbackFontFamily: 'sans-serif',
            webFont: {
              url: 'https://example.com/font.woff2',
              format: 'woff2',
            },
          },
        },
      }
    );
    expect(html).toContain('@font-face');
    expect(html).toContain('CustomFont');
    expect(html).toContain('https://example.com/font.woff2');
  });

  test('does not emit @font-face when no webFont', () => {
    const html = renderJsonToHtml(
      { type: 'doc', content: [] },
      {
        theme: {
          font: {
            fontFamily: 'Arial',
            fallbackFontFamily: 'sans-serif',
            webFont: undefined,
          },
        },
      }
    );
    expect(html).not.toContain('@font-face');
  });
});

describe('showIfKey data attribute', () => {
  test('adds data-show-if-key to section when showIfKey is set', () => {
    const html = renderJsonFragment({
      type: 'section',
      attrs: { showIfKey: 'is_premium' },
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'Premium content' }] },
      ],
    });
    expect(html).toContain('data-show-if-key="is_premium"');
    expect(html).toContain('<table');
  });

  test('adds data-show-if-key to repeat when showIfKey is set', () => {
    const html = renderJsonFragment({
      type: 'repeat',
      attrs: { each: 'items', showIfKey: 'has_items' },
      content: [],
    });
    expect(html).toContain('data-show-if-key="has_items"');
    expect(html).toContain('data-repeat="items"');
  });

  test('does not add data-show-if-key when not set', () => {
    const html = renderJsonFragment({
      type: 'section',
      attrs: {},
      content: [],
    });
    expect(html).not.toContain('data-show-if-key');
  });
});

describe('variable fallback syntax', () => {
  test('outputs fallback syntax when fallback is set', () => {
    const html = renderJsonFragment({
      type: 'variable',
      attrs: { id: 'name', label: 'Name', fallback: 'there' },
    });
    expect(html).toBe('{{Name,fallback=there}}');
  });

  test('outputs plain variable when no fallback', () => {
    const html = renderJsonFragment({
      type: 'variable',
      attrs: { id: 'name', label: 'Name' },
    });
    expect(html).toBe('{{Name}}');
  });
});

describe('strikethrough mark', () => {
  test('wraps text with strike mark in <s> tags', () => {
    const html = renderJsonFragment({
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'deleted',
          marks: [{ type: 'strike' }],
        },
      ],
    });
    expect(html).toContain('<s>deleted</s>');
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

describe('textAlign support', () => {
  test('renders textAlign on paragraph', () => {
    const html = renderJsonFragment({
      type: 'paragraph',
      attrs: { textAlign: 'center' },
      content: [{ type: 'text', text: 'Centered' }],
    });
    expect(html).toContain('text-align:center');
    expect(html).toContain('Centered');
  });

  test('renders textAlign on heading', () => {
    const html = renderJsonFragment({
      type: 'heading',
      attrs: { level: 2, textAlign: 'right' },
      content: [{ type: 'text', text: 'Right heading' }],
    });
    expect(html).toContain('text-align:right');
    expect(html).toContain('Right heading');
  });

  test('renders textAlign on footer', () => {
    const html = renderJsonFragment({
      type: 'footer',
      attrs: { textAlign: 'center' },
      content: [{ type: 'text', text: 'Footer text' }],
    });
    expect(html).toContain('text-align:center');
    expect(html).toContain('Footer text');
  });

  test('omits textAlign when not set', () => {
    const html = renderJsonFragment({
      type: 'paragraph',
      content: [{ type: 'text', text: 'No align' }],
    });
    expect(html).not.toContain('text-align');
  });
});

describe('code mark', () => {
  test('wraps text with code mark in <code> tags with styles', () => {
    const html = renderJsonFragment({
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'inline code',
          marks: [{ type: 'code' }],
        },
      ],
    });
    expect(html).toContain('<code');
    expect(html).toContain('inline code');
    expect(html).toContain('monospace');
  });
});

describe('textStyle color mark', () => {
  test('wraps text with color in a styled span', () => {
    const html = renderJsonFragment({
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'red text',
          marks: [{ type: 'textStyle', attrs: { color: '#ff0000' } }],
        },
      ],
    });
    expect(html).toContain('color:#ff0000');
    expect(html).toContain('red text');
  });

  test('does not add color span when no color attr', () => {
    const html = renderJsonFragment({
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'plain',
          marks: [{ type: 'textStyle', attrs: {} }],
        },
      ],
    });
    expect(html).not.toContain('<span');
  });
});

describe('logo rendering', () => {
  test('renders logo with default small size', () => {
    const html = renderJsonFragment({
      type: 'logo',
      attrs: { src: 'https://example.com/logo.png', alt: 'Logo' },
    });
    expect(html).toContain('https://example.com/logo.png');
    expect(html).toContain('max-width');
  });

  test('renders logo with custom width', () => {
    const html = renderJsonFragment({
      type: 'logo',
      attrs: { src: 'https://example.com/logo.png', width: 120 },
    });
    expect(html).toContain('120px');
  });
});

describe('spacer rendering', () => {
  test('renders spacer with specified height', () => {
    const html = renderJsonFragment({
      type: 'spacer',
      attrs: { height: 32 },
    });
    expect(html).toContain('height:32px');
    expect(html).toContain('line-height:32px');
  });

  test('renders spacer with default height', () => {
    const html = renderJsonFragment({
      type: 'spacer',
      attrs: {},
    });
    expect(html).toContain('height:8px');
  });
});

describe('footer rendering', () => {
  test('renders footer in <small> tag with styles', () => {
    const html = renderJsonFragment({
      type: 'footer',
      content: [{ type: 'text', text: 'Unsubscribe' }],
    });
    expect(html).toContain('<small');
    expect(html).toContain('Unsubscribe');
    expect(html).toContain('display:block');
  });
});

describe('nested structure: section > columns > paragraphs', () => {
  test('renders nested section with columns containing paragraphs', () => {
    const html = renderJsonFragment({
      type: 'section',
      attrs: { backgroundColor: '#f0f0f0' },
      content: [
        {
          type: 'columns',
          attrs: { gap: 12 },
          content: [
            {
              type: 'column',
              attrs: { width: '60' },
              content: [
                { type: 'paragraph', content: [{ type: 'text', text: 'Column A' }] },
              ],
            },
            {
              type: 'column',
              attrs: { width: '40' },
              content: [
                { type: 'paragraph', content: [{ type: 'text', text: 'Column B' }] },
              ],
            },
          ],
        },
      ],
    });
    expect(html).toContain('background-color:#f0f0f0');
    expect(html).toContain('Column A');
    expect(html).toContain('Column B');
    expect(html).toContain('60%');
    expect(html).toContain('40%');
  });
});

describe('preheader injection', () => {
  test('injects hidden preheader when provided', () => {
    const html = renderJsonToHtml(
      { type: 'doc', content: [] },
      { preheader: 'Special offer inside!' }
    );
    expect(html).toContain('display:none');
    expect(html).toContain('Special offer inside!');
    expect(html).toContain('&#847;');
  });

  test('does not inject preheader when not provided', () => {
    const html = renderJsonToHtml({ type: 'doc', content: [] });
    expect(html).not.toContain('display:none;max-height:0');
  });

  test('escapes HTML in preheader', () => {
    const html = renderJsonToHtml(
      { type: 'doc', content: [] },
      { preheader: '<script>alert("xss")</script>' }
    );
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>alert');
  });
});
