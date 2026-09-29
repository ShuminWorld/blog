const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
};

const ACCESS_JWT_HEADER = 'Cf-Access-Jwt-Assertion';
const MAX_PRIVATE_CATEGORY_LENGTH = 80;
const MAX_PRIVATE_SLUG_LENGTH = 160;
const MAX_PRIVATE_TITLE_LENGTH = 200;
const MAX_PRIVATE_DESCRIPTION_LENGTH = 500;
const MAX_PRIVATE_CONTENT_LENGTH = 200_000;
const PRIVATE_CONTENT_FORMATS = new Set(['markdown', 'html']);
const PRIVATE_POST_SELECT =
  "id, slug, title, category, description, content, COALESCE(content_format, 'markdown') AS content_format, created_at, updated_at, author_email";
const PRIVATE_POST_LIST_SELECT =
  "id, slug, title, category, description, COALESCE(content_format, 'markdown') AS content_format, created_at, updated_at, author_email";
const DEFAULT_PRIVATE_CATEGORY = '회고록';

function json(body, init = {}) {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: { ...JSON_HEADERS, ...(init.headers ?? {}) },
  });
}

function unauthorized() {
  return json({ error: 'Unauthorized' }, { status: 401 });
}

function normalizePostPath(value) {
  if (!value || value.length > 300) return null;

  let pathname;
  try {
    pathname = new URL(value, 'https://blog.local').pathname;
  } catch {
    return null;
  }

  pathname = pathname.replace(/\/+$/, '');
  if (!pathname.startsWith('/posts/')) return null;

  return pathname;
}

function parseLimit(value, fallback = 3, max = 10) {
  const limit = Number.parseInt(value ?? String(fallback), 10);
  if (!Number.isFinite(limit)) return fallback;
  return Math.min(Math.max(limit, 1), max);
}

async function readCount(kv, key) {
  const stored = await kv.get(key);
  const count = Number.parseInt(stored ?? '0', 10);
  return Number.isFinite(count) && count > 0 ? count : 0;
}

function todayInSiteTimeZone() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function normalizeVisitorDay(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return todayInSiteTimeZone();
  return value;
}

function normalizeSessionToken(value) {
  if (typeof value !== 'string') return null;

  const token = value.trim();
  if (token.length < 16 || token.length > 200) return null;

  return token;
}

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function base64UrlDecode(value) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');

  if (typeof atob === 'function') {
    const binary = atob(padded);
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  }

  return Uint8Array.from(Buffer.from(padded, 'base64'));
}

function decodeJwtPart(value) {
  return JSON.parse(new TextDecoder().decode(base64UrlDecode(value)));
}

function timingSafeEqual(a, b) {
  const left = new TextEncoder().encode(String(a).trim().toLowerCase());
  const right = new TextEncoder().encode(String(b).trim().toLowerCase());
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);

  for (let index = 0; index < length; index += 1) {
    diff |= (left[index] ?? 0) ^ (right[index] ?? 0);
  }

  return diff === 0;
}

function requiredPrivateEnv(env) {
  const issuer = String(env.CF_ACCESS_ISSUER ?? '').replace(/\/+$/, '');
  const audience = String(env.CF_ACCESS_AUD ?? '').trim();
  const adminEmail = String(env.ADMIN_EMAIL ?? '')
    .trim()
    .toLowerCase();

  if (!env.PRIVATE_POSTS_DB || !issuer || !audience || !adminEmail) return null;

  return { issuer, audience, adminEmail };
}

async function getAccessJwks(issuer) {
  const response = await fetch(`${issuer}/cdn-cgi/access/certs`, {
    headers: { accept: 'application/json' },
  });

  if (!response.ok) throw new Error('Unable to load Cloudflare Access certificates.');

  const jwks = await response.json();
  if (!Array.isArray(jwks.keys)) throw new Error('Invalid Cloudflare Access JWKS response.');

  return jwks.keys;
}

