import crypto from 'node:crypto';
import fs from 'node:fs';
import Parser from 'rss-parser';
import { config } from './config.js';
import { db, isFeedsEmpty } from './db.js';
import { buildGoogleNewsUrl, normalizeFreshness } from './alerts.js';
import { feedIdForUrl, parseOpml } from './opml.js';
import type {
  Article,
  CategoryNode,
  Feed,
  FeedNode,
  AlertNode,
} from './types.js';

const parser: Parser = new Parser({
  timeout: 15000,
  headers: { 'User-Agent': 'ExecutiveBriefing/0.1 (Culture Amp) RSS client' },
  customFields: {
    item: [
      ['media:content', 'mediaContent', { keepArray: true }],
      ['media:thumbnail', 'mediaThumbnail', { keepArray: true }],
      ['content:encoded', 'contentEncoded'],
      ['dc:creator', 'creator'],
    ],
  },
});

// ---------------------------------------------------------------------------
// Row mappers
// ---------------------------------------------------------------------------

function rowToFeed(r: any): Feed {
  return {
    id: r.id,
    title: r.title,
    xmlUrl: r.xml_url,
    htmlUrl: r.html_url,
    category: r.category,
    sortOrder: r.sort_order,
    lastFetchedAt: r.last_fetched_at,
    lastError: r.last_error,
    errorCount: r.error_count ?? 0,
    kind: (r.kind ?? 'rss') as Feed['kind'],
    query: r.query ?? null,
    region: r.region ?? 'US',
    freshness: r.freshness ?? '',
  };
}

// Below this many characters of visible text, a feed entry is treated as a
// summary worth trying to expand from its link.
const SUMMARY_TEXT_THRESHOLD = 1600;

// Only surface a feed error in the navigation once it has failed this many
// refreshes in a row, so a single transient failure (a network blip, a proxy
// TLS hiccup) doesn't flag a feed that's actually fine.
const FAIL_THRESHOLD = 3;

export function textLength(html: string | null | undefined): number {
  if (!html) return 0;
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().length;
}

function rowToArticle(r: any): Article {
  // Prefer the fetched full text when we have it; otherwise the feed's content.
  const full = typeof r.full_content === 'string' ? r.full_content.trim() : '';
  const content = full || r.content;
  const fullFetched = !!r.full_fetched;
  return {
    id: r.id,
    feedId: r.feed_id,
    feedTitle: r.feed_title,
    category: r.category,
    guid: r.guid,
    title: r.title,
    link: r.link,
    author: r.author,
    summary: r.summary,
    content,
    thumbnail: r.thumbnail,
    publishedAt: r.published_at,
    fetchedAt: r.fetched_at,
    read: !!r.read,
    fullFetched,
    // Only flag as summary-only if we haven't already tried, there's a link to
    // fetch, and the content we have is thin.
    summaryOnly:
      !fullFetched && !!r.link && textLength(content) < SUMMARY_TEXT_THRESHOLD,
  };
}

// Cache the extracted full article (or mark the attempt as done on failure so
// we don't retry automatically).
export function setFullContent(id: string, content: string | null): void {
  db.prepare(
    'UPDATE articles SET full_content = ?, full_fetched = 1 WHERE id = ?',
  ).run(content, id);
}

// ---------------------------------------------------------------------------
// Feed CRUD
// ---------------------------------------------------------------------------

export function listFeeds(): Feed[] {
  return db
    .prepare('SELECT * FROM feeds ORDER BY category, sort_order, title')
    .all()
    .map(rowToFeed);
}

export function getFeed(id: string): Feed | undefined {
  const row = db.prepare('SELECT * FROM feeds WHERE id = ?').get(id);
  return row ? rowToFeed(row) : undefined;
}

