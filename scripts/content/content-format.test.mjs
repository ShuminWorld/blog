import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const postPath = 'src/content/posts/2026-08-29-kimi-k3-model-architecture-report.md';

test('Kimi K3 figures use English human-readable text', async () => {
  const source = await readFile(postPath, 'utf8');
  const figures = [...source.matchAll(/<figure\b[\s\S]*?<\/figure>/g)]
    .map(([figure]) => figure)
    .join('\n');

  assert.doesNotMatch(figures, /[가-힣]/);
});

test('Kimi K3 English sentence and heading starts follow capitalization rules', async () => {
  const source = await readFile(postPath, 'utf8');
  const body = source.replace(/^---[\s\S]*?---\s*/, '');
  const proseWithoutFigures = body.replace(/<figure\b[\s\S]*?<\/figure>/g, '');
  const lowerCaseStarts = [
    ...proseWithoutFigures.matchAll(/(?:^|[.!?]\s+|^-\s+)([a-z][A-Za-z-]*)/gm),
  ]
    .map((match) => match[1])
    .filter((word) => word !== 'sudoremove');
  const lowerCaseHeadingStarts = body
    .split('\n')
    .filter((line) => /^#{1,6}\s/.test(line))
    .filter((line) => /(?:^#{1,6}\s+|:\s+)[a-z][A-Za-z-]*/.test(line));

  assert.deepEqual(lowerCaseStarts, []);
  assert.deepEqual(lowerCaseHeadingStarts, []);
});

test('Bumper diagrams use English human-readable text', async () => {
  const componentPaths = [
    'src/components/BumperArchitectureDiagram.astro',
    'src/components/BumperEvaluationDiagram.astro',
  ];
  const sources = await Promise.all(componentPaths.map((filePath) => readFile(filePath, 'utf8')));
  const markup = sources.map((source) => source.split('<style>')[0]).join('\n');

  assert.doesNotMatch(markup, /[가-힣]/);
});

test('inline code hides typography backtick pseudo-elements', async () => {
  const css = await readFile('src/styles/global.css', 'utf8');

  assert.match(css, /code\):not\(:where\(pre code\)\)::before/);
  assert.match(css, /code\):not\(:where\(pre code\)\)::after/);
  assert.match(css, /content:\s*none;/);
});

test('article table cells stay left aligned regardless of Markdown alignment markers', async () => {
  const css = await readFile('src/styles/global.css', 'utf8');
  const tableCellRule = css.match(/\.prose table th,\s*\.prose table td\s*\{[\s\S]*?\}/);

  assert.ok(tableCellRule, 'Expected a scoped article table cell rule');
  assert.match(tableCellRule[0], /text-align:\s*left\s*!important;/);
});
