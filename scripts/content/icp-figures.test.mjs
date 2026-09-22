import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { assertSafeGeneratedContent, assertVisualAssets } from '../issue-to-blog/content.mjs';

test('ICP embeds three licensed original figures with intact crop dimensions and attribution', () => {
  const root = 'public/images/posts/icp/';
  const provenance = JSON.parse(fs.readFileSync(root + 'provenance.json', 'utf8'));
  const post = fs.readFileSync(
    'src/content/posts/2026-09-22-icp-instruction-correlation-prefetching.mdx',
    'utf8'
  );
  assertSafeGeneratedContent(post, '.mdx');
  assertVisualAssets(
    { visuals: provenance.visuals, references: [{ url: provenance.sourceUrl }] },
    'paper review'
  );
  assert.ok(provenance.noncommercialUseConfirmedByUser);
  assert.deepEqual(
    provenance.visuals.map((v) => v.figureNumber),
    ['3', '8', '9']
  );
  for (const visual of provenance.visuals) {
    const png = fs.readFileSync(root + visual.file);
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    assert.equal(png.readUInt32BE(16), visual.crop.width);
    assert.equal(png.readUInt32BE(20), visual.crop.height);
    assert.ok(post.includes('/images/posts/icp/' + visual.file));
    assert.ok(post.includes('_Source: Figure ' + visual.figureNumber + ' from'));
    assert.equal(visual.reuse.license, 'CC BY-NC-SA 4.0');
  }
  assert.equal((post.match(/  expandable/g) ?? []).length, 3);
  assert.ok(post.includes('약 1.49배'));
  assert.ok(post.includes('percentage points'));
});
