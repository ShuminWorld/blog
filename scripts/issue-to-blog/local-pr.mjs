#!/usr/bin/env node
/* eslint-disable no-console */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

const args = parseArgs(process.argv.slice(2));
const repoRoot = process.cwd();
const outPath = path.resolve(args.out || '.tmp/issue-to-blog-local-result.json');

try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

async function main() {
  if (!args.event || !args.article) {
    throw new Error(
      'Usage: npm run issue-to-blog:local-pr -- --event <event.json> --article <article.json> [--push]'
    );
  }

  run('node', [
    'scripts/issue-to-blog/cli.mjs',
    '--event',
    args.event,
    '--article',
    args.article,
    '--out',
    outPath,
  ]);

  const result = JSON.parse(fs.readFileSync(outPath, 'utf8'));
  if (result.status !== 'ready') {
    throw new Error(result.comment_body || `Generation did not become ready: ${result.status}`);
  }

  runNpmScript('test');
  runNpmScript('lint');
  runNpmScript('build');

  const generatedCopy = path.join(
    os.tmpdir(),
    `issue-to-blog-${result.issue_number}-${path.basename(result.post_path)}`
  );
  fs.copyFileSync(path.resolve(result.temp_path), generatedCopy);

  protectUntrackedPostBeforeCheckout(result);

  if (args.push === 'true' && remoteBranchExists(result.branch_name)) {
    run('git', ['fetch', 'origin', result.branch_name]);
    run('git', ['checkout', '-B', result.branch_name, `origin/${result.branch_name}`]);
  } else {
    run('git', ['checkout', '-B', result.branch_name]);
  }

  fs.mkdirSync(path.dirname(path.resolve(result.post_path)), { recursive: true });
  fs.copyFileSync(generatedCopy, path.resolve(result.post_path));

  run('git', ['add', result.post_path]);
  if (hasCachedChanges()) {
    run('git', [
      'commit',
      '-m',
      'Enable reviewable publication from a paper request',
      '-m',
      'Constraint: Generated content must pass public-source and provenance gates before preview.',
      '-m',
      'Confidence: high',
      '-m',
      'Scope-risk: narrow',
      '-m',
      'Tested: npm run test; npm run lint; npm run build',
    ]);
  } else {
    console.log('No generated content changes to commit.');
  }

  if (args.push === 'true') {
    run('git', ['push', '--set-upstream', 'origin', result.branch_name]);
    const prUrl = await createOrFindPullRequest(result);
    console.log(prUrl);
  } else {
    console.log(`Local draft branch is ready: ${result.branch_name}`);
    console.log('Run with --push to push and create a PR through the GitHub API.');
  }
}