export function addFeed(input: {
  title?: string;
  xmlUrl: string;
  htmlUrl?: string | null;
  category?: string;
}): Feed {
  const id = feedIdForUrl(input.xmlUrl);
  const maxOrder =
    (
      db.prepare('SELECT MAX(sort_order) AS m FROM feeds').get() as {
        m: number | null;
      }
    ).m ?? 0;
  db.prepare(
    `INSERT INTO feeds (id, title, xml_url, html_url, category, sort_order)
     VALUES (@id, @title, @xmlUrl, @htmlUrl, @category, @sortOrder)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title,
       category = excluded.category,
       html_url = excluded.html_url`,
  ).run({
    id,
    title: input.title?.trim() || input.xmlUrl,
    xmlUrl: input.xmlUrl.trim(),
    htmlUrl: input.htmlUrl?.trim() || null,
    category: input.category?.trim() || 'Uncategorized',
    sortOrder: maxOrder + 1,
  });
  return getFeed(id)!;
}

export function updateFeed(
  id: string,
  patch: { title?: string; category?: string; sortOrder?: number },
): Feed | undefined {
  const feed = getFeed(id);
  if (!feed) return undefined;
  db.prepare(
    `UPDATE feeds SET
       title = @title,
       category = @category,
       sort_order = @sortOrder
     WHERE id = @id`,
  ).run({
    id,
    title: patch.title?.trim() || feed.title,
    category: patch.category?.trim() || feed.category,
    sortOrder: patch.sortOrder ?? feed.sortOrder,
  });
  return getFeed(id);
}

export function deleteFeed(id: string): void {
  db.prepare('DELETE FROM feeds WHERE id = ?').run(id);
}

// Rename a category across every feed that uses it.
export function renameCategory(from: string, to: string): void {
  db.prepare('UPDATE feeds SET category = ? WHERE category = ?').run(
    to.trim() || 'Uncategorized',
    from,
  );
}

// ---------------------------------------------------------------------------
// Alert topics — Culture Amp, competitors and keywords, tracked as Google News
// searches so they reuse the whole feed/article/briefing machinery for free.
// URL building lives in alerts.ts; this section is the storage side.
// ---------------------------------------------------------------------------

export function listAlertTopics(): Feed[] {
  return db
    .prepare("SELECT * FROM feeds WHERE kind = 'alerts' ORDER BY sort_order, title")
    .all()
    .map(rowToFeed);
}

export function addAlertTopic(input: {
  query: string;
  title?: string;
  region?: string;
  freshness?: string;
}): Feed {
  const query = input.query.trim();
  if (!query) throw new Error('query is required');
  const region = (input.region?.trim() || 'US').toUpperCase();
  const freshness = normalizeFreshness(input.freshness);
  const id = crypto.randomBytes(10).toString('hex');
  const xmlUrl = buildGoogleNewsUrl(query, region, freshness);
  const maxOrder =
    (
      db.prepare('SELECT MAX(sort_order) AS m FROM feeds').get() as {
        m: number | null;
      }
    ).m ?? 0;
  db.prepare(
    `INSERT INTO feeds
       (id, title, xml_url, html_url, category, sort_order, kind, query, region, freshness)
     VALUES
       (@id, @title, @xmlUrl, NULL, 'Alerts', @sortOrder, 'alerts', @query, @region, @freshness)`,
  ).run({
    id,
    title: input.title?.trim() || query,
    xmlUrl,
    sortOrder: maxOrder + 1,
    query,
    region,
    freshness,
  });
  return getFeed(id)!;
}

export function updateAlertTopic(
  id: string,
  patch: { query?: string; title?: string; region?: string; freshness?: string },
): Feed | undefined {
  const feed = getFeed(id);
  if (!feed || feed.kind !== 'alerts') return undefined;
  const query = (patch.query ?? feed.query ?? '').trim() || feed.query || '';
  const region = (patch.region?.trim() || feed.region).toUpperCase();
  const freshness =
    patch.freshness !== undefined ? normalizeFreshness(patch.freshness) : feed.freshness;
  const xmlUrl = buildGoogleNewsUrl(query, region, freshness);
  db.prepare(
    `UPDATE feeds SET
       title = @title,
       query = @query,
       region = @region,
       freshness = @freshness,
       xml_url = @xmlUrl
     WHERE id = @id`,
  ).run({
    id,
    title: patch.title?.trim() || feed.title,
    query,
    region,
    freshness,
    xmlUrl,
  });
  return getFeed(id);
}