async function verifyAccessJwt(request, env) {
  const config = requiredPrivateEnv(env);
  if (!config) return null;

  const jwt = request.headers.get(ACCESS_JWT_HEADER);
  if (!jwt) return null;

  const parts = jwt.split('.');
  if (parts.length !== 3) return null;

  let header;
  let payload;
  try {
    header = decodeJwtPart(parts[0]);
    payload = decodeJwtPart(parts[1]);
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || !header.kid) return null;

  try {
    const keys = await getAccessJwks(config.issuer);
    const jwk = keys.find((key) => key.kid === header.kid && key.kty === 'RSA');
    if (!jwk) return null;

    const key = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const signed = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const signature = base64UrlDecode(parts[2]);
    const verified = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, signed);
    if (!verified) return null;
  } catch {
    return null;
  }

  const now = Math.floor(Date.now() / 1000);
  const audience = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';

  if (String(payload.iss ?? '').replace(/\/+$/, '') !== config.issuer) return null;
  if (!audience.includes(config.audience)) return null;
  if (typeof payload.exp !== 'number' || payload.exp <= now) return null;
  if (typeof payload.nbf === 'number' && payload.nbf > now + 60) return null;
  if (!email || !timingSafeEqual(email, config.adminEmail)) return null;

  return { email };
}

function normalizePrivateCategory(value) {
  if (typeof value !== 'string') return DEFAULT_PRIVATE_CATEGORY;

  const category = value.trim().replace(/\s+/g, ' ');
  if (!category) return DEFAULT_PRIVATE_CATEGORY;
  if (category.length > MAX_PRIVATE_CATEGORY_LENGTH) return null;

  return category;
}

function normalizePrivateText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizePrivateContentFormat(value) {
  if (value === undefined) return 'markdown';
  if (typeof value !== 'string') return null;

  const contentFormat = value.trim().toLowerCase();
  return PRIVATE_CONTENT_FORMATS.has(contentFormat) ? contentFormat : null;
}

function validatePrivatePostInput(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { error: 'Invalid request body' };
  }

  const slug = normalizePrivateText(value.slug).toLowerCase();
  const title = normalizePrivateText(value.title);
  const category = normalizePrivateCategory(value.category);
  const description = normalizePrivateText(value.description);
  const content = normalizePrivateText(value.content);
  const contentFormat = normalizePrivateContentFormat(value.contentFormat);

  if (
    !slug ||
    slug.length > MAX_PRIVATE_SLUG_LENGTH ||
    !/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug)
  ) {
    return { error: 'Slug must contain only letters, numbers, and single hyphens' };
  }
  if (!title || title.length > MAX_PRIVATE_TITLE_LENGTH) {
    return { error: `Title must be between 1 and ${MAX_PRIVATE_TITLE_LENGTH} characters` };
  }
  if (category === null) return { error: 'Invalid category' };
  if (description.length > MAX_PRIVATE_DESCRIPTION_LENGTH) {
    return { error: `Description must be at most ${MAX_PRIVATE_DESCRIPTION_LENGTH} characters` };
  }
  if (!content || content.length > MAX_PRIVATE_CONTENT_LENGTH) {
    return { error: `Content must be between 1 and ${MAX_PRIVATE_CONTENT_LENGTH} characters` };
  }

  if (contentFormat !== 'markdown') return { error: 'Content format must be markdown' };

  return { post: { slug, title, category, description, content, contentFormat } };
}

function privatePostPublicShape(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category ?? DEFAULT_PRIVATE_CATEGORY,
    description: row.description,
    content: row.content,
    contentFormat: row.content_format ?? 'markdown',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    authorEmail: row.author_email,
  };
}

function privatePostListShape(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category ?? DEFAULT_PRIVATE_CATEGORY,
    description: row.description,
    contentFormat: row.content_format ?? 'markdown',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    authorEmail: row.author_email,
  };
}

