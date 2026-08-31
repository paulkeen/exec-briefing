import { Router } from 'express';
import {
  getArticle,
  listArticles,
  markScopeRead,
  setFullContent,
  setRead,
  textLength,
} from '../feeds.js';
import { fetchArticleContent } from '../extract.js';

export const articlesRouter = Router();

// Fetch the full article from its link and cache it. Used when a feed only
// provides a summary. `?force=true` re-fetches even if already attempted.
articlesRouter.post('/:id/fulltext', async (req, res) => {
  const article = getArticle(req.params.id);
  if (!article) return res.status(404).json({ error: 'article not found' });
  if (!article.link) return res.status(400).json({ error: 'article has no link' });

  const force = req.query.force === 'true';
  if (article.fullFetched && !force) {
    return res.json({ article, fetched: !article.summaryOnly });
  }

  const result = await fetchArticleContent(article.link);

  // Transient failure (couldn't fetch): don't record an attempt, so the next
  // open auto-retries instead of sticking on the summary.
  if (result.status === 'failed') {
    return res.json({ article, fetched: false, retryable: true });
  }

  // Only accept the extraction if it's meaningfully longer than what the feed
  // already gave — never downgrade a good summary to a worse extraction.
  const improved =
    result.status === 'ok' &&
    !!result.content &&
    textLength(result.content) > textLength(article.content) + 200;
  // Record the attempt (null keeps the feed content) so we don't retry a page
  // that fetched fine but had nothing better to offer.
  setFullContent(article.id, improved ? result.content : null);
  res.json({ article: getArticle(article.id), fetched: improved });
});

// List articles for the main pane. Defaults to unread-only.
articlesRouter.get('/', (req, res) => {
  const feedId = req.query.feedId as string | undefined;
  const category = req.query.category as string | undefined;
  const kind = req.query.kind as 'rss' | 'alerts' | undefined;
  const unreadOnly = req.query.all !== 'true';
  const limit = req.query.limit ? Number(req.query.limit) : undefined;
  res.json({ articles: listArticles({ feedId, category, kind, unreadOnly, limit }) });
});

articlesRouter.get('/:id', (req, res) => {
  const article = getArticle(req.params.id);
  if (!article) return res.status(404).json({ error: 'article not found' });
  res.json({ article });
});

// Toggle read state on a single article.
articlesRouter.post('/:id/read', (req, res) => {
  const read = req.body?.read !== false; // defaults to marking read
  setRead(req.params.id, read);
  res.json({ ok: true });
});

// Mark every unread article in a scope as read.
articlesRouter.post('/read-all', (req, res) => {
  markScopeRead({
    feedId: req.body?.feedId,
    category: req.body?.category,
    kind: req.body?.kind,
  });
  res.json({ ok: true });
});
