import { create } from 'zustand';
import { api } from './api';
import type {
  Article,
  AlertNode,
  BriefingScope,
  CategoryNode,
  SavedBriefing,
  ViewScope,
} from '../types';

type Theme = 'light' | 'dark';

function initialTheme(): Theme {
  const saved = localStorage.getItem('briefing-theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  localStorage.setItem('briefing-theme', theme);
}

interface State {
  theme: Theme;
  tree: CategoryNode[];
  alerts: AlertNode[];
  view: ViewScope;
  articles: Article[];
  selectedId: string | null;
  showRead: boolean;
  loadingArticles: boolean;
  refreshing: boolean;
  fullTextLoadingId: string | null;
  fullTextFailedId: string | null;
  aiEnabled: boolean;
  aiModel: string;
  presets: { scope: string[]; article: string[] };
  saved: SavedBriefing[];
  adminOpen: boolean;
  adminTab: 'feeds' | 'alerts';
  sidebarOpen: boolean;

  init: () => Promise<void>;
  toggleTheme: () => void;
  loadTree: () => Promise<void>;
  selectView: (view: ViewScope) => Promise<void>;
  loadArticles: () => Promise<void>;
  selectArticle: (id: string | null) => void;
  step: (delta: 1 | -1) => void;
  toggleRead: (id: string, read?: boolean) => Promise<void>;
  fetchFullText: (id: string, force?: boolean) => Promise<void>;
  markViewRead: () => Promise<void>;
  setShowRead: (show: boolean) => Promise<void>;
  refresh: () => Promise<void>;
  setAdminOpen: (open: boolean, tab?: 'feeds' | 'alerts') => void;
  toggleSidebar: () => void;
  briefingScope: () => BriefingScope;
  viewLabel: () => string;
  loadSaved: () => Promise<void>;
  saveBriefing: (input: {
    title: string;
    prompt: string;
    body: string;
    sources: string[];
  }) => Promise<void>;
  deleteBriefing: (id: string) => Promise<void>;
}

export const useStore = create<State>((set, get) => ({
  theme: initialTheme(),
  tree: [],
  alerts: [],
  view: { type: 'all' },
  articles: [],
  selectedId: null,
  showRead: false,
  loadingArticles: false,
  refreshing: false,
  fullTextLoadingId: null,
  fullTextFailedId: null,
  aiEnabled: false,
  aiModel: '',
  presets: { scope: [], article: [] },
  saved: [],
  adminOpen: false,
  adminTab: 'feeds',
  sidebarOpen: true,

  async init() {
    applyTheme(get().theme);
    try {
      const status = await api.briefingStatus();
      set({
        aiEnabled: status.enabled,
        aiModel: status.model,
        presets: status.presets ?? { scope: [], article: [] },
      });
    } catch {
      /* backend not ready yet — the pane will show a hint */
    }
    await get().loadTree();
    await get().loadArticles();
    await get().loadSaved();
  },

  toggleTheme() {
    const theme = get().theme === 'dark' ? 'light' : 'dark';
    applyTheme(theme);
    set({ theme });
  },

  async loadTree() {
    const { categories, alerts } = await api.tree();
    set({ tree: categories, alerts });
  },

  async selectView(view) {
    set({ view, selectedId: null });
    await get().loadArticles();
  },

  async loadArticles() {
    set({ loadingArticles: true });
    try {
      const articles = await api.articles(get().view, get().showRead);
      set({ articles });
    } finally {
      set({ loadingArticles: false });
    }
  },

  selectArticle(id) {
    set({ selectedId: id });
    if (!id) return;
    const article = get().articles.find((a) => a.id === id);
    if (article && !article.read) {
      // Optimistically mark read; keep it visible in the list for this session.
      void get().toggleRead(id, true);
    }
  },

  step(delta) {
    const { articles, selectedId } = get();
    if (articles.length === 0) return;
    const idx = articles.findIndex((a) => a.id === selectedId);
    const next = idx === -1 ? 0 : Math.min(Math.max(idx + delta, 0), articles.length - 1);
    get().selectArticle(articles[next].id);
  },

  async toggleRead(id, read) {
    const article = get().articles.find((a) => a.id === id);
    if (!article) return;
    const next = read ?? !article.read;
    const delta = next ? -1 : 1;
    // Optimistic local update of the article plus RSS-tree and alerts counts.
    set((s) => ({
      articles: s.articles.map((a) => (a.id === id ? { ...a, read: next } : a)),
      tree: adjustCounts(s.tree, article.feedId, article.category, delta),
      alerts: adjustAlerts(s.alerts, article.feedId, delta),
    }));
    try {
      await api.setRead(id, next);
    } catch {
      // Roll back on failure.
      set((s) => ({
        articles: s.articles.map((a) =>
          a.id === id ? { ...a, read: !next } : a,
        ),
        tree: adjustCounts(s.tree, article.feedId, article.category, -delta),
        alerts: adjustAlerts(s.alerts, article.feedId, -delta),
      }));
    }
  },

  async fetchFullText(id, force = false) {
    if (get().fullTextLoadingId === id) return;
    set((s) => ({
      fullTextLoadingId: id,
      fullTextFailedId: s.fullTextFailedId === id ? null : s.fullTextFailedId,
    }));
    try {
      const { article, fetched } = await api.fetchFullText(id, force);
      // Merge only the full-text fields so we don't clobber local read state.
      set((s) => ({
        articles: s.articles.map((a) =>
          a.id === id
            ? {
                ...a,
                content: article.content,
                fullFetched: article.fullFetched,
                summaryOnly: article.summaryOnly,
              }
            : a,
        ),
        fullTextFailedId: fetched ? null : id,
      }));
    } catch {
      set({ fullTextFailedId: id });
    } finally {
      set((s) => ({
        fullTextLoadingId: s.fullTextLoadingId === id ? null : s.fullTextLoadingId,
      }));
    }
  },

  async markViewRead() {
    await api.markScopeRead(get().view);
    await get().loadTree();
    await get().loadArticles();
  },

  async setShowRead(show) {
    set({ showRead: show });
    await get().loadArticles();
  },

  async refresh() {
    if (get().refreshing) return;
    set({ refreshing: true });
    try {
      const view = get().view;
      await api.refresh(view.type === 'feed' ? view.feedId : undefined);
      await get().loadTree();
      await get().loadArticles();
    } finally {
      set({ refreshing: false });
    }
  },

  setAdminOpen(open, tab) {
    set({ adminOpen: open, ...(tab ? { adminTab: tab } : {}) });
  },

  toggleSidebar() {
    set((s) => ({ sidebarOpen: !s.sidebarOpen }));
  },

  // The briefing pane reasons over the selected article if there is one,
  // otherwise over the whole current view.
  briefingScope() {
    const { selectedId, view } = get();
    if (selectedId) return { type: 'article', articleId: selectedId };
    if (view.type === 'feed') return { type: 'feed', feedId: view.feedId };
    if (view.type === 'category') return { type: 'category', category: view.category };
    // Alert topics all share the 'Alerts' category server-side.
    if (view.type === 'alerts') return { type: 'category', category: 'Alerts' };
    return { type: 'all' };
  },

  async loadSaved() {
    try {
      set({ saved: await api.savedBriefings() });
    } catch {
      /* a missing history list must never block the app */
    }
  },

  // Keeping a briefing is the whole point of the right-hand pane: the article
  // cache expires, the briefing does not.
  async saveBriefing({ title, prompt, body, sources }) {
    const briefing = await api.saveBriefing({
      title,
      scopeLabel: get().viewLabel(),
      prompt,
      body,
      sources,
    });
    set((s) => ({ saved: [briefing, ...s.saved] }));
  },

  async deleteBriefing(id) {
    await api.deleteBriefing(id);
    set((s) => ({ saved: s.saved.filter((b) => b.id !== id) }));
  },

  viewLabel() {
    const v = get().view;
    if (v.type === 'all') return 'All sources';
    if (v.type === 'alerts') return 'All alerts';
    if (v.type === 'category') return v.category;
    return v.feedTitle;
  },
}));

// Immutably adjust a alerts topic's unread count.
function adjustAlerts(
  alerts: AlertNode[],
  feedId: string,
  delta: number,
): AlertNode[] {
  if (!alerts.some((r) => r.id === feedId)) return alerts;
  return alerts.map((r) =>
    r.id === feedId ? { ...r, unread: Math.max(0, r.unread + delta) } : r,
  );
}

// Immutably decrement/increment unread counts for a feed and its category.
function adjustCounts(
  tree: CategoryNode[],
  feedId: string,
  category: string,
  delta: number,
): CategoryNode[] {
  return tree.map((cat) => {
    if (cat.name !== category) return cat;
    return {
      ...cat,
      unread: Math.max(0, cat.unread + delta),
      feeds: cat.feeds.map((f) =>
        f.id === feedId ? { ...f, unread: Math.max(0, f.unread + delta) } : f,
      ),
    };
  });
}
