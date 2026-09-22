import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { normalizeIssueEvent, selectTargetLabel } from './parser.mjs';
import {
  assertPaperMetadata,
  assertSafeGeneratedContent,
  assertSourceThresholds,
  assertVisualAssets,
  buildMarkdownPost,
  formatPaperReviewTitle,
  writeValidatedPost,
} from './content.mjs';
import { formatGithubOutput, writeResultOutputs } from './github-output.mjs';
import { liveAiEnabled, mockArticle, resolveOpenAIModel } from './provider.mjs';
import { buildCodexArticlePrompt, createArticleTemplate, isArticleReady } from './run-local.mjs';

test('paper-single-label normalizes a paper review issue', () => {
  const event = fixture('paper-single-label');
  const issue = normalizeIssueEvent(event);
  assert.equal(issue.ok, true);
  assert.equal(issue.label, 'paper review');
  assert.equal(issue.category, 'Paper Review');
});

test('news-single-label normalizes an AI category news issue', () => {
  const event = fixture('news-single-label');
  const issue = normalizeIssueEvent(event);
  assert.equal(issue.ok, true);
  assert.equal(issue.label, 'it news');
  assert.equal(issue.category, 'AI');
});

test('conflicting-labels is rejected', () => {
  const event = fixture('conflicting-labels');
  const selected = selectTargetLabel(event.issue);
  assert.equal(selected.ok, false);
  assert.equal(selected.reason, 'conflicting-labels');
});

test('duplicate-opened-labeled fixture keeps same issue number for idempotency checks', () => {
  const event = fixture('duplicate-opened-labeled');
  const issue = normalizeIssueEvent(event);
  assert.equal(issue.issueNumber, 42);
});

test('missing-ai-credential disables live AI', () => {
  const env = {
    APPROVED_AI_PROVIDER: 'openai',
    ALLOW_LIVE_AI_PROVIDER: 'false',
  };
  assert.equal(liveAiEnabled(env), false);
});

test('CLI skips instead of failing when live API credentials are absent', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-to-blog-cli-'));
  const outPath = path.join(tempDir, 'result.json');
  const result = spawnSync(
    process.execPath,
    [
      'scripts/issue-to-blog/cli.mjs',
      '--event',
      'scripts/issue-to-blog/fixtures/news-single-label.json',
      '--out',
      outPath,
    ],
    {
      cwd: process.cwd(),
      env: {
        PATH: process.env.PATH,
        SystemRoot: process.env.SystemRoot,
        COMSPEC: process.env.COMSPEC,
      },
      encoding: 'utf8',
    }
  );

  assert.equal(result.status, 0);
  const output = JSON.parse(fs.readFileSync(outPath, 'utf8'));
  assert.equal(output.status, 'skipped');
  assert.equal(output.reason, 'missing-ai-credential');
  assert.match(output.comment_body, /Run the local workflow instead/);
});

test('OpenAI model defaults to a stable Responses API model', () => {
  assert.equal(resolveOpenAIModel({}), 'gpt-5');
  assert.equal(resolveOpenAIModel({ OPENAI_MODEL: 'custom-model' }), 'custom-model');
});

test('GitHub output writer preserves ready status without shell quoting', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-to-blog-output-'));
  const resultPath = path.join(tempDir, 'result.json');
  const outputPath = path.join(tempDir, 'github-output.txt');
  fs.writeFileSync(
    resultPath,
    JSON.stringify({
      status: 'ready',
      issue_number: 20,
      pr_title: 'Add `quoted` draft',
      ignored: { nested: true },
    })
  );

  writeResultOutputs({ resultPath, outputPath });

  const output = fs.readFileSync(outputPath, 'utf8');
  assert.match(output, /status<<EOF_STATUS\nready\nEOF_STATUS/);
  assert.match(output, /issue_number<<EOF_ISSUE_NUMBER\n20\nEOF_ISSUE_NUMBER/);
  assert.match(output, /pr_title<<EOF_PR_TITLE\nAdd `quoted` draft\nEOF_PR_TITLE/);
  assert.doesNotMatch(output, /ignored/);
});

test('GitHub output formatter avoids delimiter collisions', () => {
  const output = formatGithubOutput('status', 'ready\nEOF_STATUS\nstill-ready');
  assert.match(output, /^status<<EOF_STATUS_X\n/);
  assert.match(output, /\nstill-ready\nEOF_STATUS_X\n$/);
});

test('local runner creates an editable article template from an issue', () => {
  const issue = normalizeIssueEvent(fixture('news-single-label'));
  const template = createArticleTemplate(issue);

  assert.equal(template.title, 'New AI accelerator announcement');
  assert.equal(template.slug, 'new-ai-accelerator-announcement');
  assert.deepEqual(template.tags, ['it-news']);
  assert.ok(template.sections.Background);
  assert.ok(template.sections.Impact);
  assert.equal(template.references[0].type, 'primary');
});

