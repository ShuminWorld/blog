#!/usr/bin/env node
/* eslint-disable no-console */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { ALLOWED_CATEGORIES, REQUIRED_SECTIONS } from './constants.mjs';
import { normalizeIssueEvent } from './parser.mjs';
import { slugify, writeJson } from './utils.mjs';

const repoRoot = process.cwd();

export function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const issueNumber = resolveIssueNumber(args);
  const workDir = path.join(repoRoot, '.tmp', 'issue-to-blog', String(issueNumber));
  const eventPath = path.resolve(args.event || path.join(workDir, 'event.json'));
  const articlePath = path.resolve(args.article || path.join(workDir, 'article.json'));

  if (!fs.existsSync(eventPath)) {
    fetchEvent({ args, issueNumber, eventPath });
  }

  if (!fs.existsSync(articlePath) || args.template === 'true') {
    writeArticleTemplate({ eventPath, articlePath });
    console.log(`Article template created: ${path.relative(repoRoot, articlePath)}`);
    if (args.template === 'true' || args.codex === 'false' || args['no-codex'] === 'true') {
      printNextStep(issueNumber, args);
      return;
    }
  }

  if (!isArticleReady(articlePath)) {
    if (args.codex === 'false' || args['no-codex'] === 'true') {
      console.log(
        `Article template still has TODO placeholders: ${path.relative(repoRoot, articlePath)}`
      );
      printNextStep(issueNumber, args);
      return;
    }

    runCodexArticleWriter({ eventPath, articlePath, issueNumber });

    if (!isArticleReady(articlePath)) {
      throw new Error(
        [
          `Codex did not finish article JSON: ${path.relative(repoRoot, articlePath)}`,
          'Review the generated prompt and article file, then retry or run with --no-codex for manual editing.',
        ].join('\n')
      );
    }
  }

  if (args.push !== 'true' && args['prepare-pr'] !== 'true') {
    console.log(`Article JSON is ready: ${path.relative(repoRoot, articlePath)}`);
    console.log('');
    console.log('Next: create the draft post branch and PR with:');
    console.log(`npm run issue-to-blog -- --issue ${issueNumber} --push`);
    console.log('');
    console.log('Or prepare the local draft branch without pushing:');
    console.log(`npm run issue-to-blog -- --issue ${issueNumber} --prepare-pr`);
    return;
  }

  const localPrArgs = [
    'scripts/issue-to-blog/local-pr.mjs',
    '--event',
    path.relative(repoRoot, eventPath),
    '--article',
    path.relative(repoRoot, articlePath),
  ];

  if (args.push === 'true') {
    localPrArgs.push('--push');
  }

  run(process.execPath, localPrArgs);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

export function createArticleTemplate(issue) {
  const kind = issue.label;
  const title =
    issue.issueTitle.replace(/^\[[^\]]+\]\s*/, '').trim() || issue.fields.topic || issue.issueTitle;
  const sections = Object.fromEntries(
    (REQUIRED_SECTIONS[kind] ?? [])
      .filter((section) => !['Publication', 'Reference'].includes(section))
      .map((section) => [
        section,
        `TODO: Write ${section.toLowerCase()} from issue #${issue.issueNumber}.`,
      ])
  );

  const baseTag = kind.replace(/\s+/g, '-');

  return {
    title,
    slug: slugify(title) || `issue-${issue.issueNumber}`,
    description: `TODO: Summarize the ${issue.category} draft requested in issue #${issue.issueNumber}.`,
    tags: [baseTag],
    ...(kind === 'paper review'
      ? {
          category: 'Paper Review',
          categoryReason: 'TODO: Explain why this category best matches the paper.',
          publication: {
            venue: 'TODO: Verify the conference or journal.',
            publishedAt: 'TODO: Verify the publication date.',
            status: 'TODO: Published, accepted manuscript, or preprint.',
            paperUrl: issue.fields['url / doi / arxiv'] || 'https://example.com',
          },
          visuals: [],
        }
      : {}),
    sections,
    references: [
      {
        title: 'TODO: Primary or reputable source',
        url: 'https://example.com',
        type: kind === 'paper review' ? 'official' : 'primary',
        ...(kind === 'paper review' ? { access: 'full-text' } : {}),
      },
    ],
  };
}

