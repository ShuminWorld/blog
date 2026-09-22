import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { buildPdftoppmArgs, normalizeFigureOptions, parseFigureArgs } from './extract-figure.mjs';

test('paper figure extraction builds a deterministic Poppler crop command', () => {
  const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'paper-figure-'));
  const pdfPath = path.join(repoRoot, 'paper.pdf');
  fs.writeFileSync(pdfPath, '%PDF-test');

  const options = normalizeFigureOptions(
    parseFigureArgs([
      '--pdf',
      pdfPath,
      '--page',
      '7',
      '--output',
      'public/images/posts/paper/figure-9.png',
      '--dpi',
      '300',
      '--x',
      '180',
      '--y',
      '150',
      '--width',
      '2100',
      '--height',
      '750',
      '--dry-run',
    ]),
    repoRoot
  );

  assert.deepEqual(buildPdftoppmArgs(options), [
    '-f',
    '7',
    '-l',
    '7',
    '-png',
    '-r',
    '300',
    '-x',
    '180',
    '-y',
    '150',
    '-W',
    '2100',
    '-H',
    '750',
    '-singlefile',
    pdfPath,
    path.join(repoRoot, 'public', 'images', 'posts', 'paper', 'figure-9'),
  ]);
});

test('paper figure extraction requires a complete crop rectangle', () => {
  const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'paper-figure-'));
  const pdfPath = path.join(repoRoot, 'paper.pdf');
  fs.writeFileSync(pdfPath, '%PDF-test');

  assert.throws(
    () =>
      normalizeFigureOptions(
        {
          pdf: pdfPath,
          page: 1,
          output: 'tmp/figure.png',
          x: 10,
          y: 20,
        },
        repoRoot
      ),
    /Use --x, --y, --width, and --height together/
  );
});

test('paper figure extraction rejects output outside managed asset paths', () => {
  const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'paper-figure-'));
  const pdfPath = path.join(repoRoot, 'paper.pdf');
  fs.writeFileSync(pdfPath, '%PDF-test');

  assert.throws(
    () => normalizeFigureOptions({ pdf: pdfPath, page: 1, output: '../figure.png' }, repoRoot),
    /Output must stay under tmp\/ or public\/images\/posts\//
  );
});
