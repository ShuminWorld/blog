import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createPrivateAdminPreviewPosts,
  isPrivateAdminPreviewHostname,
} from '../../src/utils/private-admin-preview.js';

test('Cloudflare Pages hosts use private admin preview mode', () => {
  assert.equal(isPrivateAdminPreviewHostname('e27fe6a9.blog-cua.pages.dev'), true);
  assert.equal(isPrivateAdminPreviewHostname('BLOG-CUA.PAGES.DEV'), true);
  assert.equal(isPrivateAdminPreviewHostname('shumin.co.kr'), false);
  assert.equal(isPrivateAdminPreviewHostname('pages.dev.example.com'), false);
});

test('private admin preview starts with independent memoir and real estate examples', () => {
  const first = createPrivateAdminPreviewPosts();
  const second = createPrivateAdminPreviewPosts();

  assert.deepEqual(
    first.map(({ slug, category }) => ({ slug, category })),
    [
      { slug: 'example-retrospective-blog-renewal', category: '회고록' },
      { slug: 'example-real-estate-home-search-criteria', category: '부동산' },
    ]
  );

  first[0].title = 'changed in preview';
  assert.notEqual(first[0].title, second[0].title);
});
