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

    if (requestUrl.pathname === '/api/views' || requestUrl.pathname === '/api/views/popular') {
      return handleViews(request, env);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not found', { status: 404 });
  },
};
