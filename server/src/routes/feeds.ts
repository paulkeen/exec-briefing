import { Router } from 'express';
import {
  buildTree,
  getFeed,
  listFeeds,
  listAlertNodes,
  refreshAll,
  refreshFeed,
} from '../feeds.js';

export const feedsRouter = Router();

// The navigation tree: RSS categories → feeds, plus the separate Alerts
// section (keyword topics), both with unread counts.
feedsRouter.get('/tree', (_req, res) => {
  res.json({ categories: buildTree(), alerts: listAlertNodes() });
});

feedsRouter.get('/', (_req, res) => {
  res.json({ feeds: listFeeds() });
});

// Trigger a refresh. `?feedId=` refreshes one feed; otherwise all feeds.
// Fire-and-forget so the UI stays responsive; the client re-fetches the tree.
feedsRouter.post('/refresh', async (req, res) => {
  const feedId = req.query.feedId as string | undefined;
  if (feedId) {
    const feed = getFeed(feedId);
    if (!feed) return res.status(404).json({ error: 'feed not found' });
    await refreshFeed(feed);
    return res.json({ ok: true });
  }
  await refreshAll();
  res.json({ ok: true });
});
