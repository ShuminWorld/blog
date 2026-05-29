#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { writeJson } from './utils.mjs';

const args = parseArgs(process.argv.slice(2));

try {
  const target = parseTarget(args);
  const issue = await fetchIssue(target);
  writeJson(args.out || `.tmp/issue-to-blog/${issue.number}/event.json`, {
    action: 'local',
    issue,
  });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

function parseTarget(args) {
  if (args.url) {
    const match = String(args.url).match(/github\.com\/([^/]+)\/([^/]+)\/issues\/(\d+)/);
    if (!match) throw new Error('Issue URL must look like https://github.com/<owner>/<repo>/issues/<number>.');
    return { owner: match[1], repo: match[2], issueNumber: match[3] };
  }

  const repo = args.repo || process.env.GITHUB_REPOSITORY;
  const issueNumber = args.issue;
  if (!repo || !issueNumber) {
    throw new Error('Missing --url or both --repo <owner/repo> and --issue <number>.');
  }

  const [owner, repoName] = repo.split('/');
  if (!owner || !repoName) throw new Error('--repo must look like <owner>/<repo>.');
  return { owner, repo: repoName, issueNumber };
}

async function fetchIssue({ owner, repo, issueNumber }) {
  const token = resolveGitHubToken();
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'issue-to-blog-local',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues/${issueNumber}`, {
    headers,
  });

  if (response.status === 404 && !token) {
    throw new Error(
      [
        `GitHub issue fetch failed: 404 Not Found for ${owner}/${repo}#${issueNumber}.`,
        'If this repository or issue is private, authenticate locally and retry.',
        'The script checks GITHUB_TOKEN, GH_TOKEN, `gh auth token`, and Git Credential Manager.',
        'Example: $env:GITHUB_TOKEN="<your-token>"',
      ].join('\n')
    );
  }

  if (!response.ok) {
    throw new Error(`GitHub issue fetch failed: ${response.status} ${await response.text()}`);
  }

  return response.json();
}

export function resolveGitHubToken(env = process.env) {
  return env.GITHUB_TOKEN || env.GH_TOKEN || readGitHubCliToken() || readGitCredentialToken();
}

function readGitHubCliToken() {
  const result = spawnSync('gh', ['auth', 'token'], {
    encoding: 'utf8',
    timeout: 2000,
    windowsHide: true,
  });

  if (result.status !== 0) return '';
  return result.stdout.trim();
}

function readGitCredentialToken() {
  const result = spawnSync('git', ['credential', 'fill'], {
    input: 'protocol=https\nhost=github.com\n\n',
    encoding: 'utf8',
    timeout: 2000,
    windowsHide: true,
  });

  if (result.status !== 0) return '';

  const password = result.stdout
    .split(/\r?\n/)
    .find((line) => line.startsWith('password='))
    ?.slice('password='.length)
    .trim();

  return password || '';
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
