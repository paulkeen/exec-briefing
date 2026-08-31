import { useEffect, useRef } from 'react';
import { relativeTime, snippet } from '../lib/format';
import { useStore } from '../lib/store';
import type { Article } from '../types';
import {
  CheckAllIcon,
  DotIcon,
  MenuIcon,
  ReadIcon,
  RefreshIcon,
} from './icons';

function ArticleCard({ article }: { article: Article }) {
  const selectedId = useStore((s) => s.selectedId);
  const selectArticle = useStore((s) => s.selectArticle);
  const selected = selectedId === article.id;
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  return (
    <button
      ref={ref}
      onClick={() => selectArticle(article.id)}
      className={`group flex w-full gap-3.5 border-b border-border px-5 py-4 text-left transition-colors ${
        selected ? 'bg-accentsoft' : 'hover:bg-surface2'
      }`}
    >
      <div className="mt-1.5 w-2 shrink-0">
        {!article.read && (
          <DotIcon className="text-accent" width={9} height={9} />
        )}
      </div>

      <div className={`min-w-0 flex-1 ${article.read ? 'opacity-55' : ''}`}>
        <div className="mb-1 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wide text-subtle">
          <span className="truncate">{article.feedTitle}</span>
          <span aria-hidden>·</span>
          <span className="shrink-0 tabular-nums normal-case">
            {relativeTime(article.publishedAt)}
          </span>
        </div>
        <h3
          className={`font-serif text-[17px] leading-snug text-ink ${
            article.read ? 'font-normal' : 'font-semibold'
          }`}
        >
          {article.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted">
          {snippet(article.summary || article.content)}
        </p>
      </div>

      {article.thumbnail && (
        <img
          src={article.thumbnail}
          alt=""
          loading="lazy"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
          className="h-20 w-20 shrink-0 rounded-lg object-cover ring-1 ring-border"
        />
      )}
    </button>
  );
}

export function ArticleList() {
  const articles = useStore((s) => s.articles);
  const loading = useStore((s) => s.loadingArticles);
  const showRead = useStore((s) => s.showRead);
  const setShowRead = useStore((s) => s.setShowRead);
  const markViewRead = useStore((s) => s.markViewRead);
  const refresh = useStore((s) => s.refresh);
  const refreshing = useStore((s) => s.refreshing);
  const label = useStore((s) => s.viewLabel());
  const toggleSidebar = useStore((s) => s.toggleSidebar);

  const unreadCount = articles.filter((a) => !a.read).length;

  return (
    <div className="pane">
      <header className="flex items-center gap-2 border-b border-border px-5 py-3">
        <button
          className="icon-btn lg:hidden"
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
        >
          <MenuIcon width={18} />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-serif text-xl font-semibold text-ink">
            {label}
          </h2>
          <p className="text-xs text-subtle">
            {unreadCount} unread
            {showRead && articles.length !== unreadCount
              ? ` · ${articles.length} shown`
              : ''}
          </p>
        </div>

        <button
          className={`btn-ghost text-xs ${showRead ? 'text-accent' : ''}`}
          onClick={() => setShowRead(!showRead)}
          title="Toggle read articles (a)"
        >
          <ReadIcon width={15} />
          {showRead ? 'All' : 'Unread'}
        </button>
        <button
          className="icon-btn"
          onClick={markViewRead}
          title="Mark all as read (Shift+A)"
          aria-label="Mark all read"
        >
          <CheckAllIcon width={18} />
        </button>
        <button
          className="icon-btn"
          onClick={refresh}
          disabled={refreshing}
          title="Refresh (r)"
          aria-label="Refresh"
        >
          <RefreshIcon width={17} className={refreshing ? 'animate-spin' : ''} />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading && articles.length === 0 && (
          <div className="space-y-4 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex gap-3.5">
                <div className="h-20 flex-1 animate-pulse rounded-lg bg-surface2" />
                <div className="h-20 w-20 animate-pulse rounded-lg bg-surface2" />
              </div>
            ))}
          </div>
        )}

        {!loading && articles.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-8 text-center">
            <CheckAllIcon width={36} className="text-subtle" />
            <p className="font-serif text-lg text-ink">You're all caught up</p>
            <p className="text-sm text-subtle">
              No unread articles here. Try “All” to revisit read items, or refresh.
            </p>
          </div>
        )}

        {articles.map((a) => (
          <ArticleCard key={a.id} article={a} />
        ))}
      </div>
    </div>
  );
}