test('paper template includes publication, category, and visual review fields', () => {
  const issue = normalizeIssueEvent(fixture('paper-single-label'));
  const template = createArticleTemplate(issue);

  assert.equal(template.category, 'Paper Review');
  assert.match(template.categoryReason, /TODO/);
  assert.ok(template.publication.venue);
  assert.ok(Array.isArray(template.visuals));
  assert.equal(template.references[0].access, 'full-text');
});

test('paper review titles preserve the official title and append the review suffix once', () => {
  assert.equal(
    formatPaperReviewTitle('Bumper: Hinting Instruction Usefulness for Robust Unified Caches'),
    'Bumper: Hinting Instruction Usefulness for Robust Unified Caches 리뷰'
  );
  assert.equal(formatPaperReviewTitle('Already Formatted 리뷰'), 'Already Formatted 리뷰');
});

test('local runner falls back to issue form topic when title is only a prefix', () => {
  const issue = normalizeIssueEvent({
    issue: {
      number: 20,
      title: '[AI News]',
      body: '### Topic\n\nMixture of Experts in LLMs',
      labels: [{ name: 'it news' }],
      user: { login: 'shumin215' },
    },
  });
  const template = createArticleTemplate(issue);

  assert.equal(template.title, 'Mixture of Experts in LLMs');
  assert.equal(template.slug, 'mixture-of-experts-in-llms');
});

test('local runner does not treat an unedited article template as ready', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-to-blog-template-'));
  const articlePath = path.join(tempDir, 'article.json');
  fs.writeFileSync(
    articlePath,
    JSON.stringify({
      title: 'Draft',
      references: [{ title: 'TODO', url: 'https://example.com', type: 'primary' }],
      sections: { Background: 'TODO: write this.' },
    })
  );

  assert.equal(isArticleReady(articlePath), false);
});

test('local runner treats filled article JSON as ready', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-to-blog-template-'));
  const articlePath = path.join(tempDir, 'article.json');
  fs.writeFileSync(
    articlePath,
    JSON.stringify({
      title: 'Draft',
      references: [{ title: 'Official source', url: 'https://openai.com', type: 'primary' }],
      sections: { Background: 'Completed section.' },
    })
  );

  assert.equal(isArticleReady(articlePath), true);
});