// ---------------------------------------------------------------------------
// OPML seeding & import
// ---------------------------------------------------------------------------

export function seedFromOpmlIfEmpty(): void {
  if (!isFeedsEmpty()) return;
  if (!fs.existsSync(config.opmlSeedPath)) {
    console.warn(`[feeds] OPML seed not found at ${config.opmlSeedPath}`);
    return;
  }
  const xml = fs.readFileSync(config.opmlSeedPath, 'utf8');
  const parsed = parseOpml(xml);
  const insert = db.prepare(
    `INSERT OR IGNORE INTO feeds (id, title, xml_url, html_url, category, sort_order)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  const tx = db.transaction((feeds: typeof parsed) => {
    feeds.forEach((f, i) =>
      insert.run(feedIdForUrl(f.xmlUrl), f.title, f.xmlUrl, f.htmlUrl, f.category, i),
    );
  });
  tx(parsed);
  console.log(`[feeds] Seeded ${parsed.length} feeds from OPML.`);
}

// Seed the alert topics (Culture Amp, competitors, market keywords) on first
// run. Kept separate from the OPML seed because an alert is a keyword search,
// not a subscription — and because the exec team's watch list is the part most
// worth editing.
export function seedAlertsIfEmpty(): void {
  if (listAlertTopics().length > 0) return;
  if (!fs.existsSync(config.alertSeedPath)) {
    console.warn(`[alerts] Seed file not found at ${config.alertSeedPath}`);
    return;
  }
  let topics: { query: string; title?: string; region?: string; freshness?: string }[];
  try {
    topics = JSON.parse(fs.readFileSync(config.alertSeedPath, 'utf8'));
  } catch (err) {
    console.warn(`[alerts] Could not parse ${config.alertSeedPath}:`, err);
    return;
  }
  topics.forEach((t) => addAlertTopic(t));
  console.log(`[alerts] Seeded ${topics.length} alert topics.`);
}

export function importOpml(xml: string): number {
  const parsed = parseOpml(xml);
  parsed.forEach((f) =>
    addFeed({
      title: f.title,
      xmlUrl: f.xmlUrl,
      htmlUrl: f.htmlUrl,
      category: f.category,
    }),
  );
  return parsed.length;
}

// ---------------------------------------------------------------------------
// Fetching & parsing
// ---------------------------------------------------------------------------

// rss-parser can return a field as an object (e.g. a <guid> or <link> that
// carries XML attributes) rather than a string. Coerce safely to text without
// ever calling String() on an arbitrary object (which can itself throw
// "Cannot convert object to primitive value").
function fieldText(v: any): string {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (typeof v === 'object') return fieldText(v._ ?? v['#text'] ?? v.href ?? v.url);
  return '';
}

function extractThumbnail(item: any): string | null {
  const media = item.mediaContent?.[0]?.['$'];
  if (media?.url && /^https?:/.test(media.url)) return media.url;
  const thumb = item.mediaThumbnail?.[0]?.['$'];
  if (thumb?.url && /^https?:/.test(thumb.url)) return thumb.url;
  if (item.enclosure?.url && String(item.enclosure.type ?? '').startsWith('image/')) {
    return item.enclosure.url;
  }
  const html =
    fieldText(item.contentEncoded) || fieldText(item.content) || fieldText(item.summary);
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (match && /^https?:/.test(match[1])) return match[1];
  return null;
}

function articleId(feedId: string, item: any): string {
  const key =
    fieldText(item.guid) ||
    fieldText(item.link) ||
    fieldText(item.title) ||
    Math.random().toString();
  return crypto
    .createHash('sha1')
    .update(`${feedId}::${key}`)
    .digest('hex')
    .slice(0, 20);
}

const upsertArticle = db.prepare(
  `INSERT INTO articles
     (id, feed_id, guid, title, link, author, summary, content, thumbnail, published_at, fetched_at)
   VALUES
     (@id, @feedId, @guid, @title, @link, @author, @summary, @content, @thumbnail, @publishedAt, @fetchedAt)
   ON CONFLICT(id) DO UPDATE SET
     title = excluded.title,
     summary = excluded.summary,
     content = excluded.content,
     thumbnail = COALESCE(excluded.thumbnail, articles.thumbnail),
     link = excluded.link`,
);

export async function refreshFeed(feed: Feed): Promise<void> {
  try {
    const parsed = await parser.parseURL(feed.xmlUrl);
    const now = Date.now();
    const rows = (parsed.items ?? []).map((item: any) => {
      const id = articleId(feed.id, item);
      const summaryHtml =
        fieldText(item.contentSnippet) || fieldText(item.summary) || fieldText(item.content);
      const contentHtml =
        fieldText(item.contentEncoded) || fieldText(item.content) || fieldText(item.summary);
      const published = item.isoDate
        ? new Date(item.isoDate).getTime()
        : item.pubDate
          ? new Date(item.pubDate).getTime()
          : null;
      return {
        id,
        feedId: feed.id,
        guid: fieldText(item.guid) || fieldText(item.link) || null,
        title: (fieldText(item.title) || '(untitled)').trim(),
        link: fieldText(item.link) || null,
        author: fieldText(item.creator) || fieldText(item.author) || null,
        summary: summaryHtml.slice(0, 2000),
        content: contentHtml,
        thumbnail: extractThumbnail(item),
        publishedAt: Number.isFinite(published) ? published : null,
        fetchedAt: now,
      };
    });
    const tx = db.transaction((items: typeof rows) => {
      items.forEach((r) => upsertArticle.run(r));
    });
    tx(rows);
    db.prepare(
      'UPDATE feeds SET last_fetched_at = ?, last_error = NULL, error_count = 0 WHERE id = ?',
    ).run(now, feed.id);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    db.prepare(
      'UPDATE feeds SET last_error = ?, error_count = error_count + 1 WHERE id = ?',
    ).run(
      message.slice(0, 300),
      feed.id,
    );
    console.warn(`[feeds] Failed to refresh "${feed.title}": ${message}`);
  }
}

// Refresh every feed with a small concurrency pool so we don't hammer the
// network or block the event loop.
export async function refreshAll(concurrency = 8): Promise<void> {
  const feeds = listFeeds();
  let index = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (index < feeds.length) {
      const feed = feeds[index++];
      await refreshFeed(feed);
    }
  });
  await Promise.all(workers);
  pruneOldArticles();
}

export function pruneOldArticles(): void {
  const cutoff = Date.now() - config.articleTtlMs;
  // Keep anything fetched recently OR published recently; drop the stale tail.
  db.prepare(
    `DELETE FROM articles
     WHERE fetched_at < ?
       AND (published_at IS NULL OR published_at < ?)`,
  ).run(cutoff, cutoff);
}

// ---------------------------------------------------------------------------
// Articles & read state
// ---------------------------------------------------------------------------

interface ArticleQuery {
  feedId?: string;
  category?: string;
  kind?: 'rss' | 'alerts';
  unreadOnly?: boolean;
  limit?: number;
}

export function listArticles(q: ArticleQuery = {}): Article[] {
  const where: string[] = [];
  const params: any = {};
  if (q.feedId) {
    where.push('a.feed_id = @feedId');
    params.feedId = q.feedId;
  }
  if (q.category) {
    where.push('f.category = @category');
    params.category = q.category;
  }
  if (q.kind) {
    where.push('f.kind = @kind');
    params.kind = q.kind;
  }
  if (q.unreadOnly) {
    where.push('COALESCE(rs.read, 0) = 0');
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  params.limit = q.limit ?? 500;
  return db
    .prepare(
      `SELECT a.*, f.title AS feed_title, f.category AS category,
              COALESCE(rs.read, 0) AS read
       FROM articles a
       JOIN feeds f ON f.id = a.feed_id
       LEFT JOIN read_state rs ON rs.article_id = a.id
       ${clause}
       ORDER BY COALESCE(a.published_at, a.fetched_at) DESC
       LIMIT @limit`,
    )
    .all(params)
    .map(rowToArticle);
}

export function getArticle(id: string): Article | undefined {
  const row = db
    .prepare(
      `SELECT a.*, f.title AS feed_title, f.category AS category,
              COALESCE(rs.read, 0) AS read
       FROM articles a
       JOIN feeds f ON f.id = a.feed_id
       LEFT JOIN read_state rs ON rs.article_id = a.id
       WHERE a.id = ?`,
    )
    .get(id);
  return row ? rowToArticle(row) : undefined;
}

export function setRead(articleId: string, read: boolean): void {
  db.prepare(
    `INSERT INTO read_state (article_id, read, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(article_id) DO UPDATE SET read = excluded.read, updated_at = excluded.updated_at`,
  ).run(articleId, read ? 1 : 0, Date.now());
}

// Mark every article in a scope read at once ("mark all read").
export function markScopeRead(scope: {
  feedId?: string;
  category?: string;
  kind?: 'rss' | 'alerts';
}): void {
  const articles = listArticles({ ...scope, unreadOnly: true, limit: 100000 });
  const tx = db.transaction((ids: string[]) => {
    const now = Date.now();
    const stmt = db.prepare(
      `INSERT INTO read_state (article_id, read, updated_at)
       VALUES (?, 1, ?)
       ON CONFLICT(article_id) DO UPDATE SET read = 1, updated_at = excluded.updated_at`,
    );
    ids.forEach((id) => stmt.run(id, now));
  });
  tx(articles.map((a) => a.id));
}

// ---------------------------------------------------------------------------
// Navigation tree with unread counts
// ---------------------------------------------------------------------------

function feedCounts(): Map<
  string,
  { total: number; unread: number; newest: number | null }
> {
  const counts = db
    .prepare(
      `SELECT a.feed_id AS feed_id,
              COUNT(*) AS total,
              SUM(CASE WHEN COALESCE(rs.read, 0) = 0 THEN 1 ELSE 0 END) AS unread,
              MAX(a.fetched_at) AS newest
       FROM articles a
       LEFT JOIN read_state rs ON rs.article_id = a.id
       GROUP BY a.feed_id`,
    )
    .all() as { feed_id: string; total: number; unread: number; newest: number | null }[];
  return new Map(counts.map((c) => [c.feed_id, c]));
}

// Alerts topics as a flat, sortable list with unread counts.
export function listAlertNodes(): AlertNode[] {
  const byFeed = feedCounts();
  return listAlertTopics().map((f) => {
    const c = byFeed.get(f.id);
    return {
      id: f.id,
      title: f.title,
      query: f.query ?? f.title,
      region: f.region,
      freshness: f.freshness,
      unread: c?.unread ?? 0,
      total: c?.total ?? 0,
      newestAt: c?.newest ?? null,
      lastError: f.errorCount >= FAIL_THRESHOLD ? f.lastError : null,
    };
  });
}

// The RSS navigation tree (categories → feeds). Alerts topics are excluded;
// they live in their own sidebar section (see listAlertNodes).
export function buildTree(): CategoryNode[] {
  const feeds = listFeeds().filter((f) => f.kind === 'rss');
  const byFeed = feedCounts();

  const categories = new Map<string, CategoryNode>();
  for (const feed of feeds) {
    const c = byFeed.get(feed.id);
    const node: FeedNode = {
      id: feed.id,
      title: feed.title,
      htmlUrl: feed.htmlUrl,
      category: feed.category,
      unread: c?.unread ?? 0,
      total: c?.total ?? 0,
      newestAt: c?.newest ?? null,
      lastError: feed.errorCount >= FAIL_THRESHOLD ? feed.lastError : null,
    };
    const cat =
      categories.get(feed.category) ??
      ({ name: feed.category, unread: 0, total: 0, feeds: [] } as CategoryNode);
    cat.feeds.push(node);
    cat.unread += node.unread;
    cat.total += node.total;
    categories.set(feed.category, cat);
  }

  return [...categories.values()].sort((a, b) => a.name.localeCompare(b.name));
}
