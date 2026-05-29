#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

const args = parseArgs(process.argv.slice(2));
const repoRoot = process.cwd();
const outPath = path.resolve(args.out || '.tmp/issue-to-blog-local-result.json');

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

  const ghCommand = args.push === 'true' ? resolveGitHubCliCommand() : '';
  if (ghCommand) {
    ensureGitHubCliAuthenticated(ghCommand);
  }

  runNpmScript('test');
  runNpmScript('lint');
  runNpmScript('build');

  const generatedCopy = path.join(os.tmpdir(), `issue-to-blog-${result.issue_number}-${path.basename(result.post_path)}`);
  fs.copyFileSync(path.resolve(result.temp_path), generatedCopy);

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
    run('git', ['commit', '-m', 'Generate blog draft from issue']);
  } else {
    console.log('No generated content changes to commit.');
  }

  if (args.push === 'true') {
    run('git', ['push', '--set-upstream', 'origin', result.branch_name]);
    const existingPrUrl = runCapture(ghCommand, [
      'pr',
      'list',
      '--base',
      'main',
      '--head',
      result.branch_name,
      '--state',
      'open',
      '--json',
      'url',
      '--jq',
      '.[0].url // ""',
    ]).trim();
    const prUrl = existingPrUrl || runCapture(ghCommand, [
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
  process.exitCode = 1;
}

function resolveGitHubCliCommand() {
  const candidates =
    process.platform === 'win32'
      ? [
          'gh',
          'gh.exe',
          'C:\\Program Files\\GitHub CLI\\gh.exe',
          `${process.env.LOCALAPPDATA || ''}\\Programs\\GitHub CLI\\gh.exe`,
          'C:\\Program Files (x86)\\GitHub CLI\\gh.exe',
        ]
      : ['gh'];

  for (const candidate of candidates) {
    if (!candidate || candidate.startsWith('\\')) continue;
    const result = spawnSync(candidate, ['--version'], {
      cwd: repoRoot,
      encoding: 'utf8',
      windowsHide: true,
    });
    if (result.status === 0) return candidate;
  }

  throw new Error(
    [
      'GitHub CLI (`gh`) was not found.',
      'Install it and restart your terminal, or add gh.exe to PATH.',
      'Windows install example: winget install GitHub.cli',
    ].join('\n')
  );
}

function ensureGitHubCliAuthenticated(ghCommand) {
  const result = spawnSync(ghCommand, ['auth', 'status'], {
    cwd: repoRoot,
    encoding: 'utf8',
    windowsHide: true,
  });

  if (result.status === 0) return;

  throw new Error(
    [
      'GitHub CLI is installed but not authenticated.',
      'Run this once, then retry:',
      '',
      `"${ghCommand}" auth login`,
      '',
      'Recommended login choices:',
      '- GitHub.com',
      '- HTTPS',
      '- Login with a web browser',
      '',
      result.stderr || result.stdout,
    ].join('\n')
  );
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

function runCapture(command, args) {
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    encoding: 'utf8',
  });

  if (result.error) {
    throw new Error(`${command} ${args.join(' ')} failed: ${result.error.message}`);
  }

  if (result.signal) {
    throw new Error(`${command} ${args.join(' ')} was terminated by signal ${result.signal}.`);
  }

  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed:\n${result.stderr}`);
  }

  return result.stdout;
}

function hasCachedChanges() {
  const result = spawnSync('git', ['diff', '--cached', '--quiet'], {
    cwd: repoRoot,
  });

  return result.status === 1;
}

function remoteBranchExists(branchName) {
  const result = spawnSync('git', ['ls-remote', '--exit-code', '--heads', 'origin', branchName], {
    cwd: repoRoot,
    windowsHide: true,
  });

  return result.status === 0;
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
