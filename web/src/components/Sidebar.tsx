import { useState } from 'react';
import { useStore } from '../lib/store';
import type { CategoryNode, FeedNode, AlertNode } from '../types';
import {
  AlertIcon,
  BriefingIcon,
  ChevronRight,
  MoonIcon,
  PlusIcon,
  RssIcon,
  SearchIcon,
  SettingsIcon,
  SunIcon,
} from './icons';

function UnreadBadge({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span className="ml-auto shrink-0 rounded-full bg-surface3 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-muted">
      {n > 999 ? '999+' : n}
    </span>
  );
}

// Bold weight in the sidebar means one thing: the feed/category has unread
// items. Read feeds recede (muted, normal weight).
function FeedRow({ feed }: { feed: FeedNode }) {
  const view = useStore((s) => s.view);
  const selectView = useStore((s) => s.selectView);
  const active = view.type === 'feed' && view.feedId === feed.id;
  const isNew = feed.unread > 0;
  return (
    <button
      onClick={() =>
        selectView({ type: 'feed', feedId: feed.id, feedTitle: feed.title })
      }
      className={`group flex w-full items-center gap-2 rounded-lg py-1.5 pl-8 pr-2 text-left text-[13px] transition-colors ${
        isNew ? 'font-semibold' : 'font-normal'
      } ${
        active
          ? 'bg-accentsoft text-accent'
          : isNew
            ? 'text-ink hover:bg-surface2'
            : 'text-muted hover:bg-surface2 hover:text-ink'
      }`}
      title={feed.lastError ?? feed.title}
    >
      <span className="truncate">{feed.title}</span>
      {feed.lastError && (
        <AlertIcon className="ml-auto shrink-0 text-danger" width={13} height={13} />
      )}
      {!feed.lastError && <UnreadBadge n={feed.unread} />}
    </button>
  );
}

function AlertRow({ topic }: { topic: AlertNode }) {
  const view = useStore((s) => s.view);
  const selectView = useStore((s) => s.selectView);
  const active = view.type === 'feed' && view.feedId === topic.id;
  const isNew = topic.unread > 0;
  return (
    <button
      onClick={() =>
        selectView({ type: 'feed', feedId: topic.id, feedTitle: topic.title })
      }
      className={`group flex w-full items-center gap-2 rounded-lg py-1.5 pl-8 pr-2 text-left text-[13px] transition-colors ${
        isNew ? 'font-semibold' : 'font-normal'
      } ${
        active
          ? 'bg-accentsoft text-accent'
          : isNew
            ? 'text-ink hover:bg-surface2'
            : 'text-muted hover:bg-surface2 hover:text-ink'
      }`}
      title={topic.lastError ?? `News search · ${topic.query}`}
    >
      <span className="truncate">{topic.title}</span>
      {topic.lastError ? (
        <AlertIcon className="ml-auto shrink-0 text-danger" width={13} height={13} />
      ) : (
        <UnreadBadge n={topic.unread} />
      )}
    </button>
  );
}

function CategoryGroup({ category }: { category: CategoryNode }) {
  const [open, setOpen] = useState(true);
  const view = useStore((s) => s.view);
  const selectView = useStore((s) => s.selectView);
  const active = view.type === 'category' && view.category === category.name;
  const catHasNew = category.unread > 0;

  return (
    <div>
      <div
        className={`group flex items-center gap-1 rounded-lg pr-2 transition-colors ${
          active ? 'bg-accentsoft' : 'hover:bg-surface2'
        }`}
      >
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex h-7 w-7 items-center justify-center text-subtle hover:text-ink"
          aria-label={open ? 'Collapse' : 'Expand'}
        >
          <ChevronRight
            width={14}
            height={14}
            className={`transition-transform duration-200 ${open ? 'rotate-90' : ''}`}
          />
        </button>
        <button
          onClick={() => selectView({ type: 'category', category: category.name })}
          className={`flex flex-1 items-center gap-2 py-1.5 text-left text-[13px] ${
            catHasNew ? 'font-semibold' : 'font-normal'
          } ${active ? 'text-accent' : 'text-ink'}`}
        >
          <span className="truncate">{category.name}</span>
          <UnreadBadge n={category.unread} />
        </button>
      </div>
      {open && (
        <div className="mt-0.5 space-y-0.5">
          {category.feeds.map((f) => (
            <FeedRow key={f.id} feed={f} />
          ))}
        </div>
      )}
    </div>
  );
}

