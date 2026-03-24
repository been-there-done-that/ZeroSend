import type { JSONContent } from '@tiptap/core';
import {
  DEFAULT_FONT,
  DEFAULT_LINK_TEXT_COLOR,
  DEFAULT_RENDERER_THEME,
  type RendererThemeOptions,
} from '../shared/theme';
import { fontStyle } from '../shared/font';

export interface RenderOptions {
  bodyClassName?: string;
  title?: string;
  theme?: RendererThemeOptions;
  preheader?: string;
}

type RenderContext = {
  theme: RendererThemeOptions;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeAttribute(value: string | number | null | undefined): string {
  return escapeHtml(String(value ?? ''));
}

function css(value: Record<string, string | number | null | undefined>): string {
  return Object.entries(value)
    .filter(([, current]) => current !== undefined && current !== null && current !== '')
    .map(([key, current]) => {
      const property = key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
      return `${property}:${current}`;
    })
    .join(';');
}

function mergeTheme(theme?: RendererThemeOptions): RendererThemeOptions {
  return {
    ...DEFAULT_RENDERER_THEME,
    ...theme,
    colors: {
      ...DEFAULT_RENDERER_THEME.colors,
      ...theme?.colors,
    },
    fontSize: {
      ...DEFAULT_RENDERER_THEME.fontSize,
      ...theme?.fontSize,
      paragraph: {
        ...DEFAULT_RENDERER_THEME.fontSize?.paragraph,
        ...theme?.fontSize?.paragraph,
      },
      footer: {
        ...DEFAULT_RENDERER_THEME.fontSize?.footer,
        ...theme?.fontSize?.footer,
      },
    },
    container: {
      ...DEFAULT_RENDERER_THEME.container,
      ...theme?.container,
    },
    body: {
      ...DEFAULT_RENDERER_THEME.body,
      ...theme?.body,
    },
    button: {
      ...DEFAULT_RENDERER_THEME.button,
      ...theme?.button,
    },
    link: {
      ...DEFAULT_RENDERER_THEME.link,
      ...theme?.link,
    },
    font:
      theme?.font === null
        ? null
        : {
            ...DEFAULT_FONT,
            ...(theme?.font ?? DEFAULT_RENDERER_THEME.font ?? {}),
          },
  };
}

function renderChildren(node: JSONContent | undefined, context: RenderContext): string {
  return (node?.content ?? []).map((child) => renderNode(child, context)).join('');
}

function renderTextNode(node: JSONContent, context: RenderContext): string {
  let output = escapeHtml(node.text ?? '');

  for (const mark of node.marks ?? []) {
    if (mark.type === 'bold') output = `<strong>${output}</strong>`;
    if (mark.type === 'italic') output = `<em>${output}</em>`;
    if (mark.type === 'underline') output = `<u>${output}</u>`;
    if (mark.type === 'strike') output = `<s>${output}</s>`;
    if (mark.type === 'code')
      output = `<code style="${css({
        background: '#f1f5f9',
        padding: '2px 6px',
        borderRadius: '4px',
        fontSize: '0.875em',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      })}">${output}</code>`;
    if (mark.type === 'textStyle' && mark.attrs?.color)
      output = `<span style="color:${escapeAttribute(mark.attrs.color)}">${output}</span>`;
    if (mark.type === 'link') {
      output = `<a href="${escapeAttribute(
        mark.attrs?.href ?? ''
      )}" style="${css({
        color: context.theme.link?.color ?? DEFAULT_LINK_TEXT_COLOR,
        textDecoration: 'underline',
      })}">${output}</a>`;
    }
  }

  return output;
}

function renderList(
  tag: 'ul' | 'ol',
  node: JSONContent,
  context: RenderContext
): string {
  return `<${tag} style="${css({
    margin: '0 0 16px',
    paddingLeft: tag === 'ul' ? '20px' : '22px',
    color: context.theme.colors?.paragraph,
  })}">${renderChildren(node, context)}</${tag}>`;
}

function renderImage(node: JSONContent, context: RenderContext, isLogo = false): string {
  const src = escapeAttribute(node.attrs?.src ?? '');
  const alt = escapeAttribute(node.attrs?.alt ?? '');
  const widthValue = node.attrs?.width && node.attrs?.width !== 'auto'
    ? `${escapeAttribute(node.attrs.width)}px`
    : isLogo
      ? undefined
      : '100%';
  const heightValue = node.attrs?.height && node.attrs?.height !== 'auto'
    ? `${escapeAttribute(node.attrs.height)}px`
    : undefined;
  const alignment = node.attrs?.alignment ?? (isLogo ? 'left' : 'center');
  const radius = !isLogo && node.attrs?.borderRadius
    ? `${escapeAttribute(node.attrs.borderRadius)}px`
    : undefined;
  const imageTag = `<img src="${src}" alt="${alt}" style="${css({
    display: 'block',
    width: widthValue,
    maxWidth: isLogo ? widthValue ?? '64px' : '100%',
    height: heightValue,
    borderRadius: radius,
    margin: alignment === 'center' ? '0 auto' : alignment === 'right' ? '0 0 0 auto' : '0',
  })}" />`;

  if (!node.attrs?.externalLink) {
    return imageTag;
  }

  return `<a href="${escapeAttribute(node.attrs.externalLink)}" style="text-decoration:none">${imageTag}</a>`;
}

function renderButton(node: JSONContent, context: RenderContext): string {
  const text = escapeHtml(String(node.attrs?.text ?? 'Button'));
  const href = escapeAttribute(node.attrs?.url ?? '#');
  const alignment = escapeAttribute(node.attrs?.alignment ?? 'left');
  const bg =
    node.attrs?.variant === 'outline'
      ? 'transparent'
      : escapeAttribute(
          node.attrs?.buttonColor ?? context.theme.button?.backgroundColor ?? '#111827'
        );
  const fg = escapeAttribute(
    node.attrs?.textColor ?? context.theme.button?.color ?? '#ffffff'
  );
  const borderColor = escapeAttribute(
    node.attrs?.buttonColor ?? context.theme.button?.backgroundColor ?? '#111827'
  );
  const radius = node.attrs?.borderRadius === 'round'
    ? '9999px'
    : node.attrs?.borderRadius === 'sharp'
      ? '0'
      : '8px';

  return `<div style="${css({ textAlign: alignment, margin: '0 0 16px' })}"><a href="${href}" style="${css({
    display: 'inline-block',
    background: bg,
    color: fg,
    borderRadius: radius,
    paddingTop: `${node.attrs?.paddingTop ?? 10}px`,
    paddingRight: `${node.attrs?.paddingRight ?? 32}px`,
    paddingBottom: `${node.attrs?.paddingBottom ?? 10}px`,
    paddingLeft: `${node.attrs?.paddingLeft ?? 32}px`,
    textDecoration: 'none',
    fontWeight: '600',
    border: `2px solid ${borderColor}`,
  })}">${text}</a></div>`;
}

function renderColumns(node: JSONContent, context: RenderContext): string {
  const children = node.content ?? [];
  const gap = Number(node.attrs?.gap ?? 8);

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="${css({
    marginBottom: '16px',
    borderCollapse: 'collapse',
  })}"><tr class="zs-row">${children
    .map((child, index) => {
      const width = child.attrs?.width && child.attrs.width !== 'auto'
        ? `${escapeAttribute(child.attrs.width)}%`
        : `${(100 / Math.max(children.length, 1)).toFixed(2)}%`;
      const isLast = index === children.length - 1;
      return `<td class="zs-col" valign="${escapeAttribute(
        child.attrs?.verticalAlign === 'middle'
          ? 'middle'
          : child.attrs?.verticalAlign === 'bottom'
            ? 'bottom'
            : 'top'
      )}" width="${width}" style="${css({
        width,
        paddingRight: isLast ? '0' : `${gap}px`,
      })}">${renderChildren(child, context)}</td>`;
    })
    .join('')}</tr></table>`;
}

function renderSection(node: JSONContent, context: RenderContext): string {
  const showIfAttr = node.attrs?.showIfKey
    ? ` data-show-if-key="${escapeAttribute(node.attrs.showIfKey)}"`
    : '';
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"${showIfAttr} style="${css({
    marginTop: `${node.attrs?.marginTop ?? 0}px`,
    marginRight: `${node.attrs?.marginRight ?? 0}px`,
    marginBottom: `${node.attrs?.marginBottom ?? 16}px`,
    marginLeft: `${node.attrs?.marginLeft ?? 0}px`,
    backgroundColor: node.attrs?.backgroundColor ?? '#f7f7f7',
    borderRadius: `${node.attrs?.borderRadius ?? 0}px`,
    borderWidth: `${node.attrs?.borderWidth ?? 0}px`,
    borderStyle: (node.attrs?.borderWidth ?? 0) > 0 ? 'solid' : undefined,
    borderColor: node.attrs?.borderColor ?? '#e2e2e2',
  })}"><tr><td align="${escapeAttribute(
    node.attrs?.align ?? 'left'
  )}" style="${css({
    paddingTop: `${node.attrs?.paddingTop ?? 0}px`,
    paddingRight: `${node.attrs?.paddingRight ?? 0}px`,
    paddingBottom: `${node.attrs?.paddingBottom ?? 0}px`,
    paddingLeft: `${node.attrs?.paddingLeft ?? 0}px`,
  })}">${renderChildren(node, context)}</td></tr></table>`;
}