async function listPrivatePosts(request, env) {
  if (request.method !== 'GET') {
    return json({ error: 'Method not allowed' }, { status: 405, headers: { allow: 'GET' } });
  }

  const requestUrl = new URL(request.url);
  const limit = parseLimit(requestUrl.searchParams.get('limit'), 50, 100);
  const category = requestUrl.searchParams.has('category')
    ? normalizePrivateCategory(requestUrl.searchParams.get('category'))
    : undefined;
  if (category === null) return json({ error: 'Invalid category' }, { status: 400 });

  const rows = category
    ? await env.PRIVATE_POSTS_DB.prepare(
        `SELECT ${PRIVATE_POST_LIST_SELECT}
         FROM private_posts
         WHERE category = ?
         ORDER BY updated_at DESC, id DESC
         LIMIT ?`
      )
        .bind(category, limit)
        .all()
    : await env.PRIVATE_POSTS_DB.prepare(
        `SELECT ${PRIVATE_POST_LIST_SELECT}
         FROM private_posts
         ORDER BY updated_at DESC, id DESC
         LIMIT ?`
      )
        .bind(limit)
        .all();

  return json({ posts: (rows.results ?? []).map(privatePostListShape) });
}

async function readPrivatePost(env, id) {
  return env.PRIVATE_POSTS_DB.prepare(
    `SELECT ${PRIVATE_POST_SELECT}
     FROM private_posts
     WHERE id = ?`
  )
    .bind(id)
    .first();
}

