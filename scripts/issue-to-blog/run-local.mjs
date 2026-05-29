#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { REQUIRED_SECTIONS } from './constants.mjs';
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
    console.log('');
    console.log('Next: edit the template, then run:');
    console.log(`npm run issue-to-blog -- --issue ${issueNumber}${args.push === 'true' ? ' --push' : ''}`);
    return;
  }

  if (!isArticleReady(articlePath)) {
    console.log(`Article template still has TODO placeholders: ${path.relative(repoRoot, articlePath)}`);
    console.log('Edit the article JSON first, then run:');
    console.log(`npm run issue-to-blog -- --issue ${issueNumber}${args.push === 'true' ? ' --push' : ''}`);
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
  const title = issue.issueTitle.replace(/^\[[^\]]+\]\s*/, '').trim() || issue.fields.topic || issue.issueTitle;
  const sections = Object.fromEntries(
    (REQUIRED_SECTIONS[kind] ?? [])
      .filter((section) => section !== 'Reference')
      .map((section) => [section, `TODO: Write ${section.toLowerCase()} from issue #${issue.issueNumber}.`])
  );

  const baseTag = kind.replace(/\s+/g, '-');

  return {
    title,
    slug: slugify(title) || `issue-${issue.issueNumber}`,
    description: `TODO: Summarize the ${issue.category} draft requested in issue #${issue.issueNumber}.`,
    tags: [baseTag],
    sections,
    references: [
      {
        title: 'TODO: Primary or reputable source',
        url: 'https://example.com',
        type: kind === 'paper review' ? 'official' : 'primary',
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
  throw new Error('Missing issue target. Use --url <issue-url>, --issue <number>, or --event <event.json>.');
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
    throw new Error(`${command} ${commandArgs.join(' ')} was terminated by signal ${result.signal}.`);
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
