import type { BlockGroupItem, BlockItem, CommandProps } from '../../blocks/types';

function hasExtension(editor: CommandProps['editor'], name: string) {
  return editor.extensionManager.extensions.some((extension) => extension.name === name);
}

const text: BlockItem = {
  title: 'Text',
  description: 'Plain paragraph text',
  searchTerms: ['paragraph', 'text', 'p'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setParagraph().run();
  },
};

const heading1: BlockItem = {
  title: 'Heading 1',
  description: 'Large section heading',
  searchTerms: ['h1', 'title', 'heading'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setNode('heading', { level: 1 }).run();
  },
};

const heading2: BlockItem = {
  title: 'Heading 2',
  description: 'Medium section heading',
  searchTerms: ['h2', 'subtitle', 'heading'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setNode('heading', { level: 2 }).run();
  },
};

const heading3: BlockItem = {
  title: 'Heading 3',
  description: 'Small heading',
  searchTerms: ['h3', 'heading'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setNode('heading', { level: 3 }).run();
  },
};

const bulletList: BlockItem = {
  title: 'Bullet List',
  description: 'Unordered list',
  searchTerms: ['list', 'bullets', 'ul'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).toggleBulletList().run();
  },
};

const orderedList: BlockItem = {
  title: 'Numbered List',
  description: 'Ordered list',
  searchTerms: ['list', 'numbers', 'ol'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).toggleOrderedList().run();
  },
};

const image: BlockItem = {
  title: 'Image',
  description: 'Full width image block',
  searchTerms: ['image', 'media'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setImage({ src: '' }).run();
  },
};

const logo: BlockItem = {
  title: 'Logo',
  description: 'Brand mark block',
  searchTerms: ['logo', 'image', 'brand'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setLogoImage({ src: '' }).run();
  },
};

const inlineImage: BlockItem = {
  title: 'Inline Image',
  description: 'Inline media inside text',
  searchTerms: ['image', 'inline'],
  command: ({ editor, range }) => {
    editor
      .chain()
      .focus()
      .deleteRange(range)
      .setInlineImage({ src: 'https://maily.to/brand/logo.png' })
      .run();
  },
  render: (editor) => (hasExtension(editor, 'inlineImage') ? true : null),
};

const columns: BlockItem = {
  title: 'Columns',
  description: 'Multi-column layout',
  searchTerms: ['columns', 'layout', 'grid'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setColumns().run();
  },
};

const section: BlockItem = {
  title: 'Section',
  description: 'Contained section block',
  searchTerms: ['section', 'layout', 'container'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setSection().run();
  },
};

const repeat: BlockItem = {
  title: 'Repeat',
  description: 'Loop over a collection',
  searchTerms: ['repeat', 'loop', 'for'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setRepeat().run();
  },
};

const divider: BlockItem = {
  title: 'Divider',
  description: 'Horizontal rule',
  searchTerms: ['divider', 'line', 'rule'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setHorizontalRule().run();
  },
};

const spacer: BlockItem = {
  title: 'Spacer',
  description: 'Vertical space block',
  searchTerms: ['spacer', 'space', 'gap'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setSpacer({ height: 16 }).run();
  },
};

const button: BlockItem = {
  title: 'Button',
  description: 'Call to action button',
  searchTerms: ['button', 'cta', 'link'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setButton().run();
  },
};

const linkCard: BlockItem = {
  title: 'Link Card',
  description: 'Rich preview card',
  searchTerms: ['link', 'card', 'preview'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setLinkCard().run();
  },
  render: (editor) => (hasExtension(editor, 'linkCard') ? true : null),
};

const hardBreak: BlockItem = {
  title: 'Hard Break',
  description: 'Line break',
  searchTerms: ['break', 'newline'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setHardBreak().run();
  },
};

const blockquote: BlockItem = {
  title: 'Blockquote',
  description: 'Quoted content',
  searchTerms: ['quote', 'blockquote'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).toggleBlockquote().run();
  },
};

const footer: BlockItem = {
  title: 'Footer',
  description: 'Small footer text',
  searchTerms: ['footer', 'small'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setFooter().run();
  },
};

const clearLine: BlockItem = {
  title: 'Clear Line',
  description: 'Remove the current line',
  searchTerms: ['clear', 'erase'],
  command: ({ editor, range }) => {
    editor.chain().focus().selectParentNode().deleteSelection().run();
  },
};

const htmlCodeBlock: BlockItem = {
  title: 'HTML Block',
  description: 'Custom HTML code block',
  searchTerms: ['html', 'code', 'embed'],
  command: ({ editor, range }) => {
    editor.chain().focus().deleteRange(range).setHtmlCodeBlock({ language: 'html' }).run();
  },
  render: (editor) => (hasExtension(editor, 'htmlCodeBlock') ? true : null),
};

export const DEFAULT_SLASH_COMMANDS: BlockGroupItem[] = [
  {
    title: 'Blocks',
    commands: [
      text,
      heading1,
      heading2,
      heading3,
      bulletList,
      orderedList,
      image,
      logo,
      inlineImage,
      columns,
      section,
      repeat,
      divider,
      spacer,
      button,
      linkCard,
      hardBreak,
      blockquote,
      footer,
      clearLine,
    ],
  },
  {
    title: 'Components',
    commands: [htmlCodeBlock],
  },
];
