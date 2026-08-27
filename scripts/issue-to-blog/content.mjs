import fs from 'node:fs';
import path from 'node:path';
import { ALLOWED_MDX_COMPONENTS, REQUIRED_SECTIONS } from './constants.mjs';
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
  }));

  if (kind === 'paper review') {
    const hasPrimary = normalized.some((reference) =>
      ['official', 'arxiv', 'publisher', 'project'].includes(reference.type)
    );
    if (!hasPrimary) {
      throw new Error(
        'Paper review requires at least one official/arXiv/publisher/project source.'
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

export function buildMarkdownPost({ article, kind, issue, date = todayIsoDate() }) {
  const title = article.title || issue.issueTitle;
  const description =
    article.description || `Generated ${kind} draft for issue #${issue.issueNumber}.`;
  const tags =
    Array.isArray(article.tags) && article.tags.length > 0
      ? article.tags
      : [kind.replace(/\s+/g, '-')];
  const category = issue.category;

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
      if (section === 'Reference') {
        const refs = (article.references ?? [])
          .map((reference) => `- [${reference.title ?? reference.url}](${reference.url})`)
          .join('\n');
        return `## Reference\n\n${refs || '- Reference collection failed.'}`;
      }

      return `## ${section}\n\n${getSectionContent(article.sections, section) ?? article.summary ?? 'Draft content pending review.'}`;
    })
    .join('\n\n');

  return `${frontmatter}${body}\n`;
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

  const content = buildMarkdownPost({ article, kind, issue });
  assertSafeGeneratedContent(content, extension);
  assertRequiredSections(kind, content);
  assertSourceThresholds(kind, article.references ?? []);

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
  };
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
