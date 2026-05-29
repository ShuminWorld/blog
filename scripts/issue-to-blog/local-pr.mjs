#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const args = parseArgs(process.argv.slice(2));
const repoRoot = process.cwd();
const outPath = path.resolve(args.out || '.tmp/issue-to-blog-local-result.json');
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';

try {
  if (!args.event || !args.article) {
    throw new Error('Usage: npm run issue-to-blog:local-pr -- --event <event.json> --article <article.json> [--push]');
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

  run(npmCommand, ['run', 'test']);
  run(npmCommand, ['run', 'lint']);
  run(npmCommand, ['run', 'build']);

  run('git', ['checkout', '-B', result.branch_name]);
  run('git', ['add', result.post_path]);
  if (hasCachedChanges()) {
    run('git', ['commit', '-m', 'Generate blog draft from issue']);
  } else {
    console.log('No generated content changes to commit.');
  }

  if (args.push === 'true') {
    run('git', ['push', '--set-upstream', 'origin', result.branch_name]);
    const prUrl = runCapture('gh', [
      'pr',
      'create',
      '--base',
      'main',
      '--head',
      result.branch_name,
      '--title',
      result.pr_title,
      '--body-file',
      result.pr_body_path,
    ]);
    console.log(prUrl.trim());
  } else {
    console.log(`Local draft branch is ready: ${result.branch_name}`);
    console.log('Run with --push to push and create a PR through GitHub CLI.');
  }
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed with exit code ${result.status}.`);
  }
}

function runCapture(command, args) {
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });

  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed:\n${result.stderr}`);
  }

  return result.stdout;
}

function hasCachedChanges() {
  const result = spawnSync('git', ['diff', '--cached', '--quiet'], {
    cwd: repoRoot,
    shell: process.platform === 'win32',
  });

  return result.status === 1;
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
