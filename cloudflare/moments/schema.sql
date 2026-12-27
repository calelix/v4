CREATE TABLE IF NOT EXISTS posts (
  key TEXT PRIMARY KEY NOT NULL,
  published_at TEXT NOT NULL,
  content TEXT NOT NULL,
  etag TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS posts_published_at_key ON posts (published_at DESC, key DESC);

CREATE TABLE IF NOT EXISTS photos (
  key TEXT PRIMARY KEY NOT NULL,
  post_key TEXT NOT NULL REFERENCES posts (key) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  etag TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS photos_position ON photos (post_key, position);
