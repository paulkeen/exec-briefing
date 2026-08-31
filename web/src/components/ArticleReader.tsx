import { useEffect, useMemo } from 'react';
import { fullDate, sanitizeArticle } from '../lib/format';
import { useStore } from '../lib/store';
import type { Article } from '../types';
import {
  ChevronRight,
  DownloadIcon,
  ExternalIcon,
  ReadIcon,
  RefreshIcon,
  XIcon,
} from './icons';

function visibleTextLength(html: string): number {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().length;
}

export function ArticleReader({ article }: { article: Article }) {
  const selectArticle = useStore((s) => s.selectArticle);
  const toggleRead = useStore((s) => s.toggleRead);
  const step = useStore((s) => s.step);
  const articles = useStore((s) => s.articles);
  const fetchFullText = useStore((s) => s.fetchFullText);
  const loading = useStore((s) => s.fullTextLoadingId === article.id);
  const failed = useStore((s) => s.fullTextFailedId === article.id);

  const idx = articles.findIndex((a) => a.id === article.id);
  const html = useMemo(
    () => sanitizeArticle(article.content || article.summary || ''),
    [article.id, article.content, article.summary],
  );

  // Auto-fetch the full article when a feed only gave a summary. Debounced so
  // rapid j/k navigation doesn't fire a fetch for every article passed over.
  useEffect(() => {
    if (!(article.summaryOnly && article.link && !article.fullFetched)) return;
    const t = setTimeout(() => fetchFullText(article.id), 450);
    return () => clearTimeout(t);
  }, [article.id, article.summaryOnly, article.link, article.fullFetched, fetchFullText]);

  const thin = visibleTextLength(article.content || '') < 1600;
  const fullTextUnavailable =
    !loading && thin && !!article.link && (article.fullFetched || failed);

  return (
    <div className="pane animate-fade-in">
      <header className="flex items-center gap-1 border-b border-border px-4 py-3">
        <button
          className="btn-ghost text-xs"
          onClick={() => selectArticle(null)}
          title="Back to list (Esc — or e to mark read & return)"
        >
          <ChevronRight width={16} className="rotate-180" />
          List
        </button>
        <span className="mx-1 truncate text-xs text-subtle">
          {article.feedTitle}
        </span>

        <div className="ml-auto flex items-center gap-1">
          {article.link && (
            <button
              className="btn-ghost text-xs"
              onClick={() => fetchFullText(article.id, true)}
              disabled={loading}
              title="Fetch the full article from its link"
            >
              {loading ? (
                <RefreshIcon width={14} className="animate-spin" />
              ) : (
                <DownloadIcon width={14} />
              )}
              {loading ? 'Fetching…' : 'Full text'}
            </button>
          )}
          <button
            className={`btn-ghost text-xs ${article.read ? '' : 'text-accent'}`}
            onClick={() => toggleRead(article.id)}
            title="Toggle read (m)"
          >
            <ReadIcon width={15} />
            {article.read ? 'Mark unread' : 'Read'}
          </button>
          {article.link && (
            <a
              className="icon-btn"
              href={article.link}
              target="_blank"
              rel="noreferrer noopener"
              title="Open original"
            >
              <ExternalIcon width={16} />
            </a>
          )}
          <div className="mx-1 h-5 w-px bg-border" />
          <button
            className="icon-btn"
            onClick={() => step(-1)}
            disabled={idx <= 0}
            title="Previous (k)"
          >
            <ChevronRight width={18} className="-rotate-90" />
          </button>
          <button
            className="icon-btn"
            onClick={() => step(1)}
            disabled={idx >= articles.length - 1}
            title="Next (j)"
          >
            <ChevronRight width={18} className="rotate-90" />
          </button>
          <button
            className="icon-btn"
            onClick={() => selectArticle(null)}
            title="Close (Esc)"
            aria-label="Close"
          >
            <XIcon width={17} />
          </button>
        </div>
      </header>

      <article className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl px-6 py-10">
          <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium uppercase tracking-wide text-subtle">
            <span className="chip normal-case">{article.category}</span>
            <span>{article.feedTitle}</span>
            {article.author && (
              <>
                <span aria-hidden>·</span>
                <span className="normal-case">{article.author}</span>
              </>
            )}
          </div>

          <h1 className="font-serif text-3xl font-semibold leading-tight text-ink sm:text-4xl">
            {article.title}
          </h1>

          <p className="mt-3 text-sm text-subtle">{fullDate(article.publishedAt)}</p>

          {article.thumbnail && (
            <img
              src={article.thumbnail}
              alt=""
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
              className="mt-7 w-full rounded-xl object-cover ring-1 ring-border"
            />
          )}

          {loading && (
            <div className="mt-6 flex items-center gap-2 rounded-lg border border-border bg-surface2 px-3 py-2 text-xs text-muted">
              <RefreshIcon width={14} className="animate-spin" />
              Fetching the full article…
            </div>
          )}

          {html ? (
            <div
              className="prose serif mt-8"
              // Content is sanitized with DOMPurify in sanitizeArticle().
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <p className="prose serif mt-8 text-muted">
              This entry has no inline content.{' '}
              {article.link && (
                <a href={article.link} target="_blank" rel="noreferrer noopener">
                  Read it at the source →
                </a>
              )}
            </p>
          )}

          {fullTextUnavailable && (
            <div className="mt-6 rounded-lg border border-border bg-surface2 px-3 py-2 text-xs text-muted">
              Showing the feed's summary — the full article couldn't be fetched.
              Try{' '}
              <button
                onClick={() => fetchFullText(article.id, true)}
                className="text-accent underline"
              >
                Full text
              </button>{' '}
              again, or{' '}
              {article.link && (
                <a
                  href={article.link}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-accent underline"
                >
                  read it at the source →
                </a>
              )}
            </div>
          )}

          {article.link && (
            <div className="mt-10 border-t border-border pt-6">
              <a
                className="btn-soft"
                href={article.link}
                target="_blank"
                rel="noreferrer noopener"
              >
                <ExternalIcon width={15} />
                Open original article
              </a>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