function renderHtmlCodeBlock(node: JSONContent): string {
  const raw = (node.content ?? [])
    .map((child) => {
      if (child.type === 'text') {
        return child.text ?? '';
      }
      if (child.type === 'variable') {
        return `{{${child.attrs?.id ?? 'variable'}}}`;
      }
      return '';
    })
    .join('');

  if ((node.attrs?.activeTab ?? 'code') === 'preview') {
    return raw;
  }

  return `<pre style="${css({
    margin: '0 0 16px',
    padding: '12px',
    backgroundColor: '#f8fafc',
    border: '1px solid #dbe2ea',
    borderRadius: '8px',
    overflow: 'auto',
  })}"><code>${escapeHtml(raw)}</code></pre>`;
}

function renderNode(node: JSONContent, context: RenderContext): string {
  switch (node.type) {
    case 'doc':
      return renderChildren(node, context);
    case 'text':
      return renderTextNode(node, context);
    case 'paragraph':
      return `<p style="${css({
        margin: '0 0 16px',
        color: context.theme.colors?.paragraph,
        fontSize: context.theme.fontSize?.paragraph?.size,
        lineHeight: context.theme.fontSize?.paragraph?.lineHeight,
        textAlign: node.attrs?.textAlign,
      })}">${renderChildren(node, context) || '<br />'}</p>`;
    case 'heading': {
      const level = Math.min(Math.max(Number(node.attrs?.level ?? 1), 1), 3);
      const sizes = { 1: '48px', 2: '34px', 3: '26px' } as const;
      return `<h${level} style="${css({
        margin: '0 0 18px',
        color: context.theme.colors?.heading,
        fontSize: sizes[level as 1 | 2 | 3],
        lineHeight: '1.12',
        fontWeight: '700',
        textAlign: node.attrs?.textAlign,
      })}">${renderChildren(node, context)}</h${level}>`;
    }
    case 'bulletList':
      return renderList('ul', node, context);
    case 'orderedList':
      return renderList('ol', node, context);
    case 'listItem':
      return `<li style="${css({
        marginBottom: '8px',
        color: context.theme.colors?.paragraph,
      })}">${renderChildren(node, context)}</li>`;
    case 'blockquote':
      return `<blockquote style="${css({
        margin: '0 0 16px',
        paddingLeft: '16px',
        borderLeft: `4px solid ${context.theme.colors?.blockquoteBorder ?? '#d1d5db'}`,
        color: context.theme.colors?.paragraph,
      })}">${renderChildren(node, context)}</blockquote>`;
    case 'hardBreak':
      return '<br />';
    case 'horizontalRule':
      return `<hr style="${css({
        border: '0',
        borderTop: `1px solid ${context.theme.colors?.horizontal ?? '#eaeaea'}`,
        margin: '16px 0',
      })}" />`;
    case 'button':
      return renderButton(node, context);
    case 'image':
      return `<div style="margin:0 0 16px">${renderImage(node, context)}</div>`;
    case 'logo':
      return `<div style="margin:0 0 16px">${renderImage(node, context, true)}</div>`;
    case 'inlineImage':
      return `<img src="${escapeAttribute(node.attrs?.src ?? '')}" alt="${escapeAttribute(
        node.attrs?.alt ?? ''
      )}" style="${css({
        display: 'inline-block',
        verticalAlign: 'middle',
        width: `${node.attrs?.width ?? 20}px`,
        height: `${node.attrs?.height ?? 20}px`,
      })}" />`;
    case 'spacer':
      return `<div style="height:${escapeAttribute(node.attrs?.height ?? 8)}px;line-height:${escapeAttribute(
        node.attrs?.height ?? 8
      )}px">&nbsp;</div>`;
    case 'section':
      return renderSection(node, context);
    case 'columns':
      return renderColumns(node, context);
    case 'column':
      return renderChildren(node, context);
    case 'repeat': {
      const repeatShowIf = node.attrs?.showIfKey
        ? ` data-show-if-key="${escapeAttribute(node.attrs.showIfKey)}"`
        : '';
      return `<div data-repeat="${escapeAttribute(node.attrs?.each ?? 'items')}"${repeatShowIf}>${renderChildren(
        node,
        context
      )}</div>`;
    }
    case 'footer':
      return `<small style="${css({
        display: 'block',
        margin: '0 0 16px',
        color: context.theme.colors?.footer,
        fontSize: context.theme.fontSize?.footer?.size,
        lineHeight: context.theme.fontSize?.footer?.lineHeight,
        textAlign: node.attrs?.textAlign,
      })}">${renderChildren(node, context)}</small>`;
    case 'linkCard':
      return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="${css({
        marginBottom: '16px',
        border: '1px solid #dbe2ea',
        borderRadius: '12px',
      })}"><tr><td style="padding:16px">${
        node.attrs?.image
          ? `<img src="${escapeAttribute(node.attrs.image)}" alt="" style="display:block;width:100%;max-height:220px;object-fit:cover;border-radius:8px;margin-bottom:12px" />`
          : ''
      }<strong style="${css({
        display: 'block',
        marginBottom: '6px',
        color: context.theme.colors?.linkCardTitle,
      })}">${escapeHtml(String(node.attrs?.title ?? ''))}</strong><p style="${css({
        margin: '0',
        color: context.theme.colors?.linkCardDescription,
      })}">${escapeHtml(String(node.attrs?.description ?? ''))}</p></td></tr></table>`;
    case 'htmlCodeBlock':
      return renderHtmlCodeBlock(node);
    case 'variable': {
      const varLabel = escapeHtml(
        String(node.attrs?.label ?? node.attrs?.id ?? 'variable')
      );
      const varFallback = node.attrs?.fallback
        ? `,fallback=${escapeHtml(String(node.attrs.fallback))}`
        : '';
      return `{{${varLabel}${varFallback}}}`;
    }
    default:
      return renderChildren(node, context);
  }
}

