// Shared server-side domain types. The web client keeps its own mirror in
// web/src/types.ts — keep the two in sync when the API shape changes.

// 'rss' = a subscribed feed; 'alerts' = a keyword topic (Culture Amp, a
// competitor, a market theme) tracked as a Google News search. Both live in the
// feeds table and share the article/read-state/refresh machinery.
export type FeedKind = 'rss' | 'alerts';

export interface Feed {
  id: string;
  title: string;
  xmlUrl: string;
  htmlUrl: string | null;
  category: string;
  sortOrder: number;
  lastFetchedAt: number | null;
  lastError: string | null;
  errorCount: number; // consecutive failed refreshes
  kind: FeedKind;
  // Alert topics only:
  query: string | null;
  region: string;
  freshness: string; // '' | '1d' | '7d' | '30d' | '1y'
}

export interface Article {
  id: string;
  feedId: string;
  feedTitle: string;
  category: string;
  guid: string | null;
  title: string;
  link: string | null;
  author: string | null;
  summary: string | null;
  content: string | null;
  thumbnail: string | null;
  publishedAt: number | null;
  fetchedAt: number;
  read: boolean;
  // Full-text extraction:
  fullFetched: boolean; // whether we've already attempted to fetch the full article
  summaryOnly: boolean; // feed gave only a thin summary and a link we could fetch
}

export interface CategoryNode {
  name: string;
  unread: number;
  total: number;
  feeds: FeedNode[];
}

export interface FeedNode {
  id: string;
  title: string;
  htmlUrl: string | null;
  category: string;
  unread: number;
  total: number;
  newestAt: number | null; // time the newest cached article first appeared
  lastError: string | null;
}

export interface AlertNode {
  id: string;
  title: string;
  query: string;
  region: string;
  freshness: string;
  unread: number;
  total: number;
  newestAt: number | null;
  lastError: string | null;
}

export type BriefingScope =
  | { type: 'article'; articleId: string }
  | { type: 'feed'; feedId: string }
  | { type: 'category'; category: string }
  | { type: 'all' };

export interface BriefingMessage {
  role: 'user' | 'assistant';
  content: string;
}

// A briefing the user chose to keep. Saved briefings carry their own text and
// source titles, because the article cache behind them is pruned on a TTL.
export interface SavedBriefing {
  id: string;
  title: string;
  scopeLabel: string;
  prompt: string;
  body: string;
  model: string;
  sources: string[];
  createdAt: number;
}
