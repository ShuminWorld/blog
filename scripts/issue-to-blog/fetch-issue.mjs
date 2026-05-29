#!/usr/bin/env node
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
  process.exit(1);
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
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'issue-to-blog-local',
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues/${issueNumber}`, {
    headers,
  });

  if (!response.ok) {
    throw new Error(`GitHub issue fetch failed: ${response.status} ${await response.text()}`);
  }

  return response.json();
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
