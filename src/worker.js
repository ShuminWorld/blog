const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
};

function json(body, init = {}) {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: { ...JSON_HEADERS, ...(init.headers ?? {}) },
  });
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

function parseLimit(value, fallback = 3) {
  const limit = Number.parseInt(value ?? String(fallback), 10);
  if (!Number.isFinite(limit)) return fallback;
  return Math.min(Math.max(limit, 1), 10);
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

export default {
  async fetch(request, env) {
    const requestUrl = new URL(request.url);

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
