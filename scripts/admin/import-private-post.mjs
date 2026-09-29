import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const MAX_GZIP_OUTPUT_BYTES = 1024 * 1024;
const MAX_ENCODED_BYTES = 2 * 1024 * 1024;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DEFAULT_WRANGLER_PATH = new URL('../../wrangler.toml', import.meta.url);

export class ImportError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ImportError';
  }
}

export function decodePayload(encodedPayload) {
  if (!encodedPayload || typeof encodedPayload !== 'string') {
    throw new ImportError('Missing PRIVATE_POST_IMPORT_GZIP_BASE64.');
  }

  if (Buffer.byteLength(encodedPayload, 'utf8') > MAX_ENCODED_BYTES) {
    throw new ImportError('Encoded import payload is too large.');
  }

  let inflated;
  try {
    inflated = gunzipSync(Buffer.from(encodedPayload, 'base64'), {
      maxOutputLength: MAX_GZIP_OUTPUT_BYTES,
    }).toString('utf8');
  } catch {
    throw new ImportError('Import payload could not be decoded.');
  }

  let payload;
  try {
    payload = JSON.parse(inflated);
  } catch {
    throw new ImportError('Import payload is not valid JSON.');
  }

  return validatePayload(payload);
}

export function validatePayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new ImportError('Import payload must be an object.');
  }

  const normalized = {
    slug: requireString(payload.slug, 'slug', 160),
    title: requireString(payload.title, 'title', 200),
    category: requireString(payload.category, 'category', 80),
    description: requireString(payload.description, 'description', 500),
    content: requireString(payload.content, 'content', 200_000),
  };

  if (!SLUG_PATTERN.test(normalized.slug)) {
    throw new ImportError('Import payload slug is invalid.');
  }

  return normalized;
}

export function readConfig(wranglerToml) {
  const databaseId = extractTomlString(wranglerToml, 'database_id');
  const adminEmail = extractTomlString(wranglerToml, 'ADMIN_EMAIL');

  if (!databaseId) {
    throw new ImportError('Missing D1 database_id in wrangler.toml.');
  }

  if (!adminEmail) {
    throw new ImportError('Missing ADMIN_EMAIL in wrangler.toml.');
  }

  return { databaseId, adminEmail };
}

export async function importPrivatePost({
  payload,
  apiToken,
  accountId,
  databaseId,
  adminEmail,
  fetchImpl = fetch,
}) {
  if (!apiToken) {
    throw new ImportError('Missing CF_API_TOKEN.');
  }

  if (!accountId) {
    throw new ImportError('Missing CF_ACCOUNT_ID.');
  }

  const normalizedPayload = validatePayload(payload);
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
    accountId,
  )}/d1/database/${encodeURIComponent(databaseId)}/query`;

  const insertResult = await d1Query({
    endpoint,
    apiToken,
    fetchImpl,
    sql: `INSERT INTO private_posts (slug, title, category, description, content, author_email)
VALUES (?1, ?2, ?3, ?4, ?5, ?6)
ON CONFLICT(slug) DO NOTHING
RETURNING id`,
    params: [
      normalizedPayload.slug,
      normalizedPayload.title,
      normalizedPayload.category,
      normalizedPayload.description,
      normalizedPayload.content,
      adminEmail,
    ],
  });

  const insertedRow = rowsFromD1Result(insertResult)[0];
  const stored = await fetchStoredPost({
    endpoint,
    apiToken,
    fetchImpl,
    slug: normalizedPayload.slug,
  });
  assertStoredPostMatches({ stored, payload: normalizedPayload, adminEmail });

  return {
    id: stored.id ?? insertedRow?.id,
    status: insertedRow ? 'imported' : 'verified',
  };
}

export async function runImport({
  env = process.env,
  fetchImpl = fetch,
  wranglerToml = readFileSync(DEFAULT_WRANGLER_PATH, 'utf8'),
  log = (message) => process.stdout.write(`${message}\n`),
} = {}) {
  const payload = decodePayload(env.PRIVATE_POST_IMPORT_GZIP_BASE64);
  const { databaseId, adminEmail } = readConfig(wranglerToml);
  const result = await importPrivatePost({
    payload,
    apiToken: env.CF_API_TOKEN,
    accountId: env.CF_ACCOUNT_ID,
    databaseId,
    adminEmail,
    fetchImpl,
  });

  log(`${result.status} id=${result.id}`);
  return result;
}

function requireString(value, fieldName, maxLength) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new ImportError(`Import payload ${fieldName} is required.`);
  }

  if (value.length > maxLength) {
    throw new ImportError(`Import payload ${fieldName} is too long.`);
  }

  return value;
}

function extractTomlString(toml, key) {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = toml.match(new RegExp(`^\\s*${escapedKey}\\s*=\\s*(['"])(.*?)\\1\\s*$`, 'm'));
  return match?.[2] ?? '';
}

async function fetchStoredPost({ endpoint, apiToken, fetchImpl, slug }) {
  const result = await d1Query({
    endpoint,
    apiToken,
    fetchImpl,
    sql: `SELECT id, slug, title, category, description, content, author_email
FROM private_posts
WHERE slug = ?1
LIMIT 1`,
    params: [slug],
  });
  const stored = rowsFromD1Result(result)[0];

  if (!stored) {
    throw new ImportError('Imported private post could not be verified.');
  }

  return stored;
}

async function d1Query({ endpoint, apiToken, fetchImpl, sql, params }) {
  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ sql, params }),
    });
  } catch {
    throw new ImportError('Cloudflare D1 request failed.');
  }

  let body;
  try {
    body = await response.json();
  } catch {
    throw new ImportError('Cloudflare D1 returned an invalid response.');
  }

  if (!response.ok || body?.success !== true || hasFailedD1Result(body)) {
    throw new ImportError('Cloudflare D1 request was rejected.');
  }

  return body;
}

function hasFailedD1Result(body) {
  return Array.isArray(body?.result) && body.result.some((entry) => entry?.success !== true);
}

function rowsFromD1Result(body) {
  if (Array.isArray(body?.result?.[0]?.results)) {
    return body.result[0].results;
  }

  if (Array.isArray(body?.result?.results)) {
    return body.result.results;
  }

  if (Array.isArray(body?.results)) {
    return body.results;
  }

  return [];
}

function assertStoredPostMatches({ stored, payload, adminEmail }) {
  for (const field of ['slug', 'title', 'category', 'description', 'content']) {
    if (stored[field] !== payload[field]) {
      throw new ImportError('Existing private post differs; refusing to overwrite.');
    }
  }

  if (stored.author_email !== adminEmail) {
    throw new ImportError('Existing private post metadata differs; refusing to overwrite.');
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runImport().catch((error) => {
    const message = error instanceof ImportError ? error.message : 'Private post import failed.';
    process.stderr.write(`${message}\n`);
    process.exitCode = 1;
  });
}