async function createOrFindPullRequest(result) {
  const remoteUrl = getOriginRemoteUrl();
  const repository = parseGitHubRemote(remoteUrl);
  const compareUrl = `https://github.com/${repository.owner}/${repository.name}/compare/main...${result.branch_name}`;
  const token = resolveGitHubToken();

  if (!token) {
    console.log('GitHub API token was not found, so the branch was pushed without creating a PR.');
    console.log('Open this URL to create the PR manually:');
    return compareUrl;
  }

  const existingUrl = await findOpenPullRequest({
    repository,
    branchName: result.branch_name,
    token,
  });
  if (existingUrl) return existingUrl;

  return createPullRequest({
    repository,
    branchName: result.branch_name,
    title: result.pr_title,
    body: fs.readFileSync(path.resolve(result.pr_body_path), 'utf8'),
    token,
  });
}

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    stdio: 'inherit',
  });

  if (result.error) {
    throw new Error(`${command} ${args.join(' ')} failed: ${result.error.message}`);
  }

  if (result.signal) {
    throw new Error(`${command} ${args.join(' ')} was terminated by signal ${result.signal}.`);
  }

  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed with exit code ${result.status}.`);
  }
}

function runNpmScript(script) {
  if (process.env.npm_execpath) {
    run(process.execPath, [process.env.npm_execpath, 'run', script]);
    return;
  }

  run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', script]);
}

function hasCachedChanges() {
  const result = spawnSync('git', ['diff', '--cached', '--quiet'], {
    cwd: repoRoot,
  });

  return result.status === 1;
}

function protectUntrackedPostBeforeCheckout(result) {
  const postPath = path.resolve(result.post_path);
  if (!fs.existsSync(postPath) || !isUntrackedPath(result.post_path)) return;

  const backupPath = path.resolve(
    '.tmp',
    'issue-to-blog',
    String(result.issue_number),
    `working-tree-backup-${Date.now()}-${path.basename(result.post_path)}`
  );
  fs.mkdirSync(path.dirname(backupPath), { recursive: true });
  fs.renameSync(postPath, backupPath);
  console.log(`Moved untracked generated post aside before branch checkout: ${backupPath}`);
}

function isUntrackedPath(filePath) {
  const result = spawnSync('git', ['ls-files', '--others', '--exclude-standard', '--', filePath], {
    cwd: repoRoot,
    encoding: 'utf8',
    windowsHide: true,
  });

  if (result.status !== 0) return false;
  return result.stdout.split(/\r?\n/).filter(Boolean).includes(filePath.replace(/\\/g, '/'));
}

function remoteBranchExists(branchName) {
  const result = spawnSync('git', ['ls-remote', '--exit-code', '--heads', 'origin', branchName], {
    cwd: repoRoot,
    windowsHide: true,
  });

  return result.status === 0;
}

function getOriginRemoteUrl() {
  const result = spawnSync('git', ['remote', 'get-url', 'origin'], {
    cwd: repoRoot,
    encoding: 'utf8',
    windowsHide: true,
  });

  if (result.status !== 0) {
    throw new Error(`Unable to read origin remote URL:\n${result.stderr}`);
  }

  return result.stdout.trim();
}

function parseGitHubRemote(remoteUrl) {
  const patterns = [
    /^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?$/i,
    /^git@github\.com:([^/]+)\/([^/]+?)(?:\.git)?$/i,
    /^ssh:\/\/git@github\.com\/([^/]+)\/([^/]+?)(?:\.git)?$/i,
  ];

  for (const pattern of patterns) {
    const match = remoteUrl.match(pattern);
    if (match) return { owner: match[1], name: match[2] };
  }

  throw new Error(`Unsupported GitHub origin remote URL: ${remoteUrl}`);
}

function resolveGitHubToken() {
  const envToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (envToken) return envToken;

  const credential = spawnSync('git', ['credential', 'fill'], {
    cwd: repoRoot,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    input: 'protocol=https\nhost=github.com\n\n',
    encoding: 'utf8',
    timeout: 5000,
    windowsHide: true,
  });

  if (credential.status !== 0 || !credential.stdout) return '';

  const passwordLine = credential.stdout
    .split(/\r?\n/)
    .find((line) => line.startsWith('password='));

  return passwordLine ? passwordLine.slice('password='.length) : '';
}

async function findOpenPullRequest({ repository, branchName, token }) {
  const params = new URLSearchParams({
    state: 'open',
    base: 'main',
    head: `${repository.owner}:${branchName}`,
  });
  const response = await githubFetch(
    `/repos/${repository.owner}/${repository.name}/pulls?${params.toString()}`,
    { method: 'GET', token }
  );
  const pulls = await response.json();

  return pulls[0]?.html_url || '';
}

async function createPullRequest({ repository, branchName, title, body, token }) {
  const response = await githubFetch(`/repos/${repository.owner}/${repository.name}/pulls`, {
    method: 'POST',
    token,
    body: JSON.stringify({
      title,
      head: branchName,
      base: 'main',
      body,
      draft: false,
    }),
  });
  const pull = await response.json();

  return pull.html_url;
}

async function githubFetch(pathname, { method, token, body }) {
  const response = await fetch(`https://api.github.com${pathname}`, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'shumins-world-issue-to-blog',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body,
  });

  if (response.ok) return response;

  const responseBody = await response.text();
  throw new Error(
    [
      `GitHub API request failed: ${method} ${pathname}`,
      `Status: ${response.status} ${response.statusText}`,
      responseBody,
    ].join('\n')
  );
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
