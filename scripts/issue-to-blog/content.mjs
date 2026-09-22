import fs from 'node:fs';
import path from 'node:path';
import { ALLOWED_CATEGORIES, ALLOWED_MDX_COMPONENTS, REQUIRED_SECTIONS } from './constants.mjs';
import {
  assertSafeSlug,
  ensureInside,
  ensureParentInside,
  slugify,
  todayIsoDate,
} from './utils.mjs';

const EXECUTABLE_HTML = /<\s*(script|iframe|object|embed|link|style)\b/i;
const EVENT_HANDLER = /\son[a-z]+\s*=/i;
const IMPORT_EXPORT = /^\s*(import|export)\s+/m;
const JSX_COMPONENT = /<([A-Z][A-Za-z0-9]*)\b/g;
const FENCED_CODE_BLOCK = /^```([^`\r\n]*)\r?\n[\s\S]*?^```[ \t]*$/gm;
const SUPPORTED_CODE_LANGUAGES = new Set([
  'asm',
  'bash',
  'c',
  'console',
  'cpp',
  'css',
  'diff',
  'html',
  'js',
  'json',
  'jsx',
  'log',
  'makefile',
  'md',
  'python',
  'sh',
  'sql',
  'ts',
  'tsx',
  'xml',
  'yaml',
]);

export function assertSafeGeneratedContent(content, extension = '.md') {
  if (IMPORT_EXPORT.test(content)) {
    throw new Error('Generated content cannot include import/export statements.');
  }

  if (EXECUTABLE_HTML.test(content) || EVENT_HANDLER.test(content)) {
    throw new Error('Generated content cannot include executable HTML or event handlers.');
  }

  const unknownComponents = [];
  for (const match of content.matchAll(JSX_COMPONENT)) {
    if (!ALLOWED_MDX_COMPONENTS.includes(match[1])) {
      unknownComponents.push(match[1]);
    }
  }

  if (unknownComponents.length > 0) {
    throw new Error(`Unknown MDX component(s): ${[...new Set(unknownComponents)].join(', ')}`);
  }

  if (extension === '.md' && /<([A-Z][A-Za-z0-9]*)\b/.test(content)) {
    throw new Error('Markdown output cannot include MDX components.');
  }

  assertFencedCodeBlocksHaveLanguage(content);
}

export function assertFencedCodeBlocksHaveLanguage(content) {
  for (const match of content.matchAll(FENCED_CODE_BLOCK)) {
    const info = match[1].trim();
    const language = info.split(/\s+/)[0];
    if (!language || language.startsWith('{')) {
      throw new Error('Fenced code blocks must declare a syntax language, for example ```bash.');
    }

    if (!SUPPORTED_CODE_LANGUAGES.has(language)) {
      throw new Error('Unsupported fenced code block language: ' + language + '.');
    }
  }
}

export function assertRequiredSections(kind, content) {
  const required = REQUIRED_SECTIONS[kind] ?? [];
  const missing = required.filter(
    (section) => !new RegExp(`^##\\s+${escapeRegExp(section)}\\b`, 'im').test(content)
  );

  if (missing.length > 0) {
    throw new Error(`Missing required section(s): ${missing.join(', ')}`);
  }
}

export function assertSourceThresholds(kind, references = []) {
  const normalized = references.map((reference) => ({
    ...reference,
    type: String(reference.type ?? '').toLowerCase(),
    url: String(reference.url ?? ''),
    access: String(reference.access ?? '').toLowerCase(),
  }));

  if (kind === 'paper review') {
    const hasPublicFullText = normalized.some(
      (reference) =>
        ['official', 'arxiv', 'publisher', 'project'].includes(reference.type) &&
        reference.access === 'full-text'
    );
    if (!hasPublicFullText) {
      throw new Error(
        'Paper review requires at least one public full-text official/arXiv/publisher/project source.'
      );
    }
  }

  if (kind === 'it news') {
    const hasUsefulSource = normalized.some((reference) =>
      ['primary', 'official', 'reputable'].includes(reference.type)
    );
    if (!hasUsefulSource) {
      throw new Error('IT news requires at least one primary, official, or reputable source.');
    }
  }

  if (
    normalized.length === 0 ||
    normalized.some((reference) => !reference.url.startsWith('http'))
  ) {
    throw new Error('References must include at least one HTTP(S) URL.');
  }
}

