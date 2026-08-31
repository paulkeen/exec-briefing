import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useStore } from '../lib/store';
import type { Feed } from '../types';
import {
  AlertIcon,
  DownloadIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UploadIcon,
  XIcon,
} from './icons';

const REGIONS = [
  ['AU', 'Australia'],
  ['US', 'United States'],
  ['GB', 'United Kingdom'],
  ['CA', 'Canada'],
  ['NZ', 'New Zealand'],
  ['IE', 'Ireland'],
  ['IN', 'India'],
  ['SG', 'Singapore'],
] as const;

const FRESHNESS = [
  ['', 'Anytime'],
  ['1d', 'Past 24 hours'],
  ['7d', 'Past week'],
  ['30d', 'Past month'],
  ['1y', 'Past year'],
] as const;

export function AdminModal() {
  const open = useStore((s) => s.adminOpen);
  const setOpen = useStore((s) => s.setAdminOpen);
  const initialTab = useStore((s) => s.adminTab);
  const loadTree = useStore((s) => s.loadTree);

  const [tab, setTab] = useState<'feeds' | 'alerts'>(initialTab);
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [topics, setTopics] = useState<Feed[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // New-feed form
  const [newUrl, setNewUrl] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  // New-topic form
  const [newQuery, setNewQuery] = useState('');
  const [newRegion, setNewRegion] = useState('AU');
  const [newFreshness, setNewFreshness] = useState('7d');

  async function reload() {
    const [f, t] = await Promise.all([api.feeds(), api.listAlerts()]);
    setFeeds(f);
    setTopics(t);
    await loadTree();
  }

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setMessage(null);
      reload();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTab]);

  const grouped = useMemo(() => {
    const map = new Map<string, Feed[]>();
    for (const f of feeds) {
      const list = map.get(f.category) ?? [];
      list.push(f);
      map.set(f.category, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [feeds]);

  const categories = useMemo(
    () => [...new Set(feeds.map((f) => f.category))].sort(),
    [feeds],
  );

  if (!open) return null;

  // --- Feed actions ---------------------------------------------------------
  async function addFeed() {
    if (!newUrl.trim()) return;
    setBusy(true);
    setMessage(null);
    try {
      await api.addFeed({
        xmlUrl: newUrl.trim(),
        title: newTitle.trim() || undefined,
        category: newCategory.trim() || undefined,
      });
      setNewUrl('');
      setNewTitle('');
      setNewCategory('');
      await reload();
      setMessage('Feed added.');
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function saveFeed(id: string, patch: { title?: string; category?: string }) {
    await api.updateFeed(id, patch);
    await reload();
  }

  async function removeFeed(id: string, title: string) {
    if (!confirm(`Remove “${title}” and its cached articles?`)) return;
    await api.deleteFeed(id);
    await reload();
  }

  async function renameCategory(from: string) {
    const to = prompt(`Rename category “${from}” to:`, from);
    if (!to || to === from) return;
    await api.renameCategory(from, to);
    await reload();
  }

  async function onImportFile(file: File) {
    setBusy(true);
    try {
      const count = await api.importOpml(await file.text());
      await reload();
      setMessage(`Imported ${count} feeds.`);
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // --- Alert actions ------------------------------------------------------
  async function addTopic() {
    if (!newQuery.trim()) return;
    setBusy(true);
    setMessage(null);
    try {
      await api.addAlert({
        query: newQuery.trim(),
        region: newRegion,
        freshness: newFreshness,
      });
      setNewQuery('');
      await reload();
      setMessage('Alert added — fetching latest news…');
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function saveTopic(
    id: string,
    patch: { query?: string; region?: string; freshness?: string },
  ) {
    // Keep the display title in sync with the query.
    const body = patch.query !== undefined ? { ...patch, title: patch.query } : patch;
    await api.updateAlert(id, body);
    await reload();
  }

  async function removeTopic(id: string, title: string) {
    if (!confirm(`Remove alert “${title}”?`)) return;
    await api.deleteFeed(id);
    await reload();
  }

  const TabButton = ({
    id,
    label,
    count,
  }: {
    id: 'feeds' | 'alerts';
    label: string;
    count: number;
  }) => (
    <button
      onClick={() => {
        setTab(id);
        setMessage(null);
      }}
      className={`relative px-3 py-2 text-sm font-medium transition-colors ${
        tab === id ? 'text-accent' : 'text-muted hover:text-ink'
      }`}
    >
      {label} <span className="text-subtle tabular-nums">{count}</span>
      {tab === id && (
        <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent" />
      )}
    </button>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl animate-fade-in"
        onClick={(e) => e.stopPropagation()}
        style={{ boxShadow: '0 24px 60px var(--shadow)' }}
      >
        <header className="flex items-center gap-2 border-b border-border px-5 pt-4">
          <div className="flex flex-1 items-end gap-1">
            <h2 className="mb-2 mr-2 font-serif text-xl font-semibold text-ink">
              Manage
            </h2>
            <TabButton id="feeds" label="Feeds" count={feeds.length} />
            <TabButton id="alerts" label="Alerts" count={topics.length} />
          </div>
          {tab === 'feeds' && (
            <>
              <a href={api.exportUrl} className="btn-ghost mb-1.5 text-xs" title="Export OPML">
                <DownloadIcon width={15} />
                Export
              </a>
              <button
                className="btn-ghost mb-1.5 text-xs"
                onClick={() => fileRef.current?.click()}
                title="Import OPML"
              >
                <UploadIcon width={15} />
                Import
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".opml,.xml,text/xml"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportFile(file);
                  e.target.value = '';
                }}
              />
            </>
          )}
          <button
            className="icon-btn mb-1"
            onClick={() => setOpen(false)}
            aria-label="Close"
          >
            <XIcon width={18} />
          </button>
        </header>

        {/* ------------------------------------------------------------------ */}
        {tab === 'feeds' ? (
          <>
            <div className="border-b border-border bg-surface2 px-5 py-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
                <input
                  className="field"
                  placeholder="Feed URL (https://example.com/feed.xml)"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addFeed()}
                />
                <button
                  className="btn-accent whitespace-nowrap"
                  onClick={addFeed}
                  disabled={busy || !newUrl.trim()}
                >
                  <PlusIcon width={16} />
                  Add feed
                </button>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <input
                  className="field"
                  placeholder="Title (optional)"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
                <input
                  className="field"
                  placeholder="Category (optional)"
                  list="admin-categories"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                />
                <datalist id="admin-categories">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              {message && <p className="mt-2 text-xs text-muted">{message}</p>}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
              {grouped.map(([category, list]) => (
                <div key={category} className="mb-4">
                  <button
                    onClick={() => renameCategory(category)}
                    className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-subtle hover:text-accent"
                    title="Rename category"
                  >
                    {category} · {list.length}
                  </button>
                  <div className="space-y-1">
                    {list.map((feed) => (
                      <div
                        key={feed.id}
                        className="flex items-center gap-2 rounded-lg border border-border bg-app px-2 py-1.5"
                      >
                        <input
                          className="min-w-0 flex-1 bg-transparent px-1 text-sm text-ink outline-none"
                          defaultValue={feed.title}
                          onBlur={(e) => {
                            if (e.target.value !== feed.title)
                              saveFeed(feed.id, { title: e.target.value });
                          }}
                        />
                        <input
                          className="w-32 rounded bg-surface2 px-2 py-1 text-xs text-muted outline-none focus:text-ink"
                          defaultValue={feed.category}
                          list="admin-categories"
                          onBlur={(e) => {
                            if (e.target.value !== feed.category)
                              saveFeed(feed.id, { category: e.target.value });
                          }}
                        />
                        {feed.lastError && (
                          <span title={feed.lastError}>
                            <AlertIcon width={15} className="text-danger" />
                          </span>
                        )}
                        <button
                          className="icon-btn h-7 w-7 hover:text-danger"
                          onClick={() => removeFeed(feed.id, feed.title)}
                          aria-label="Remove feed"
                        >
                          <TrashIcon width={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {feeds.length === 0 && (
                <p className="py-10 text-center text-sm text-subtle">
                  No feeds yet. Add one above or import an OPML file.
                </p>
              )}
            </div>

            <footer className="border-t border-border px-5 py-2.5 text-xs text-subtle">
              {feeds.length} feeds across {grouped.length} categories · edits save on blur
            </footer>
          </>
        ) : (
          /* --- Alerts tab --------------------------------------------- */
          <>
            <div className="border-b border-border bg-surface2 px-5 py-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
                <input
                  className="field"
                  placeholder={'Company or topic, e.g. "Culture Amp", Lattice, HR tech funding'}
                  value={newQuery}
                  onChange={(e) => setNewQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addTopic()}
                />
                <button
                  className="btn-accent whitespace-nowrap"
                  onClick={addTopic}
                  disabled={busy || !newQuery.trim()}
                >
                  <PlusIcon width={16} />
                  Track
                </button>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <select
                  className="field"
                  value={newRegion}
                  onChange={(e) => setNewRegion(e.target.value)}
                >
                  {REGIONS.map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </select>
                <select
                  className="field"
                  value={newFreshness}
                  onChange={(e) => setNewFreshness(e.target.value)}
                >
                  {FRESHNESS.map(([v, label]) => (
                    <option key={v} value={v}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <p className="mt-2 text-xs text-subtle">
                Pulls the latest news from Google News. Tip: wrap multi-word names in
                quotes for exact matches (<code className="rounded bg-app px-1">"Culture Amp"</code>);
                distinctive names work best. You can also use operators like{' '}
                <code className="rounded bg-app px-1">-recruitment</code> or{' '}
                <code className="rounded bg-app px-1">site:afr.com</code>.
              </p>
              {message && <p className="mt-1 text-xs text-muted">{message}</p>}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
              <div className="space-y-1.5">
                {topics.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-app px-2 py-1.5"
                  >
                    <SearchIcon width={14} className="shrink-0 text-subtle" />
                    <input
                      className="min-w-[8rem] flex-1 bg-transparent px-1 text-sm text-ink outline-none"
                      defaultValue={t.query ?? t.title}
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v && v !== (t.query ?? t.title))
                          saveTopic(t.id, { query: v });
                      }}
                    />
                    <select
                      className="rounded bg-surface2 px-1.5 py-1 text-xs text-muted outline-none focus:text-ink"
                      value={t.region}
                      onChange={(e) => saveTopic(t.id, { region: e.target.value })}
                    >
                      {REGIONS.map(([code]) => (
                        <option key={code} value={code}>
                          {code}
                        </option>
                      ))}
                    </select>
                    <select
                      className="rounded bg-surface2 px-1.5 py-1 text-xs text-muted outline-none focus:text-ink"
                      value={t.freshness}
                      onChange={(e) => saveTopic(t.id, { freshness: e.target.value })}
                    >
                      {FRESHNESS.map(([v, label]) => (
                        <option key={v} value={v}>
                          {label}
                        </option>
                      ))}
                    </select>
                    {t.lastError && (
                      <span title={t.lastError}>
                        <AlertIcon width={15} className="text-danger" />
                      </span>
                    )}
                    <button
                      className="icon-btn h-7 w-7 hover:text-danger"
                      onClick={() => removeTopic(t.id, t.title)}
                      aria-label="Remove topic"
                    >
                      <TrashIcon width={15} />
                    </button>
                  </div>
                ))}
              </div>
              {topics.length === 0 && (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <SearchIcon width={30} className="text-subtle" />
                  <p className="text-sm text-subtle">
                    No alerts yet. Add a company or keyword above to start
                    tracking the latest news.
                  </p>
                </div>
              )}
            </div>

            <footer className="border-t border-border px-5 py-2.5 text-xs text-subtle">
              {topics.length} topics · powered by Google News · edits save automatically
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