export function isArticleReady(articlePath) {
  const content = fs.readFileSync(articlePath, 'utf8');
  if (/\bTODO\b/.test(content)) return false;
  const article = JSON.parse(content);
  const references = Array.isArray(article.references) ? article.references : [];
  return !references.some((reference) => reference.url === 'https://example.com');
}

export function buildCodexArticlePrompt({ eventPath, articlePath }) {
  const relativeEvent = path.relative(repoRoot, eventPath);
  const relativeArticle = path.relative(repoRoot, articlePath);

  return [
    'You are writing one local issue-to-blog article JSON file for this Astro blog.',
    '',
    'Goal:',
    `- Read ${relativeEvent}.`,
    `- Replace ${relativeArticle} with complete valid JSON for the issue request.`,
    '- Do not edit any other file.',
    '- Do not create a blog post or PR; only fill the article JSON.',
    '',
    'Output contract:',
    '- JSON object only in the target file.',
    '- Required keys: title, slug, description, tags, sections, references.',
    '- `sections` must be an object keyed by exact section heading, not an array.',
    '- For `it news`, sections must include Background, Why It Matters, What Happened, Impact, Summary.',
    '- For `paper review`, sections must include Background, Motivation, Main Idea, Experimental Results, Summary.',
    `- For \`paper review\`, also include category, categoryReason, publication, and visuals. Category must be one of: ${ALLOWED_CATEGORIES.join(', ')}.`,
    '- publication must include verified venue, publishedAt, status, and paperUrl; DOI is optional.',
    '- Choose the most useful subject category from the paper content. Use Paper Review only when no narrower subject category fits.',
    '- visuals may include core-figure or evaluation items placed in Main Idea or Experimental Results.',
    '- Each visual must set reuse.status to allowed, link-only, recreate, or omit.',
    '- Use allowed only when a reuse license or explicit permission is verified; then include imageUrl, sourceUrl, English title/alt/caption, license, and licenseUrl or evidenceUrl.',
    '- AI news reference type values must be one of: primary, official, reputable.',
    '- Paper Review reference type values must be one of: official, arxiv, publisher, project.',
    '- Paper Review references must set access to full-text, abstract, or metadata, and at least one primary source must be public full-text.',
    '- references must contain HTTP(S) URLs and valid type values.',
    '- Remove every TODO placeholder and do not leave https://example.com.',
    '- Keep content safe for Markdown/MDX: no import/export, no script, no event handlers, no raw executable HTML.',
    '- Every fenced code block must declare a syntax language on the opening fence, for example bash, js, ts, python, or log.',
    '- Use the actual source language for source code; use console only for terminal sessions and log only for plain logs/output.',
    '',
    'Research/source rules:',
    '- Use only public/free sources.',
    '- Prefer primary, official, or reputable sources.',
    '- If web access is unavailable, use the issue content and stable public knowledge, but still include reputable source URLs you are confident exist.',
    '- Do not access or bypass paywalls, logins, or subscription-only content.',
    '- Do not copy figures whose reuse rights are unclear. Use link-only, recreate, or omit instead.',
    '- Add every publication and visual source URL to references.',
    '',
    'Style:',
    '- Write for Shumin’s World readers in Korean unless the issue clearly asks otherwise.',
    '- Be clear and educational; avoid hype.',
    '- Figure titles, captions, labels, and alt text must be English and start with a capitalized English word unless official casing requires otherwise.',
  ].join('\n');
}