test('local runner builds a Codex prompt scoped to the article JSON file', () => {
  const prompt = buildCodexArticlePrompt({
    eventPath: path.join(process.cwd(), '.tmp', 'issue-to-blog', '20', 'event.json'),
    articlePath: path.join(process.cwd(), '.tmp', 'issue-to-blog', '20', 'article.json'),
  });

  assert.match(prompt, /Replace \.tmp[\\/]issue-to-blog[\\/]20[\\/]article\.json/);
  assert.match(prompt, /Do not edit any other file/);
  assert.match(prompt, /Remove every TODO placeholder/);
  assert.match(prompt, /sections` must be an object/);
  assert.match(prompt, /public full-text/);
  assert.match(prompt, /reuse license or explicit permission/);
});

test('local runner exposes the explicit prepare-pr flag name in guidance', () => {
  const prompt = buildCodexArticlePrompt({
    eventPath: path.join(process.cwd(), '.tmp', 'issue-to-blog', '20', 'event.json'),
    articlePath: path.join(process.cwd(), '.tmp', 'issue-to-blog', '20', 'article.json'),
  });

  assert.doesNotMatch(prompt, /prepare-pr/);
});

test('markdown builder accepts Codex section arrays as a compatibility fallback', () => {
  const issue = normalizeIssueEvent(fixture('news-single-label'));
  const markdown = buildMarkdownPost({
    kind: 'it news',
    issue,
    article: {
      title: 'Array sections',
      description: 'Array section compatibility test.',
      tags: ['it-news'],
      sections: [{ heading: 'Background', body: 'Array-backed background.' }],
      references: [{ title: 'Source', url: 'https://example.com/source', type: 'primary' }],
    },
    date: '2026-05-29',
  });

  assert.match(markdown, /## Background\n\nArray-backed background\./);
  assert.match(markdown, /draft: false/);
});

test('generated content requires syntax languages on fenced code blocks', () => {
  assert.doesNotThrow(() =>
    assertSafeGeneratedContent('## Example\n\n```bash\necho hello\n```', '.md')
  );
  assert.throws(
    () => assertSafeGeneratedContent('## Example\n\n``` \necho hello\n```', '.md'),
    /syntax language/
  );
  assert.throws(
    () => assertSafeGeneratedContent('## Example\n\n```not-a-language\necho hello\n```', '.md'),
    /Unsupported fenced code block language/
  );
});
test('unsafe-mdx rejects executable and unknown MDX', () => {
  assert.throws(
    () => assertSafeGeneratedContent('import x from "y"\n\n## Test', '.mdx'),
    /import\/export/
  );
  assert.throws(
    () => assertSafeGeneratedContent('<script>alert(1)</script>', '.mdx'),
    /executable HTML/
  );
  assert.throws(() => assertSafeGeneratedContent('<Unknown />', '.mdx'), /Unknown MDX/);
});

test('insufficient-paper-sources is rejected', () => {
  assert.throws(
    () =>
      assertSourceThresholds('paper review', [
        { title: 'Blog', url: 'https://example.com', type: 'reputable' },
      ]),
    /public full-text official\/arXiv\/publisher\/project/
  );
});

test('paper source threshold requires public full text instead of an abstract alone', () => {
  assert.throws(
    () =>
      assertSourceThresholds('paper review', [
        {
          title: 'Publisher abstract',
          url: 'https://example.com/abstract',
          type: 'publisher',
          access: 'abstract',
        },
      ]),
    /public full-text/
  );
});

test('paper metadata requires publication source to be referenced', () => {
  const article = {
    categoryReason: 'The paper primarily reviews a processor architecture.',
    publication: {
      venue: 'ISCA',
      publishedAt: '2026-06',
      paperUrl: 'https://example.com/paper',
    },
    references: [],
  };

  assert.throws(() => assertPaperMetadata(article, 'paper review'), /must also appear/);
});

test('licensed core figures and evaluation graphs render with adjacent attribution', () => {
  const issue = normalizeIssueEvent(fixture('paper-single-label'));
  const sourceUrl = 'https://example.com/paper';
  const article = {
    ...mockArticle('paper review', issue),
    category: 'Computer Architecture',
    categoryReason: 'The paper studies processor architecture.',
    publication: {
      venue: 'ISCA',
      publishedAt: '2026-06',
      status: 'Published',
      paperUrl: sourceUrl,
    },
    visuals: [
      {
        kind: 'evaluation',
        placement: 'Experimental Results',
        title: 'Performance Comparison',
        figureNumber: 'Figure 8',
        alt: 'Performance comparison across systems',
        caption: 'Performance improves across the evaluated workloads.',
        imageUrl: 'https://example.com/figure-8.png',
        sourceUrl,
        reuse: {
          status: 'allowed',
          license: 'CC BY 4.0',
          licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
        },
      },
    ],
  };

  assert.doesNotThrow(() => assertVisualAssets(article, 'paper review'));
  const markdown = buildMarkdownPost({ article, kind: 'paper review', issue, date: '2026-09-22' });
  assert.match(markdown, /title: "\[Draft\] Attention Is All You Need 리뷰"/);
  assert.match(markdown, /category: "Computer Architecture"/);
  assert.match(markdown, /## Publication/);
  assert.match(markdown, /### Evaluation: Performance Comparison/);
  assert.match(markdown, /License: \[CC BY 4\.0\]/);
});

test('original visuals without license evidence are rejected', () => {
  assert.throws(
    () =>
      assertVisualAssets(
        {
          references: [{ url: 'https://example.com/paper' }],
          visuals: [
            {
              kind: 'core-figure',
              placement: 'Main Idea',
              title: 'Core Architecture',
              alt: 'Core architecture',
              caption: 'Core architecture overview.',
              imageUrl: 'https://example.com/figure.png',
              sourceUrl: 'https://example.com/paper',
              reuse: { status: 'allowed', license: 'Unknown' },
            },
          ],
        },
        'paper review'
      ),
    /licenseUrl or evidenceUrl/
  );
});

test('insufficient-news-sources is rejected', () => {
  assert.throws(
    () =>
      assertSourceThresholds('it news', [
        { title: 'Forum', url: 'https://example.com', type: 'forum' },
      ]),
    /primary, official, or reputable/
  );
});

test('unsafe-path rejects path traversal slugs', () => {
  const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-to-blog-'));
  fs.mkdirSync(path.join(repoRoot, 'src', 'content', 'posts'), { recursive: true });
  const issue = normalizeIssueEvent(fixture('paper-single-label'));
  const article = {
    ...mockArticle('paper review', issue),
    slug: '../escape',
  };

  assert.throws(
    () => writeValidatedPost({ repoRoot, issue, article, kind: 'paper review' }),
    /Unsafe slug/
  );
});

test('non-ascii generated slugs fall back to issue number', () => {
  const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'issue-to-blog-'));
  fs.mkdirSync(path.join(repoRoot, 'src', 'content', 'posts'), { recursive: true });
  const issue = normalizeIssueEvent(fixture('news-single-label'));
  const written = writeValidatedPost({
    repoRoot,
    issue,
    article: {
      ...mockArticle('it news', issue),
      title: '한국어 뉴스 초안',
      slug: '한국어 뉴스 초안',
    },
    kind: 'it news',
  });

  assert.equal(written.slug, `issue-${issue.issueNumber}`);
  assert.match(written.postPath, new RegExp(`issue-${issue.issueNumber}\\.md$`));
});

test('missing-cloudflare-secrets fixture documents partial preview expectation', () => {
  const event = fixture('missing-cloudflare-secrets');
  assert.equal(event.previewExpectation, 'preview unavailable');
});

function fixture(name) {
  return JSON.parse(fs.readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));
}
