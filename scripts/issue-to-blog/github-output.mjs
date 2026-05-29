#!/usr/bin/env node
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

export function formatGithubOutput(name, value) {
  const text = String(value);
  let delimiter = `EOF_${name.toUpperCase().replace(/[^A-Z0-9_]/g, '_')}`;

  while (text.includes(delimiter)) {
    delimiter = `${delimiter}_X`;
  }

  return `${name}<<${delimiter}\n${text}\n${delimiter}\n`;
}

export function writeResultOutputs({ resultPath, outputPath }) {
  if (!resultPath) {
    throw new Error('Missing --result <path-to-result-json>.');
  }

  if (!outputPath) {
    throw new Error('GITHUB_OUTPUT is not set.');
  }

  const result = JSON.parse(fs.readFileSync(resultPath, 'utf8'));
  const output = Object.entries(result)
    .filter(([, value]) => typeof value === 'string' || typeof value === 'number')
    .map(([key, value]) => formatGithubOutput(key, value))
    .join('');

  fs.appendFileSync(outputPath, output);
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

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = parseArgs(process.argv.slice(2));
  writeResultOutputs({
    resultPath: args.result,
    outputPath: process.env.GITHUB_OUTPUT,
  });
}