export function assertPaperMetadata(article, kind) {
  if (kind !== 'paper review') return;

  const publication = article.publication ?? {};
  const missing = ['venue', 'publishedAt', 'paperUrl'].filter(
    (field) => !String(publication[field] ?? '').trim()
  );
  if (missing.length > 0) {
    throw new Error(`Paper review is missing publication metadata: ${missing.join(', ')}.`);
  }

  assertHttpUrl(publication.paperUrl, 'Publication paperUrl');
  if (!String(article.categoryReason ?? '').trim()) {
    throw new Error('Paper review requires a categoryReason explaining the selected category.');
  }

  const referenceUrls = new Set((article.references ?? []).map((reference) => reference.url));
  if (!referenceUrls.has(publication.paperUrl)) {
    throw new Error('Publication paperUrl must also appear in references.');
  }
}

export function assertVisualAssets(article, kind) {
  if (kind !== 'paper review') return;

  const references = new Set((article.references ?? []).map((reference) => reference.url));
  for (const visual of article.visuals ?? []) {
    const status = visual.reuse?.status;
    if (!['allowed', 'link-only', 'recreate', 'omit'].includes(status)) {
      throw new Error(`Unsupported visual reuse status: ${status || '(missing)'}.`);
    }
    if (status !== 'allowed') continue;

    if (!['core-figure', 'evaluation'].includes(visual.kind)) {
      throw new Error(`Unsupported visual kind: ${visual.kind || '(missing)'}.`);
    }
    if (!['Main Idea', 'Experimental Results'].includes(visual.placement)) {
      throw new Error(`Unsupported visual placement: ${visual.placement || '(missing)'}.`);
    }

    for (const field of ['title', 'alt', 'caption', 'imageUrl', 'sourceUrl']) {
      if (!String(visual[field] ?? '').trim()) {
        throw new Error(`Reusable visual is missing ${field}.`);
      }
    }
    assertHttpUrl(visual.imageUrl, 'Visual imageUrl', { httpsOnly: true });
    assertHttpUrl(visual.sourceUrl, 'Visual sourceUrl');

    const license = visual.reuse?.license;
    const evidenceUrl = visual.reuse?.licenseUrl || visual.reuse?.evidenceUrl;
    if (!String(license ?? '').trim() || !String(evidenceUrl ?? '').trim()) {
      throw new Error('Reusable visual requires a license and licenseUrl or evidenceUrl.');
    }
    assertHttpUrl(evidenceUrl, 'Visual reuse evidence URL');

    if (!references.has(visual.sourceUrl)) {
      throw new Error('Every reusable visual sourceUrl must also appear in references.');
    }
  }
}

export function buildMarkdownPost({ article, kind, issue, date = todayIsoDate() }) {
  const sourceTitle = article.title || issue.issueTitle;
  const title = kind === 'paper review' ? formatPaperReviewTitle(sourceTitle) : sourceTitle;
  const description =
    article.description || `Generated ${kind} draft for issue #${issue.issueNumber}.`;
  const tags =
    Array.isArray(article.tags) && article.tags.length > 0
      ? article.tags
      : [kind.replace(/\s+/g, '-')];
  const category = kind === 'paper review' ? article.category || issue.category : issue.category;
  if (!ALLOWED_CATEGORIES.includes(category)) {
    throw new Error(`Unsupported generated category: ${category}.`);
  }

  const frontmatter = [
    '---',
    `title: ${JSON.stringify(title)}`,
    `date: ${date}`,
    `description: ${JSON.stringify(description)}`,
    `tags: ${JSON.stringify(tags)}`,
    `category: ${JSON.stringify(category)}`,
    'draft: false',
    '---',
    '',
  ].join('\n');

  const body = (REQUIRED_SECTIONS[kind] ?? [])
    .map((section) => {
      if (section === 'Publication') {
        return renderPublication(article.publication);
      }
      if (section === 'Reference') {
        const refs = (article.references ?? [])
          .map((reference) => renderReference(reference))
          .join('\n');
        return `## Reference\n\n${refs || '- Reference collection failed.'}`;
      }

      const prose =
        getSectionContent(article.sections, section) ??
        article.summary ??
        'Draft content pending review.';
      const visuals = renderVisuals(article.visuals, section);
      return `## ${section}\n\n${prose}${visuals ? `\n\n${visuals}` : ''}`;
    })
    .join('\n\n');

  return `${frontmatter}${body}\n`;
}

