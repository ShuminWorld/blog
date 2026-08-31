import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { afterEach, test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import {
  handlePrivatePosts,
  normalizePrivateCategory,
  requiredPrivateEnv,
} from '../../src/worker.js';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function base64UrlEncodeBytes(bytes) {
  return Buffer.from(bytes)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlEncodeJson(value) {
  return base64UrlEncodeBytes(new TextEncoder().encode(JSON.stringify(value)));
}

async function createAccessJwt({ issuer, audience, email, expiresIn = 300 }) {
  const { privateKey, publicKey } = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );

  const kid = 'test-key';
  const jwk = await crypto.subtle.exportKey('jwk', publicKey);
  jwk.kid = kid;
  jwk.alg = 'RS256';
  jwk.use = 'sig';

  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncodeJson({ alg: 'RS256', typ: 'JWT', kid });
  const payload = base64UrlEncodeJson({
    iss: issuer,
    aud: [audience],
    email,
    iat: now,
    nbf: now - 10,
    exp: now + expiresIn,
  });
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    privateKey,
    new TextEncoder().encode(`${header}.${payload}`)
  );

  return {
    jwt: `${header}.${payload}.${base64UrlEncodeBytes(new Uint8Array(signature))}`,
    jwk,
  };
}

function createListDbMock() {
  const calls = [];
  return {
    calls,
    prepare(sql) {
      calls.push(sql);
      return {
        bind() {
          return {
            async all() {
              return {
                results: [
                  {
                    id: 1,
                    slug: 'private-note',
                    title: 'Private Note',
                    category: 'Memo',
                    description: 'D1 stored post',
                    created_at: '2026-08-31T00:00:00.000Z',
                    updated_at: '2026-08-31T00:00:00.000Z',
                    author_email: 'admin@example.com',
                  },
                ],
              };
            },
          };
        },
      };
    },
  };
}

test('requiredPrivateEnv fails closed when private admin settings are missing', () => {
  assert.equal(requiredPrivateEnv({}), null);
  assert.equal(
    requiredPrivateEnv({
      PRIVATE_POSTS_DB: {},
      CF_ACCESS_ISSUER: 'https://team.cloudflareaccess.com',
      CF_ACCESS_AUD: 'aud',
    }),
    null
  );
});

test('private post category normalization supports read filters', () => {
  assert.equal(normalizePrivateCategory('  Paper   Review  '), 'Paper Review');
  assert.equal(normalizePrivateCategory(''), '회고록');
});

test('private API rejects requests before D1 access when Access config is incomplete', async () => {
  let prepared = false;
  const response = await handlePrivatePosts(new Request('https://example.com/api/private/posts'), {
    PRIVATE_POSTS_DB: {
      prepare() {
        prepared = true;
      },
    },
  });

  assert.equal(response.status, 401);
  assert.equal(prepared, false);
});

test('private API verifies Access JWT issuer, audience, signature, and admin email', async () => {
  const issuer = 'https://team.cloudflareaccess.com';
  const audience = 'access-audience-tag';
  const adminEmail = 'admin@example.com';
  const { jwt, jwk } = await createAccessJwt({ issuer, audience, email: adminEmail });
  const db = createListDbMock();

  globalThis.fetch = async (url) => {
    assert.equal(url, `${issuer}/cdn-cgi/access/certs`);
    return Response.json({ keys: [jwk] });
  };

  const response = await handlePrivatePosts(
    new Request('https://example.com/api/private/posts', {
      headers: { 'Cf-Access-Jwt-Assertion': jwt },
    }),
    {
      PRIVATE_POSTS_DB: db,
      CF_ACCESS_ISSUER: issuer,
      CF_ACCESS_AUD: audience,
      ADMIN_EMAIL: adminEmail,
    }
  );
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.posts.length, 1);
  assert.equal(payload.posts[0].slug, 'private-note');
  assert.equal(payload.posts[0].category, 'Memo');
  assert.equal(db.calls.length, 1);
});

