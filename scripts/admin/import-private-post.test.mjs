import assert from 'node:assert/strict';
import test from 'node:test';
import { gzipSync } from 'node:zlib';

import {
  ImportError,
  decodePayload,
  importPrivatePost,
  readConfig,
  runImport,
  validatePayload,
} from './import-private-post.mjs';

const payload = Object.freeze({
  slug: 'private-note',
  title: 'Private note',
  category: 'Journal',
  description: 'Short private note.',
  content: '# Private\n\nA quiet draft.',
});

const config = 'database_id = "db-123"\nADMIN_EMAIL = "owner@example.com"\n';

test('importPrivatePost uses bound params and verifies inserted content', async () => {
  const calls = [];
  const fetchImpl = async (_url, init) => {
    calls.push(JSON.parse(init.body));
    if (calls.length === 1) {
      return d1Response([{ id: 42 }]);
    }

    return d1Response([{ id: 42, ...payload, author_email: 'owner@example.com' }]);
  };

  const result = await importPrivatePost({
    payload,
    apiToken: 'token',
    accountId: 'account',
    databaseId: 'db-123',
    adminEmail: 'owner@example.com',
    fetchImpl,
  });

  assert.deepEqual(result, { id: 42, status: 'imported' });
  assert.equal(calls[0].sql.includes(payload.content), false);
  assert.equal(calls[0].sql.includes(payload.slug), false);
  assert.deepEqual(calls[0].params, [
    payload.slug,
    payload.title,
    payload.category,
    payload.description,
    payload.content,
    'markdown',
    'owner@example.com',
  ]);
  assert.deepEqual(calls[1].params, [payload.slug]);
});

test('importPrivatePost treats an identical existing row as idempotent success', async () => {
  let count = 0;
  const fetchImpl = async () => {
    count += 1;
    return count === 1
      ? d1Response([])
      : d1Response([{ id: 7, ...payload, author_email: 'owner@example.com' }]);
  };

  const result = await importPrivatePost({
    payload,
    apiToken: 'token',
    accountId: 'account',
    databaseId: 'db-123',
    adminEmail: 'owner@example.com',
    fetchImpl,
  });

  assert.deepEqual(result, { id: 7, status: 'verified' });
});


test('validatePayload defaults to markdown content format', () => {
  assert.equal(validatePayload(payload).contentFormat, 'markdown');
});

test('importPrivatePost imports HTML content with explicit private content format', async () => {
  const htmlPayload = {
    ...payload,
    content: '<article><h1>Private</h1></article>',
    contentFormat: 'html',
  };
  const calls = [];
  const fetchImpl = async (_url, init) => {
    calls.push(JSON.parse(init.body));
    return calls.length === 1
      ? d1Response([{ id: 44 }])
      : d1Response([
          {
            id: 44,
            ...htmlPayload,
            content_format: 'html',
            author_email: 'owner@example.com',
          },
        ]);
  };

  const result = await importPrivatePost({
    payload: htmlPayload,
    apiToken: 'token',
    accountId: 'account',
    databaseId: 'db-123',
    adminEmail: 'owner@example.com',
    fetchImpl,
  });

  assert.deepEqual(result, { id: 44, status: 'imported' });
  assert.equal(calls[0].params[5], 'html');
});

test('importPrivatePost updates only when expected content hash matches existing content', async () => {
  const existingContent = '# Old private draft';
  const expectedContentSha256 = await sha256(existingContent);
  const nextPayload = {
    ...payload,
    content: '<article><h1>New private draft</h1></article>',
    contentFormat: 'html',
    expectedContentSha256,
  };
  const calls = [];
  const fetchImpl = async (_url, init) => {
    const call = JSON.parse(init.body);
    calls.push(call);
    if (calls.length === 1) {
      return d1Response([
        {
          id: 7,
          ...payload,
          content: existingContent,
          content_format: 'markdown',
          author_email: 'owner@example.com',
        },
      ]);
    }
    if (calls.length === 2) return d1Response([{ id: 7 }]);
    return d1Response([
      {
        id: 7,
        ...nextPayload,
        content_format: 'html',
        author_email: 'owner@example.com',
      },
    ]);
  };

  const result = await importPrivatePost({
    payload: nextPayload,
    apiToken: 'token',
    accountId: 'account',
    databaseId: 'db-123',
    adminEmail: 'owner@example.com',
    fetchImpl,
  });

  assert.deepEqual(result, { id: 7, status: 'updated' });
  assert.match(calls[1].sql, /UPDATE private_posts/);
  assert.deepEqual(calls[1].params, [
    nextPayload.title,
    nextPayload.category,
    nextPayload.description,
    nextPayload.content,
    'html',
    7,
    existingContent,
    'markdown',
    'owner@example.com',
  ]);
});

