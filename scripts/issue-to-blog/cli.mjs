#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { normalizeIssueEvent } from './parser.mjs';
import { createArticle } from './provider.mjs';
import { writeValidatedPost } from './content.mjs';
import { slugify, writeJson } from './utils.mjs';

const args = parseArgs(process.argv.slice(2));
const repoRoot = process.cwd();
const outPath = path.resolve(args.out || 'issue-to-blog-result.json');

try {
  if (!args.event) {
    throw new Error('Missing --event <path-to-github-event-json>.');
  }

  const event = JSON.parse(fs.readFileSync(args.event, 'utf8'));
  const issue = normalizeIssueEvent(event);

  if (!issue.ok) {
    const result = failureResult(issue, reasonToComment(issue));
    writeJson(outPath, result);
    process.exit(0);
  }

  const article = args.article
    ? JSON.parse(fs.readFileSync(path.resolve(args.article), 'utf8'))
    : await createArticle({
        kind: issue.label,
        issue,
        repoRoot,
        dryRun: args['dry-run'] === 'true' || process.env.ISSUE_TO_BLOG_DRY_RUN === 'true',
      });

  const written = writeValidatedPost({
    repoRoot,
    issue,
    article,
    kind: issue.label,
    extension: article.extension === '.mdx' ? '.mdx' : '.md',
  });

  const branchName = `ai/blog-issue-${issue.issueNumber}-${slugify(written.slug)}`;
  const prBodyPath = path.join(
    repoRoot,
    '.tmp',
    'issue-to-blog',
    String(issue.issueNumber),
    'pr-body.md'
  );
  const prBody = [
    `Closes #${issue.issueNumber}`,
    '',
    '## Generated blog draft',
    '',
    `- Source issue: ${issue.issueUrl ?? `#${issue.issueNumber}`}`,
    `- Label: \`${issue.label}\``,
    `- Category: \`${written.category}\``,
    ...(written.publication
      ? [
          `- Venue: ${written.publication.venue}`,
          `- Publication date: ${written.publication.publishedAt}`,
          `- Reused visuals: ${written.visualCount}`,
        ]
      : []),
    `- Post: \`${written.postPath}\``,
    '',
    '## Review checklist',
    '',
    '- [ ] Confirm the paper metadata and selected category.',
    '- [ ] Confirm technical claims against the cited public full text.',
    '- [ ] Confirm every embedded visual has valid source and reuse attribution.',
    '- [ ] Review the deploy preview before merging to `main`.',
    '',
    '<!-- issue-to-blog:source-issue=' + issue.issueNumber + ' -->',
  ].join('\n');

  fs.writeFileSync(prBodyPath, prBody);

  writeJson(outPath, {
    status: 'ready',
    issue_number: issue.issueNumber,
    source_issue_number: issue.issueNumber,
    branch_name: branchName,
    temp_path: written.tempPath,
    post_path: written.postPath,
    pr_title: `Add ${written.category} draft: ${written.title}`,
    pr_body_path: path.relative(repoRoot, prBodyPath),
    comment_body: `Generated draft is ready for PR creation: \`${written.postPath}\`.`,
  });
} catch (error) {
  const missingAiCredential = error.code === 'missing-ai-credential';
  writeJson(outPath, {
    status: missingAiCredential ? 'skipped' : 'failed',
    reason: error.code ?? 'generation-failed',
    comment_body: missingAiCredential
      ? [
          'Issue-to-blog automation skipped: live API generation is not configured.',
          '',
          'Run the local workflow instead:',
          '',
          '```bash',
          'npm run issue-to-blog:fetch -- --issue <number> --out .tmp/issue-to-blog/<number>/event.json',
          'npm run issue-to-blog:local-pr -- --event .tmp/issue-to-blog/<number>/event.json --article .tmp/issue-to-blog/<number>/article.json --push',
          '```',
        ].join('\n')
      : `Issue-to-blog automation failed: ${error.message}`,
  });
}

function parseArgs(argv) {
  const parsed = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith('--')) continue;
    const key = arg.slice(2);
    const next = argv[index + 1];
    if (next && !next.startsWith('--')) {
      parsed[key] = next;
      index += 1;
    } else {
      parsed[key] = 'true';
    }
  }
  return parsed;
}

function failureResult(issue, commentBody) {
  return {
    status: issue.reason === 'unsupported-label' ? 'skipped' : 'failed',
    reason: issue.reason,
    issue_number: issue.issueNumber,
    comment_body: commentBody,
  };
}

function reasonToComment(issue) {
  if (issue.reason === 'unsupported-label') {
    return 'Issue-to-blog automation skipped: only `paper review` and `it news` labels are supported.';
  }

  if (issue.reason === 'conflicting-labels') {
    return 'Issue-to-blog automation failed: choose exactly one label, `paper review` or `it news`.';
  }

  return `Issue-to-blog automation failed: ${issue.reason}.`;
}