test('private API rejects authenticated write methods without accessing D1', async () => {
  const issuer = 'https://team.cloudflareaccess.com';
  const audience = 'access-audience-tag';
  const adminEmail = 'admin@example.com';
  const { jwt, jwk } = await createAccessJwt({ issuer, audience, email: adminEmail });
  const db = createListDbMock();

  globalThis.fetch = async () => Response.json({ keys: [jwk] });

  for (const [path, method] of [
    ['/api/private/posts', 'POST'],
    ['/api/private/posts/1', 'PUT'],
    ['/api/private/posts/1', 'DELETE'],
  ]) {
    const response = await handlePrivatePosts(
      new Request(`https://example.com${path}`, {
        method,
        headers: { 'Cf-Access-Jwt-Assertion': jwt },
      }),
      {
        PRIVATE_POSTS_DB: db,
        CF_ACCESS_ISSUER: issuer,
        CF_ACCESS_AUD: audience,
        ADMIN_EMAIL: adminEmail,
      }
    );

    assert.equal(response.status, 405);
    assert.equal(response.headers.get('allow'), 'GET');
  }

  assert.equal(db.calls.length, 0);
});

test('private API rejects a valid Access JWT for a non-admin email', async () => {
  const issuer = 'https://team.cloudflareaccess.com';
  const audience = 'access-audience-tag';
  const { jwt, jwk } = await createAccessJwt({
    issuer,
    audience,
    email: 'other@example.com',
  });
  const db = createListDbMock();

  globalThis.fetch = async () => Response.json({ keys: [jwk] });

  const response = await handlePrivatePosts(
    new Request('https://example.com/api/private/posts', {
      headers: { 'Cf-Access-Jwt-Assertion': jwt },
    }),
    {
      PRIVATE_POSTS_DB: db,
      CF_ACCESS_ISSUER: issuer,
      CF_ACCESS_AUD: audience,
      ADMIN_EMAIL: 'admin@example.com',
    }
  );

  assert.equal(response.status, 401);
  assert.equal(db.calls.length, 0);
});

test('private API fails closed when Access JWKS cannot be loaded', async () => {
  const issuer = 'https://team.cloudflareaccess.com';
  const audience = 'access-audience-tag';
  const { jwt } = await createAccessJwt({
    issuer,
    audience,
    email: 'admin@example.com',
  });
  const db = createListDbMock();

  globalThis.fetch = async () => new Response('unavailable', { status: 503 });

  const response = await handlePrivatePosts(
    new Request('https://example.com/api/private/posts', {
      headers: { 'Cf-Access-Jwt-Assertion': jwt },
    }),
    {
      PRIVATE_POSTS_DB: db,
      CF_ACCESS_ISSUER: issuer,
      CF_ACCESS_AUD: audience,
      ADMIN_EMAIL: 'admin@example.com',
    }
  );

  assert.equal(response.status, 401);
  assert.equal(db.calls.length, 0);
});

test('private post migrations seed memoir and real estate examples without duplicates', async () => {
  const schema = await readFile(
    new URL('../../migrations/0001_private_posts.sql', import.meta.url),
    'utf8'
  );
  const examples = await readFile(
    new URL('../../migrations/0002_example_private_posts.sql', import.meta.url),
    'utf8'
  );
  const db = new DatabaseSync(':memory:');

  try {
    db.exec(schema);
    db.exec(examples);
    db.exec(examples);

    const posts = db
      .prepare('SELECT slug, category FROM private_posts ORDER BY slug')
      .all()
      .map(({ slug, category }) => ({ slug, category }));

    assert.deepEqual(posts, [
      { slug: 'example-real-estate-home-search-criteria', category: '부동산' },
      { slug: 'example-retrospective-blog-renewal', category: '회고록' },
    ]);
  } finally {
    db.close();
  }
});