export function renderJsonFragment(
  document: JSONContent,
  options: RenderOptions = {}
): string {
  const context: RenderContext = {
    theme: mergeTheme(options.theme),
  };

  return renderNode(document, context);
}

export function renderJsonToHtml(
  document: JSONContent,
  options: RenderOptions = {}
): string {
  const theme = mergeTheme(options.theme);
  const bodyClassName = options.bodyClassName
    ? ` class="${escapeAttribute(options.bodyClassName)}"`
    : '';
  const title = escapeHtml(options.title ?? 'ZeroSend Email');
  const body = renderJsonFragment(document, options);
  const fontFamily = theme.font
    ? `'${theme.font.fontFamily}', ${theme.font.fallbackFontFamily}`
    : 'sans-serif';

  const webFontCss = theme.font?.webFont ? fontStyle(theme.font) : '';
  const preheaderBlock = options.preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${escapeHtml(options.preheader)}${'&#847; '.repeat(40)}</div>`
    : '';

  const styleBlock = `<style>${webFontCss}@media (max-width: 425px){.zs-row{display:block !important;width:100% !important;}.zs-col{display:block !important;width:100% !important;padding-right:0 !important;}img{max-width:100% !important;height:auto !important;}h1{font-size:32px !important;}h2{font-size:26px !important;}h3{font-size:22px !important;}.zs-btn{display:block !important;width:100% !important;text-align:center !important;}}</style>`;

  return `<!doctype html><html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><meta name="x-apple-disable-message-reformatting" /><meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no" /><title>${title}</title>${styleBlock}</head><body${bodyClassName} style="${css({
    margin: '0',
    backgroundColor: theme.body?.backgroundColor ?? '#ffffff',
    paddingTop: theme.body?.paddingTop ?? '0',
    paddingRight: theme.body?.paddingRight ?? '0',
    paddingBottom: theme.body?.paddingBottom ?? '0',
    paddingLeft: theme.body?.paddingLeft ?? '0',
    fontFamily,
  })}"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="${css({
    width: '100%',
    maxWidth: theme.container?.maxWidth ?? '600px',
    minWidth: theme.container?.minWidth ?? '300px',
    backgroundColor: theme.container?.backgroundColor ?? '#ffffff',
    borderRadius: theme.container?.borderRadius ?? '0',
    borderWidth: theme.container?.borderWidth ?? '0',
    borderStyle: Number(String(theme.container?.borderWidth ?? '0').replace('px', '')) > 0 ? 'solid' : undefined,
    borderColor: theme.container?.borderColor ?? 'transparent',
  })}"><tr><td style="${css({
    paddingTop: theme.container?.paddingTop ?? '8px',
    paddingRight: theme.container?.paddingRight ?? '8px',
    paddingBottom: theme.container?.paddingBottom ?? '8px',
    paddingLeft: theme.container?.paddingLeft ?? '8px',
  })}">${body}</td></tr></table></td></tr></table>${preheaderBlock}</body></html>`;
}