function runCodexArticleWriter({ eventPath, articlePath, issueNumber }) {
  const promptPath = path.join(path.dirname(articlePath), 'codex-article-prompt.md');
  const prompt = buildCodexArticlePrompt({ eventPath, articlePath });
  fs.writeFileSync(promptPath, prompt);
  console.log(
    `Article template has placeholders; asking Codex to fill it: ${path.relative(repoRoot, articlePath)}`
  );
  runWithInput(
    resolveCodexCommand(),
    [
      'exec',
      '--cd',
      repoRoot,
      '--sandbox',
      'workspace-write',
      '--output-last-message',
      path.join(path.dirname(articlePath), 'codex-article-result.md'),
      '-',
    ],
    prompt
  );
  console.log(`Codex article pass completed for issue #${issueNumber}.`);
}

function resolveCodexCommand() {
  return process.platform === 'win32' ? 'codex.cmd' : 'codex';
}

function printNextStep(issueNumber, args) {
  console.log('');
  console.log('Next: edit the template, then run:');
  console.log(
    `npm run issue-to-blog -- --issue ${issueNumber}${args.push === 'true' ? ' --push' : ''}`
  );
  console.log('');
  console.log('Or let Codex fill article.json automatically:');
  console.log(
    `npm run issue-to-blog -- --issue ${issueNumber}${args.push === 'true' ? ' --push' : ''}`
  );
}

function fetchEvent({ args, issueNumber, eventPath }) {
  const fetchArgs = ['scripts/issue-to-blog/fetch-issue.mjs', '--out', eventPath];

  if (args.url) {
    fetchArgs.push('--url', args.url);
  } else {
    fetchArgs.push('--repo', args.repo || process.env.GITHUB_REPOSITORY || 'shumin215/blog');
    fetchArgs.push('--issue', String(issueNumber));
  }

  run('node', fetchArgs);
}

function writeArticleTemplate({ eventPath, articlePath }) {
  const event = JSON.parse(fs.readFileSync(eventPath, 'utf8'));
  const issue = normalizeIssueEvent(event);

  if (!issue.ok) {
    throw new Error(`Cannot create article template: ${issue.reason}.`);
  }

  writeJson(articlePath, createArticleTemplate(issue));
}

function resolveIssueNumber(args) {
  if (args.issue) return args.issue;
  if (args.url) {
    const match = String(args.url).match(/\/issues\/(\d+)/);
    if (match) return match[1];
  }
  if (args.event) {
    const event = JSON.parse(fs.readFileSync(path.resolve(args.event), 'utf8'));
    if (event.issue?.number) return event.issue.number;
  }
  throw new Error(
    'Missing issue target. Use --url <issue-url>, --issue <number>, or --event <event.json>.'
  );
}

function run(command, commandArgs) {
  const result = spawnSync(command, commandArgs, {
    cwd: repoRoot,
    stdio: 'inherit',
  });

  if (result.error) {
    throw new Error(`${command} ${commandArgs.join(' ')} failed: ${result.error.message}`);
  }

  if (result.signal) {
    throw new Error(
      `${command} ${commandArgs.join(' ')} was terminated by signal ${result.signal}.`
    );
  }

  if (result.status !== 0) {
    throw new Error(`${command} ${commandArgs.join(' ')} failed with exit code ${result.status}.`);
  }
}

function runWithInput(command, commandArgs, input) {
  const result = spawnSync(command, commandArgs, {
    cwd: repoRoot,
    input,
    stdio: ['pipe', 'inherit', 'inherit'],
    shell: process.platform === 'win32' && command.endsWith('.cmd'),
  });

  if (result.error) {
    throw new Error(`${command} ${commandArgs.join(' ')} failed: ${result.error.message}`);
  }

  if (result.signal) {
    throw new Error(
      `${command} ${commandArgs.join(' ')} was terminated by signal ${result.signal}.`
    );
  }

  if (result.status !== 0) {
    throw new Error(`${command} ${commandArgs.join(' ')} failed with exit code ${result.status}.`);
  }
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
