import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const adminSource = await readFile(new URL('../../src/pages/admin.astro', import.meta.url), 'utf8');

test('private admin keeps a stable containing block for its sticky category sidebar', () => {
  assert.match(adminSource, /admin-shell[^\n]*min-h-\[calc\(100vh-3\.5rem\)\]/);
  assert.match(adminSource, /admin-shell[^\n]*\[overflow-anchor:none\]/);
  assert.match(adminSource, /lg:self-start/);
});

test('category activation updates selection without replacing navigation or clearing the reader', () => {
  const activation = adminSource.match(
    /async function activateCategory\(category\) \{([\s\S]*?)\n    \}/
  )?.[1];

  assert.ok(activation);
  assert.match(activation, /updateCategorySelection\(\)/);
  assert.doesNotMatch(activation, /renderCategoryNavigation\(\)/);
  assert.ok(activation.indexOf('await selectPost') < activation.indexOf('clearReader()'));
});

test('private admin provides a Markdown create form with a shared preview renderer', () => {
  assert.match(adminSource, /id="new-post"/);
  assert.match(adminSource, /id="post-editor"/);
  assert.match(adminSource, /id="editor-category"/);
  assert.match(adminSource, /id="editor-title"/);
  assert.match(adminSource, /id="editor-description"/);
  assert.match(adminSource, /id="editor-slug"/);
  assert.match(adminSource, /id="editor-content"/);
  assert.match(adminSource, /id="editor-preview"/);
  assert.match(adminSource, /editorPreviewEl\.innerHTML = markdown\.trim\(\)/);
  assert.match(adminSource, /renderPrivateMarkdown\(markdown\)/);
});

test('private admin posts JSON and expands the editor to the full content width', () => {
  assert.match(adminSource, /requestJson\('\/api\/private\/posts', \{/);
  assert.match(adminSource, /method: 'POST'/);
  assert.match(adminSource, /'content-type': 'application\/json'/);
  assert.match(adminSource, /postListPanelEl\?\.classList\.toggle\('hidden', active\)/);
  assert.match(adminSource, /adminContentGridEl\?\.classList\.toggle\('grid-cols-1', active\)/);
});
