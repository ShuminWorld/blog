import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HELP = `Extract one PDF page or crop as a PNG with Poppler.

Usage:
  npm run extract-paper-figure -- --pdf <file> --page <number> --output <png> [options]

Options:
  --dpi <number>       Render resolution (default: 300)
  --x <pixels>         Crop origin from the left
  --y <pixels>         Crop origin from the top
  --width <pixels>     Crop width
  --height <pixels>    Crop height
  --dry-run            Print the pdftoppm command without running it
  --help               Show this help

All four crop options must be supplied together. Output must stay under tmp/ or
public/images/posts/ and must end in .png.
`;

export function parseFigureArgs(argv) {
  const options = { dpi: 300, dryRun: false };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === '--help') options.help = true;
    else if (token === '--dry-run') options.dryRun = true;
    else if (token.startsWith('--')) {
      const key = token.slice(2);
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) {
        throw new Error(`Missing value for ${token}.`);
      }
      options[key] = value;
      index += 1;
    } else {
      throw new Error(`Unexpected argument: ${token}`);
    }
  }

  return options;
}

export function normalizeFigureOptions(options, repoRoot = process.cwd()) {
  for (const field of ['pdf', 'page', 'output']) {
    if (!String(options[field] ?? '').trim()) {
      throw new Error(`Missing required option: --${field}`);
    }
  }

  const pdfPath = path.resolve(repoRoot, options.pdf);
  if (!fs.existsSync(pdfPath) || !fs.statSync(pdfPath).isFile()) {
    throw new Error(`PDF not found: ${pdfPath}`);
  }

  const outputPath = path.resolve(repoRoot, options.output);
  if (path.extname(outputPath).toLowerCase() !== '.png') {
    throw new Error('Output must end in .png.');
  }

  const allowedRoots = [
    path.join(repoRoot, 'tmp'),
    path.join(repoRoot, 'public', 'images', 'posts'),
  ];
  if (!allowedRoots.some((root) => isInside(root, outputPath))) {
    throw new Error('Output must stay under tmp/ or public/images/posts/.');
  }

  const page = positiveInteger(options.page, '--page');
  const dpi = positiveInteger(options.dpi ?? 300, '--dpi');
  const cropNames = ['x', 'y', 'width', 'height'];
  const cropCount = cropNames.filter((name) => options[name] !== undefined).length;
  if (cropCount !== 0 && cropCount !== cropNames.length) {
    throw new Error('Use --x, --y, --width, and --height together.');
  }

  const crop =
    cropCount === cropNames.length
      ? {
          x: nonNegativeInteger(options.x, '--x'),
          y: nonNegativeInteger(options.y, '--y'),
          width: positiveInteger(options.width, '--width'),
          height: positiveInteger(options.height, '--height'),
        }
      : null;

  return { pdfPath, outputPath, page, dpi, crop, dryRun: Boolean(options.dryRun) };
}

export function buildPdftoppmArgs({ pdfPath, outputPath, page, dpi, crop }) {
  const outputPrefix = outputPath.slice(0, -path.extname(outputPath).length);
  const args = ['-f', String(page), '-l', String(page), '-png', '-r', String(dpi)];

  if (crop) {
    args.push(
      '-x',
      String(crop.x),
      '-y',
      String(crop.y),
      '-W',
      String(crop.width),
      '-H',
      String(crop.height)
    );
  }

  args.push('-singlefile', pdfPath, outputPrefix);
  return args;
}

export function extractFigure(options, { repoRoot = process.cwd(), bin = 'pdftoppm' } = {}) {
  const normalized = normalizeFigureOptions(options, repoRoot);
  const args = buildPdftoppmArgs(normalized);

  if (normalized.dryRun) {
    return { command: [bin, ...args], outputPath: normalized.outputPath, dryRun: true };
  }

  fs.mkdirSync(path.dirname(normalized.outputPath), { recursive: true });
  const result = spawnSync(bin, args, { encoding: 'utf8' });
  if (result.error?.code === 'ENOENT') {
    throw new Error(
      'pdftoppm was not found. Install Poppler with: sudo apt install -y poppler-utils'
    );
  }
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(result.stderr.trim() || `pdftoppm exited with status ${result.status}.`);
  }
  if (!fs.existsSync(normalized.outputPath)) {
    throw new Error(`pdftoppm completed without creating ${normalized.outputPath}.`);
  }

  return { command: [bin, ...args], outputPath: normalized.outputPath, dryRun: false };
}

function positiveInteger(value, name) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }
  return parsed;
}

function nonNegativeInteger(value, name) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`${name} must be a non-negative integer.`);
  }
  return parsed;
}

function isInside(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

function main() {
  try {
    const options = parseFigureArgs(process.argv.slice(2));
    if (options.help) {
      process.stdout.write(HELP);
      return;
    }

    const result = extractFigure(options);
    if (result.dryRun) {
      process.stdout.write(`${JSON.stringify(result.command)}\n`);
    } else {
      process.stdout.write(`Created ${result.outputPath}\n`);
    }
  } catch (error) {
    process.stderr.write(`${error.message}\n\n${HELP}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
