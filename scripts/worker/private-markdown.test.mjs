import assert from 'node:assert/strict';
import test from 'node:test';

import { renderPrivateMarkdown } from '../../src/utils/renderPrivateMarkdown.js';

test('private Markdown renders headings, lists, emphasis, and fenced code', () => {
  const html = renderPrivateMarkdown(`# 제목

- 첫 번째
- **두 번째**

\`\`\`js
const answer = 42;
\`\`\``);

  assert.match(html, /<h1>제목<\/h1>/);
  assert.match(html, /<ul>/);
  assert.match(html, /<strong>두 번째<\/strong>/);
  assert.match(html, /<code class="language-js">const answer = 42;/);
});

test('private Markdown removes raw HTML and unsafe links', () => {
  const html = renderPrivateMarkdown(
    '<script>alert(1)</script>\n\n[안전하지 않은 링크](javascript:alert(1))'
  );

  assert.doesNotMatch(html, /<script/i);
  assert.doesNotMatch(html, /javascript:/i);
  assert.match(html, /안전하지 않은 링크/);
});