export function Sidebar() {
  const tree = useStore((s) => s.tree);
  const alerts = useStore((s) => s.alerts);
  const view = useStore((s) => s.view);
  const selectView = useStore((s) => s.selectView);
  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const setAdminOpen = useStore((s) => s.setAdminOpen);

  const totalUnread = tree.reduce((sum, c) => sum + c.unread, 0);
  const totalAlertUnread = alerts.reduce((sum, r) => sum + r.unread, 0);
  const allHasNew = totalUnread > 0;
  const alertsHaveNew = totalAlertUnread > 0;

  return (
    <div className="pane border-r border-border">
      <header className="flex items-center gap-2 px-4 py-3.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accentfg">
          <BriefingIcon width={17} height={17} />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-serif text-[17px] font-semibold leading-none text-ink">
            Executive Briefing
          </h1>
          <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-subtle">
            Culture Amp
          </p>
        </div>
        <button
          className="icon-btn"
          onClick={toggleTheme}
          title="Toggle theme"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <SunIcon width={17} /> : <MoonIcon width={17} />}
        </button>
        <button
          className="icon-btn"
          onClick={() => setAdminOpen(true)}
          title="Manage feeds"
          aria-label="Manage feeds"
        >
          <SettingsIcon width={17} />
        </button>
      </header>

      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-4">
        <button
          onClick={() => selectView({ type: 'all' })}
          className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] transition-colors ${
            allHasNew ? 'font-semibold' : 'font-normal'
          } ${
            view.type === 'all'
              ? 'bg-accentsoft text-accent'
              : 'text-ink hover:bg-surface2'
          }`}
        >
          <RssIcon width={15} height={15} />
          <span>All sources</span>
          <UnreadBadge n={totalUnread} />
        </button>

        <div className="px-1 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-subtle">
          Sources
        </div>

        {tree.length === 0 && (
          <p className="px-3 py-6 text-center text-xs text-subtle">
            No sources yet. Open settings to add some.
          </p>
        )}

        {tree.map((c) => (
          <CategoryGroup key={c.name} category={c} />
        ))}

        {/* Alerts — Culture Amp, competitors and market keywords, tracked as
            searches rather than subscriptions. */}
        <div className="flex items-center gap-1 px-1 pt-4 pb-1">
          <span className="flex-1 text-[11px] font-semibold uppercase tracking-wider text-subtle">
            Alerts
          </span>
          <button
            className="flex h-5 w-5 items-center justify-center rounded text-subtle transition-colors hover:text-accent"
            onClick={() => setAdminOpen(true, 'alerts')}
            title="Manage alerts"
            aria-label="Manage alerts"
          >
            <PlusIcon width={13} height={13} />
          </button>
        </div>

        {alerts.length === 0 ? (
          <button
            onClick={() => setAdminOpen(true, 'alerts')}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-subtle transition-colors hover:bg-surface2 hover:text-ink"
          >
            <SearchIcon width={15} height={15} />
            <span>Track a company or topic…</span>
          </button>
        ) : (
          <>
            <button
              onClick={() => selectView({ type: 'alerts' })}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] transition-colors ${
                alertsHaveNew ? 'font-semibold' : 'font-normal'
              } ${
                view.type === 'alerts'
                  ? 'bg-accentsoft text-accent'
                  : 'text-ink hover:bg-surface2'
              }`}
            >
              <SearchIcon width={15} height={15} />
              <span>All alerts</span>
              <UnreadBadge n={totalAlertUnread} />
            </button>
            <div className="mt-0.5 space-y-0.5">
              {alerts.map((t) => (
                <AlertRow key={t.id} topic={t} />
              ))}
            </div>
          </>
        )}
      </nav>

      <footer className="border-t border-border px-4 py-2.5 text-[11px] text-subtle">
        <kbd className="font-sans">j</kbd>/<kbd className="font-sans">k</kbd> navigate
        · <kbd className="font-sans">m</kbd> read · <kbd className="font-sans">r</kbd>{' '}
        refresh
      </footer>
    </div>
  );
}
