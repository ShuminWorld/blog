import fs from 'node:fs';
import path from 'node:path';

export function slugify(value) {
  return String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80)
    .replace(/^-|-$/g, '');
}

export function assertSafeSlug(slug) {
  if (!slug || slug.includes('..') || slug.includes('/') || slug.includes('\\') || path.isAbsolute(slug)) {
    throw new Error(`Unsafe slug: ${slug}`);
  }
}

export function ensureInside(baseDir, candidatePath) {
  const resolvedBase = path.resolve(baseDir);
  const resolvedCandidate = path.resolve(candidatePath);
  const relative = path.relative(resolvedBase, resolvedCandidate);

  if (relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))) {
    return resolvedCandidate;
  }

  throw new Error(`Path escapes ${resolvedBase}: ${resolvedCandidate}`);
}

export function ensureParentInside(baseDir, candidatePath) {
  ensureInside(baseDir, candidatePath);
  ensureInside(baseDir, path.dirname(candidatePath));
}

export function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`);
}

export function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}
