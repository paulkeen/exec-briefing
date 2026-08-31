import type {
  Article,
  BriefingMessage,
  BriefingScope,
  Feed,
  SavedBriefing,
  Tree,
  ViewScope,
} from '../types';

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as any).error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

function scopeToQuery(scope: ViewScope, showRead: boolean): string {
  const params = new URLSearchParams();
  if (scope.type === 'all') params.set('kind', 'rss');
  if (scope.type === 'alerts') params.set('kind', 'alerts');
  if (scope.type === 'category') params.set('category', scope.category);
  if (scope.type === 'feed') params.set('feedId', scope.feedId);
  if (showRead) params.set('all', 'true');
  return params.toString();
}

export const api = {
  async tree(): Promise<Tree> {
    return json<Tree>(await fetch('/api/feeds/tree'));
  },

  async feeds(): Promise<Feed[]> {
    const { feeds } = await json<{ feeds: Feed[] }>(await fetch('/api/feeds'));
    return feeds;
  },

  async articles(scope: ViewScope, showRead: boolean): Promise<Article[]> {
    const { articles } = await json<{ articles: Article[] }>(
      await fetch(`/api/articles?${scopeToQuery(scope, showRead)}`),
    );
    return articles;
  },

  async article(id: string): Promise<Article> {
    const { article } = await json<{ article: Article }>(
      await fetch(`/api/articles/${id}`),
    );
    return article;
  },

  // Fetch + cache the full article text for a summary-only item.
  async fetchFullText(
    id: string,
    force = false,
  ): Promise<{ article: Article; fetched: boolean }> {
    return json(
      await fetch(`/api/articles/${id}/fulltext${force ? '?force=true' : ''}`, {
        method: 'POST',
      }),
    );
  },

  async setRead(id: string, read: boolean): Promise<void> {
    await fetch(`/api/articles/${id}/read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ read }),
    });
  },

  async markScopeRead(scope: ViewScope): Promise<void> {
    const body: Record<string, string> = {};
    if (scope.type === 'all') body.kind = 'rss';
    if (scope.type === 'alerts') body.kind = 'alerts';
    if (scope.type === 'category') body.category = scope.category;
    if (scope.type === 'feed') body.feedId = scope.feedId;
    await fetch('/api/articles/read-all', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  },

  async refresh(feedId?: string): Promise<void> {
    const q = feedId ? `?feedId=${feedId}` : '';
    await fetch(`/api/feeds/refresh${q}`, { method: 'POST' });
  },

  // Whether the briefing pane is usable, which model answers, and the prompt
  // presets. The presets live on the server so the app has one opinion about
  // what an executive asks for, shared by the UI and the system prompt.
  async briefingStatus(): Promise<{
    enabled: boolean;
    model: string;
    presets: { scope: string[]; article: string[] };
  }> {
    return json(await fetch('/api/briefing/status'));
  },

  async savedBriefings(): Promise<SavedBriefing[]> {
    const { briefings } = await json<{ briefings: SavedBriefing[] }>(
      await fetch('/api/briefing/saved'),
    );
    return briefings;
  },

  async saveBriefing(input: {
    title: string;
    scopeLabel: string;
    prompt: string;
    body: string;
    sources: string[];
  }): Promise<SavedBriefing> {
    const { briefing } = await json<{ briefing: SavedBriefing }>(
      await fetch('/api/briefing/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      }),
    );
    return briefing;
  },

  async deleteBriefing(id: string): Promise<void> {
    await fetch(`/api/briefing/saved/${id}`, { method: 'DELETE' });
  },

  // Admin
  async addFeed(input: {
    xmlUrl: string;
    title?: string;
    category?: string;
  }): Promise<Feed> {
    const { feed } = await json<{ feed: Feed }>(
      await fetch('/api/admin/feeds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      }),
    );
    return feed;
  },

  async updateFeed(
    id: string,
    patch: { title?: string; category?: string },
  ): Promise<void> {
    await fetch(`/api/admin/feeds/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
  },

  async deleteFeed(id: string): Promise<void> {
    await fetch(`/api/admin/feeds/${id}`, { method: 'DELETE' });
  },

  // Alert topics (an alert is a feed under the hood, so delete reuses the feed
  // delete endpoint).
  async listAlerts(): Promise<Feed[]> {
    const { topics } = await json<{ topics: Feed[] }>(
      await fetch('/api/admin/alerts'),
    );
    return topics;
  },

  async addAlert(input: {
    query: string;
    title?: string;
    region?: string;
    freshness?: string;
  }): Promise<Feed> {
    const { topic } = await json<{ topic: Feed }>(
      await fetch('/api/admin/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      }),
    );
    return topic;
  },

  async updateAlert(
    id: string,
    patch: { query?: string; title?: string; region?: string; freshness?: string },
  ): Promise<void> {
    await fetch(`/api/admin/alerts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
  },

  async renameCategory(from: string, to: string): Promise<void> {
    await fetch('/api/admin/categories/rename', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to }),
    });
  },

  async importOpml(opml: string): Promise<number> {
    const { imported } = await json<{ imported: number }>(
      await fetch('/api/admin/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ opml }),
      }),
    );
    return imported;
  },

  exportUrl: '/api/admin/export',
};

// Stream a briefing over SSE. `onMeta` fires once with the scope label and the
// source titles the answer was built from; `onDelta` fires for each text chunk.
export async function streamBriefing(
  scope: BriefingScope,
  messages: BriefingMessage[],
  handlers: {
    onMeta?: (meta: { scopeLabel: string; sources: string[] }) => void;
    onDelta: (text: string) => void;
    onDone: () => void;
    onError: (message: string) => void;
    signal?: AbortSignal;
  },
): Promise<void> {
  try {
    const res = await fetch('/api/briefing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scope, messages }),
      signal: handlers.signal,
    });

    if (!res.ok || !res.body) {
      const body = await res.json().catch(() => ({}));
      handlers.onError((body as any).error || `Briefing failed (${res.status})`);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split('\n\n');
      buffer = events.pop() ?? '';
      for (const evt of events) {
        const line = evt.trim();
        if (!line.startsWith('data:')) continue;
        const payload = JSON.parse(line.slice(5).trim());
        if (payload.type === 'delta') handlers.onDelta(payload.text);
        else if (payload.type === 'meta')
          handlers.onMeta?.({ scopeLabel: payload.scopeLabel, sources: payload.sources });
        else if (payload.type === 'error') handlers.onError(payload.error);
        else if (payload.type === 'done') handlers.onDone();
      }
    }
    handlers.onDone();
  } catch (err) {
    if ((err as Error).name === 'AbortError') return;
    handlers.onError((err as Error).message);
  }
}