test('importPrivatePost leaves mismatched CAS content unchanged', async () => {
  const calls = [];
  const fetchImpl = async (_url, init) => {
    const call = JSON.parse(init.body);
    calls.push(call);
    return d1Response([
      {
        id: 7,
        ...payload,
        content: '# Unexpected existing draft',
        content_format: 'markdown',
        author_email: 'owner@example.com',
      },
    ]);
  };

  await assert.rejects(
    () =>
      importPrivatePost({
        payload: {
          ...payload,
          content: '<article>New</article>',
          contentFormat: 'html',
          expectedContentSha256: '0'.repeat(64),
        },
        apiToken: 'token',
        accountId: 'account',
        databaseId: 'db-123',
        adminEmail: 'owner@example.com',
        fetchImpl,
      }),
    /content hash differs/,
  );

  assert.equal(calls.length, 1);
  assert.equal(calls.some((call) => /UPDATE private_posts/.test(call.sql)), false);
});

test('importPrivatePost refuses to overwrite an existing different row', async () => {
  let count = 0;
  const fetchImpl = async () => {
    count += 1;
    return count === 1
      ? d1Response([])
      : d1Response([
          {
            id: 7,
            ...payload,
            content: 'different',
            author_email: 'owner@example.com',
          },
        ]);
  };

  await assert.rejects(
    () =>
      importPrivatePost({
        payload,
        apiToken: 'token',
        accountId: 'account',
        databaseId: 'db-123',
        adminEmail: 'owner@example.com',
        fetchImpl,
      }),
    /refusing to overwrite/,
  );
});

test('runImport sanitizes unauthorized API failures and logs no payload data', async () => {
  const logs = [];
  const errors = [];
  const encoded = gzipSync(JSON.stringify(payload)).toString('base64');
  const fetchImpl = async () => ({
    ok: false,
    json: async () => ({
      success: false,
      errors: [{ message: `Unauthorized for ${payload.content} with token secret-token` }],
    }),
  });

  await assert.rejects(
    () =>
      runImport({
        env: {
          PRIVATE_POST_IMPORT_GZIP_BASE64: encoded,
          CF_API_TOKEN: 'secret-token',
          CF_ACCOUNT_ID: 'account',
        },
        fetchImpl,
        wranglerToml: config,
        log: (value) => logs.push(value),
      }),
    (error) => {
      errors.push(error.message);
      return error instanceof ImportError && error.message === 'Cloudflare D1 request was rejected.';
    },
  );

  assert.equal([...logs, ...errors].join('\n').includes(payload.content), false);
  assert.equal([...logs, ...errors].join('\n').includes('secret-token'), false);
});

test('decodePayload and validatePayload reject invalid payloads', () => {
  assert.throws(() => decodePayload('not gzip'), /could not be decoded/);
  assert.throws(() => validatePayload({ ...payload, slug: 'Bad-Slug' }), /slug is invalid/);
  assert.throws(() => validatePayload({ ...payload, contentFormat: 'javascript' }), /contentFormat is invalid/);
  assert.throws(
    () => validatePayload({ ...payload, expectedContentSha256: 'abc' }),
    /expectedContentSha256 is invalid/,
  );
  assert.throws(
    () => validatePayload({ ...payload, content: 'x'.repeat(200_001) }),
    /content is too long/,
  );
});

test('readConfig loads nonsecret import settings from wrangler.toml', () => {
  assert.deepEqual(readConfig(config), {
    databaseId: 'db-123',
    adminEmail: 'owner@example.com',
  });
});

function d1Response(results) {
  return {
    ok: true,
    json: async () => ({
      success: true,
      result: [
        {
          success: true,
          results,
        },
      ],
    }),
  };
}
async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