export function formatPaperReviewTitle(title) {
  const normalized = String(title ?? '').trim();
  return normalized.endsWith(' 리뷰') ? normalized : `${normalized} 리뷰`;
}

export function writeValidatedPost({ repoRoot, issue, article, kind, extension = '.md' }) {
  const rawSlug = article.slug || article.title || issue.issueTitle || `issue-${issue.issueNumber}`;
  if (article.slug) {
    assertSafeSlug(article.slug);
  }

  const slug = slugify(rawSlug) || `issue-${issue.issueNumber}`;
  assertSafeSlug(slug);

  const tempDir = path.join(repoRoot, '.tmp', 'issue-to-blog', String(issue.issueNumber));
  const tempPath = path.join(tempDir, `post${extension}`);
  const finalName = `${todayIsoDate()}-${slug}${extension}`;
  const finalPath = path.join(repoRoot, 'src', 'content', 'posts', finalName);

  ensureParentInside(tempDir, tempPath);
  ensureParentInside(path.join(repoRoot, 'src', 'content', 'posts'), finalPath);

  assertSourceThresholds(kind, article.references ?? []);
  assertPaperMetadata(article, kind);
  assertVisualAssets(article, kind);
  const content = buildMarkdownPost({ article, kind, issue });
  assertSafeGeneratedContent(content, extension);
  assertRequiredSections(kind, content);

  fs.mkdirSync(tempDir, { recursive: true });
  fs.writeFileSync(tempPath, content);
  const resolvedTemp = ensureInside(tempDir, tempPath);
  const resolvedFinal = ensureInside(path.join(repoRoot, 'src', 'content', 'posts'), finalPath);

  fs.mkdirSync(path.dirname(resolvedFinal), { recursive: true });
  fs.copyFileSync(resolvedTemp, resolvedFinal);

  return {
    slug,
    tempPath: path.relative(repoRoot, resolvedTemp),
    postPath: path.relative(repoRoot, resolvedFinal),
    title: article.title || issue.issueTitle,
    category: kind === 'paper review' ? article.category || issue.category : issue.category,
    publication: article.publication,
    visualCount: (article.visuals ?? []).filter((visual) => visual.reuse?.status === 'allowed')
      .length,
  };
}

function renderPublication(publication = {}) {
  const rows = [
    ['Venue', publication.venue],
    ['Publication date', publication.publishedAt],
    ['Publication status', publication.status],
    ['DOI', publication.doi],
  ].filter(([, value]) => String(value ?? '').trim());
  const details = rows.map(([label, value]) => `- ${label}: ${value}`).join('\n');
  const paperLink = publication.paperUrl
    ? `- Paper: [Official or public full-text source](${publication.paperUrl})`
    : '';
  return `## Publication\n\n${[details, paperLink].filter(Boolean).join('\n')}`;
}

function renderReference(reference) {
  const details = [reference.type, reference.access, reference.license].filter(Boolean).join(', ');
  return `- [${reference.title ?? reference.url}](${reference.url})${details ? ` — ${details}` : ''}`;
}

function renderVisuals(visuals = [], section) {
  return visuals
    .filter((visual) => visual.placement === section && visual.reuse?.status === 'allowed')
    .map((visual) => {
      const kind = visual.kind === 'evaluation' ? 'Evaluation' : 'Core Figure';
      const evidenceUrl = visual.reuse.licenseUrl || visual.reuse.evidenceUrl;
      const figureNumber = visual.figureNumber ? ` (${visual.figureNumber})` : '';
      return [
        `### ${kind}: ${visual.title}`,
        '',
        `![${visual.alt}](${visual.imageUrl})`,
        '',
        `*${visual.caption}${figureNumber} Source: [Original](${visual.sourceUrl}). License: [${visual.reuse.license}](${evidenceUrl}).*`,
      ].join('\n');
    })
    .join('\n\n');
}

function assertHttpUrl(value, label, { httpsOnly = false } = {}) {
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${label} must be a valid HTTP(S) URL.`);
  }
  const allowed = httpsOnly
    ? parsed.protocol === 'https:'
    : ['http:', 'https:'].includes(parsed.protocol);
  if (!allowed) {
    throw new Error(`${label} must use ${httpsOnly ? 'HTTPS' : 'HTTP(S)'}.`);
  }
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getSectionContent(sections, heading) {
  if (!sections) return undefined;

  if (Array.isArray(sections)) {
    const match = sections.find((section) => section?.heading === heading);
    return match?.body;
  }

  return sections[heading];
}
