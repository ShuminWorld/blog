ALTER TABLE private_posts
  ADD COLUMN content_format TEXT NOT NULL DEFAULT 'markdown'
    CHECK (content_format IN ('markdown', 'html'));
