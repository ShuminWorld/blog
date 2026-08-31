CREATE TABLE IF NOT EXISTS private_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '회고록',
  description TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  author_email TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS private_posts_updated_at_idx
  ON private_posts (updated_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS private_posts_category_updated_at_idx
  ON private_posts (category, updated_at DESC, id DESC);
