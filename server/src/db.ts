import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });

export const db = new Database(config.databasePath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS feeds (
    id             TEXT PRIMARY KEY,
    title          TEXT NOT NULL,
    xml_url        TEXT NOT NULL UNIQUE,
    html_url       TEXT,
    category       TEXT NOT NULL DEFAULT 'Uncategorized',
    sort_order     INTEGER NOT NULL DEFAULT 0,
    last_fetched_at INTEGER,
    last_error     TEXT
  );

  CREATE TABLE IF NOT EXISTS articles (
    id           TEXT PRIMARY KEY,
    feed_id      TEXT NOT NULL REFERENCES feeds(id) ON DELETE CASCADE,
    guid         TEXT,
    title        TEXT NOT NULL,
    link         TEXT,
    author       TEXT,
    summary      TEXT,
    content      TEXT,
    thumbnail    TEXT,
    published_at INTEGER,
    fetched_at   INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_articles_feed ON articles(feed_id);
  CREATE INDEX IF NOT EXISTS idx_articles_published ON articles(published_at);

  -- Read state is kept separate so pruning the article cache never loses the
  -- record of what you've already read.
  CREATE TABLE IF NOT EXISTS read_state (
    article_id TEXT PRIMARY KEY,
    read       INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  );

  -- Briefings the user chose to keep. The article cache is pruned on a TTL, so a
  -- saved briefing stores its own text and the titles it was built from rather
  -- than pointing at rows that will disappear.
  CREATE TABLE IF NOT EXISTS briefings (
    id          TEXT PRIMARY KEY,
    title       TEXT NOT NULL,
    scope_label TEXT NOT NULL,
    prompt      TEXT NOT NULL,
    body        TEXT NOT NULL,
    model       TEXT NOT NULL,
    sources     TEXT NOT NULL DEFAULT '[]',
    created_at  INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_briefings_created ON briefings(created_at);
`);

// Lightweight migration: add columns introduced after the initial schema so
// existing caches upgrade in place (CREATE TABLE IF NOT EXISTS won't add them).
function addColumnIfMissing(table: string, column: string, definition: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}
addColumnIfMissing('feeds', 'kind', "TEXT NOT NULL DEFAULT 'rss'");
addColumnIfMissing('feeds', 'query', 'TEXT');
addColumnIfMissing('feeds', 'region', "TEXT NOT NULL DEFAULT 'US'");
addColumnIfMissing('feeds', 'freshness', "TEXT NOT NULL DEFAULT ''");
// Consecutive failed refreshes — the UI only flags a feed once this crosses a
// threshold, so a single transient network/TLS blip doesn't light everything up.
addColumnIfMissing('feeds', 'error_count', 'INTEGER NOT NULL DEFAULT 0');
db.exec("CREATE INDEX IF NOT EXISTS idx_feeds_kind ON feeds(kind)");

// Full-text extraction cache: when a feed only gives a summary, the full
// article is fetched from its link and stored here (separate from `content` so
// feed refreshes never overwrite it). full_fetched: 0 = not attempted, 1 = done.
addColumnIfMissing('articles', 'full_content', 'TEXT');
addColumnIfMissing('articles', 'full_fetched', 'INTEGER NOT NULL DEFAULT 0');

export function isFeedsEmpty(): boolean {
  const row = db.prepare('SELECT COUNT(*) AS n FROM feeds').get() as {
    n: number;
  };
  return row.n === 0;
}
