import { Router } from 'express';
import {
  addFeed,
  addAlertTopic,
  deleteFeed,
  getFeed,
  importOpml,
  listFeeds,
  listAlertTopics,
  refreshFeed,
  renameCategory,
  updateFeed,
  updateAlertTopic,
} from '../feeds.js';
import { buildOpml } from '../opml.js';

export const adminRouter = Router();

// --- Alert topics (Culture Amp / competitor / keyword news) --------------

adminRouter.get('/alerts', (_req, res) => {
  res.json({ topics: listAlertTopics() });
});

adminRouter.post('/alerts', async (req, res) => {
  const { query, title, region, freshness } = req.body ?? {};
  if (!query || typeof query !== 'string' || !query.trim()) {
    return res.status(400).json({ error: 'query is required' });
  }
  const topic = addAlertTopic({ query, title, region, freshness });
  await refreshFeed(topic);
  res.json({ topic: getFeed(topic.id) });
});

adminRouter.patch('/alerts/:id', async (req, res) => {
  const topic = updateAlertTopic(req.params.id, {
    query: req.body?.query,
    title: req.body?.title,
    region: req.body?.region,
    freshness: req.body?.freshness,
  });
  if (!topic) return res.status(404).json({ error: 'alert topic not found' });
  // Re-fetch so the new query/region/freshness take effect immediately.
  await refreshFeed(topic);
  res.json({ topic: getFeed(topic.id) });
});

// Add a feed and immediately fetch it so it shows up right away.
adminRouter.post('/feeds', async (req, res) => {
  const { xmlUrl, title, htmlUrl, category } = req.body ?? {};
  if (!xmlUrl || typeof xmlUrl !== 'string') {
    return res.status(400).json({ error: 'xmlUrl is required' });
  }
  const feed = addFeed({ xmlUrl, title, htmlUrl, category });
  await refreshFeed(feed);
  res.json({ feed: getFeed(feed.id) });
});

adminRouter.patch('/feeds/:id', (req, res) => {
  const feed = updateFeed(req.params.id, {
    title: req.body?.title,
    category: req.body?.category,
    sortOrder: req.body?.sortOrder,
  });
  if (!feed) return res.status(404).json({ error: 'feed not found' });
  res.json({ feed });
});

adminRouter.delete('/feeds/:id', (req, res) => {
  deleteFeed(req.params.id);
  res.json({ ok: true });
});

// Rename a category across all feeds that belong to it.
adminRouter.post('/categories/rename', (req, res) => {
  const { from, to } = req.body ?? {};
  if (!from || !to) return res.status(400).json({ error: 'from and to are required' });
  renameCategory(from, to);
  res.json({ ok: true });
});

// Import an OPML document (feeds are merged, not replaced).
adminRouter.post('/import', (req, res) => {
  const xml = req.body?.opml;
  if (!xml || typeof xml !== 'string') {
    return res.status(400).json({ error: 'opml string is required' });
  }
  const count = importOpml(xml);
  res.json({ imported: count });
});

// Export subscribed feeds as an OPML document (alert topics are excluded —
// they're an Executive Briefing concept, not a feed subscription).
adminRouter.get('/export', (_req, res) => {
  const opml = buildOpml(listFeeds().filter((f) => f.kind === 'rss'));
  res.setHeader('Content-Type', 'text/x-opml; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="briefing-feeds.opml"');
  res.send(opml);
});