async function createPrivatePost(request, env, authorEmail) {
  const requestUrl = new URL(request.url);
  const origin = request.headers.get('origin');
  if (origin !== requestUrl.origin) return json({ error: 'Invalid origin' }, { status: 403 });

  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    return json({ error: 'Content-Type must be application/json' }, { status: 415 });
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const validated = validatePrivatePostInput(payload);
  if (!validated.post) return json({ error: validated.error }, { status: 400 });
  const post = validated.post;

  let result;
  try {
    result = await env.PRIVATE_POSTS_DB.prepare(
      `INSERT INTO private_posts (slug, title, category, description, content, content_format, author_email)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        post.slug,
        post.title,
        post.category,
        post.description,
        post.content,
        post.contentFormat,
        authorEmail
      )
      .run();
  } catch (error) {
    if (String(error?.message ?? error).includes('UNIQUE constraint failed')) {
      return json({ error: 'Slug already exists' }, { status: 409 });
    }
    throw error;
  }

  const id = result.meta?.last_row_id;
  const created = id ? await readPrivatePost(env, id) : null;
  if (!created) return json({ error: 'Unable to read the created post' }, { status: 500 });

  return json(
    { post: privatePostPublicShape(created) },
    { status: 201, headers: { location: `/api/private/posts/${created.id}` } }
  );
}

function parsePrivatePostId(pathname) {
  const match = pathname.match(/^\/api\/private\/posts\/(\d+)$/);
  return match ? Number.parseInt(match[1], 10) : null;
}

async function handlePrivatePosts(request, env) {
  const identity = await verifyAccessJwt(request, env);
  if (!identity) return unauthorized();

  const requestUrl = new URL(request.url);

  if (requestUrl.pathname === '/api/private/posts') {
    if (request.method === 'POST') {
      return createPrivatePost(request, env, identity.email);
    }
    return listPrivatePosts(request, env);
  }

  const id = parsePrivatePostId(requestUrl.pathname);
  if (!id) return json({ error: 'Not found' }, { status: 404 });

  if (request.method !== 'GET') {
    return json({ error: 'Method not allowed' }, { status: 405, headers: { allow: 'GET' } });
  }

  const post = await readPrivatePost(env, id);
  if (!post) return json({ error: 'Private post not found' }, { status: 404 });
  return json({ post: privatePostPublicShape(post) });
}

async function handlePostView(request, env) {
  if (request.method !== 'GET' && request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, { status: 405, headers: { allow: 'GET, POST' } });
  }

  const requestUrl = new URL(request.url);
  const path = normalizePostPath(requestUrl.searchParams.get('path'));
  if (!path) return json({ error: 'Invalid post path' }, { status: 400 });

  const key = `views:${path}`;
  let count = await readCount(env.BLOG_VIEWS, key);

  if (request.method === 'POST') {
    count += 1;
    await env.BLOG_VIEWS.put(key, String(count));
  }

  return json({ path, count });
}

async function handleVisitorStats(request, env) {
  if (!env.BLOG_VIEWS) {
    return json({ error: 'Visitor counter storage is not configured.' }, { status: 501 });
  }

  if (request.method !== 'GET' && request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, { status: 405, headers: { allow: 'GET, POST' } });
  }

  let day = todayInSiteTimeZone();

  if (request.method === 'POST') {
    let payload;
    try {
      payload = await request.json();
    } catch {
      return json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const sessionToken = normalizeSessionToken(payload?.sessionToken);
    if (!sessionToken) return json({ error: 'Invalid session token' }, { status: 400 });

    day = normalizeVisitorDay(payload?.day);
    const visitorHash = await sha256(day + ':' + sessionToken);
    const seenKey = 'visitors:seen:' + day + ':' + visitorHash;
    const alreadySeen = await env.BLOG_VIEWS.get(seenKey);

    if (!alreadySeen) {
      const todayKey = 'visitors:day:' + day;
      const totalKey = 'visitors:total';
      const [todayCount, totalCount] = await Promise.all([
        readCount(env.BLOG_VIEWS, todayKey),
        readCount(env.BLOG_VIEWS, totalKey),
      ]);

      await Promise.all([
        env.BLOG_VIEWS.put(seenKey, '1', { expirationTtl: 60 * 60 * 24 * 8 }),
        env.BLOG_VIEWS.put(todayKey, String(todayCount + 1)),
        env.BLOG_VIEWS.put(totalKey, String(totalCount + 1)),
      ]);
    }
  }

  const [today, total] = await Promise.all([
    readCount(env.BLOG_VIEWS, 'visitors:day:' + day),
    readCount(env.BLOG_VIEWS, 'visitors:total'),
  ]);

  return json({ day, today, total });
}

async function handlePopularViews(request, env) {
  if (request.method !== 'GET') {
    return json({ error: 'Method not allowed' }, { status: 405, headers: { allow: 'GET' } });
  }

  const requestUrl = new URL(request.url);
  const limit = parseLimit(requestUrl.searchParams.get('limit'));
  const listed = await env.BLOG_VIEWS.list({ prefix: 'views:/posts/' });

  const posts = await Promise.all(
    listed.keys.map(async ({ name }) => {
      const count = await readCount(env.BLOG_VIEWS, name);
      return { path: name.replace(/^views:/, ''), count };
    })
  );

  return json({
    posts: posts
      .filter((post) => post.count > 0)
      .sort((a, b) => b.count - a.count || a.path.localeCompare(b.path))
      .slice(0, limit),
  });
}

async function handleViews(request, env) {
  if (!env.BLOG_VIEWS) {
    return json({ error: 'View counter storage is not configured.' }, { status: 501 });
  }

  const requestUrl = new URL(request.url);
  if (requestUrl.pathname === '/api/views/popular') {
    return handlePopularViews(request, env);
  }

  return handlePostView(request, env);
}

const worker = {
  async fetch(request, env) {
    const requestUrl = new URL(request.url);

    if (requestUrl.pathname.startsWith('/api/private/')) {
      return handlePrivatePosts(request, env);
    }

    if (requestUrl.pathname === '/api/visitors') {
      return handleVisitorStats(request, env);
    }

    if (requestUrl.pathname === '/api/views' || requestUrl.pathname === '/api/views/popular') {
      return handleViews(request, env);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not found', { status: 404 });
  },
};

export { handlePrivatePosts, normalizePrivateCategory, requiredPrivateEnv, verifyAccessJwt };

export default worker;
