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
