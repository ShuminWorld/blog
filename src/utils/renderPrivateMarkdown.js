import { marked } from 'marked';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function safeUrl(value, { allowHash = true } = {}) {
  const href = String(value ?? '').trim();
  if (!href) return '';
  if (allowHash && href.startsWith('#')) return href;
  if (href.startsWith('/') && !href.startsWith('//')) return href;

  try {
    const parsed = new URL(href);
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol) ? href : '';
  } catch {
    return '';
  }
}

const renderer = new marked.Renderer();

renderer.html = () => '';

renderer.link = function ({ href, title, tokens }) {
  const label = this.parser.parseInline(tokens);
  const safeHref = safeUrl(href);
  if (!safeHref) return label;

  const titleAttribute = title ? ` title="${escapeHtml(title)}"` : '';
  const externalAttributes = /^https?:/i.test(safeHref)
    ? ' target="_blank" rel="noreferrer noopener"'
    : '';
  return `<a href="${escapeHtml(safeHref)}"${titleAttribute}${externalAttributes}>${label}</a>`;
};

renderer.image = ({ href, title, text }) => {
  const safeHref = safeUrl(href, { allowHash: false });
  if (!safeHref) return escapeHtml(text);

  const titleAttribute = title ? ` title="${escapeHtml(title)}"` : '';
  return `<img src="${escapeHtml(safeHref)}" alt="${escapeHtml(text)}"${titleAttribute} loading="lazy" />`;
};

export function renderPrivateMarkdown(value) {
  return String(
    marked.parse(String(value ?? ''), {
      async: false,
      breaks: true,
      gfm: true,
      renderer,
    })
  );
}
