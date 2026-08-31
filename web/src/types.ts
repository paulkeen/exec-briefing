// Client mirror of the server domain types.

export interface FeedNode {
  id: string;
  title: string;
  htmlUrl: string | null;
  category: string;
  unread: number;
  total: number;
  newestAt: number | null;
  lastError: string | null;
}

export interface CategoryNode {
  name: string;
  unread: number;
  total: number;
  feeds: FeedNode[];
}

// A Google-Alerts-style keyword topic (Google News search under the hood).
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

export interface Tree {
  categories: CategoryNode[];
  alerts: AlertNode[];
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
  fullFetched: boolean;
  summaryOnly: boolean;
}

export interface Feed {
  id: string;
  title: string;
  xmlUrl: string;
  htmlUrl: string | null;
  category: string;
  sortOrder: number;
  lastFetchedAt: number | null;
  lastError: string | null;
  errorCount: number;
  kind: 'rss' | 'alerts';
  query: string | null;
  region: string;
  freshness: string;
}

// Which slice of articles the main pane is showing.
export type ViewScope =
  | { type: 'all' } // all RSS feeds
  | { type: 'alerts' } // every alert topic at once
  | { type: 'category'; category: string }
  | { type: 'feed'; feedId: string; feedTitle: string }; // one feed OR one alert topic

// Which slice of articles the briefing pane reasons over.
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
