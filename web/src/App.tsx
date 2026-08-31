import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminModal } from './components/AdminModal';
import { ArticleList } from './components/ArticleList';
import { ArticleReader } from './components/ArticleReader';
import { BriefingPane } from './components/BriefingPane';
import { Sidebar } from './components/Sidebar';
import { useKeyboard } from './lib/useKeyboard';
import { useStore } from './lib/store';

// A thin draggable divider that resizes the pane on one side.
function Divider({
  onDrag,
}: {
  onDrag: (deltaX: number) => void;
}) {
  const dragging = useRef(false);
  const lastX = useRef(0);

  const onPointerDown = (e: React.PointerEvent) => {
    dragging.current = true;
    lastX.current = e.clientX;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    onDrag(e.clientX - lastX.current);
    lastX.current = e.clientX;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    dragging.current = false;
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  };

  return (
    <div
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      className="group relative z-10 w-px shrink-0 cursor-col-resize bg-border"
    >
      <div className="absolute inset-y-0 -left-1.5 -right-1.5 transition-colors group-hover:bg-accentsoft" />
    </div>
  );
}

function usePersistedWidth(key: string, initial: number, min: number, max: number) {
  const [width, setWidth] = useState(() => {
    const saved = Number(localStorage.getItem(key));
    return saved >= min && saved <= max ? saved : initial;
  });
  const set = useCallback(
    (next: number) => {
      const clamped = Math.min(Math.max(next, min), max);
      setWidth(clamped);
      localStorage.setItem(key, String(clamped));
    },
    [key, min, max],
  );
  return [width, set] as const;
}

export default function App() {
  const init = useStore((s) => s.init);
  const sidebarOpen = useStore((s) => s.sidebarOpen);
  const selectedId = useStore((s) => s.selectedId);
  const articles = useStore((s) => s.articles);

  const [sidebarW, setSidebarW] = usePersistedWidth('briefing-sidebar-w', 288, 220, 460);
  const [paneW, setPaneW] = usePersistedWidth('briefing-pane-w', 400, 300, 620);

  useKeyboard();
  useEffect(() => {
    void init();
  }, [init]);

  const selected = selectedId
    ? articles.find((a) => a.id === selectedId)
    : undefined;

  return (
    <div className="flex h-full w-full overflow-hidden bg-app text-ink">
      {sidebarOpen && (
        <>
          <div style={{ width: sidebarW }} className="hidden shrink-0 lg:block">
            <Sidebar />
          </div>
          <Divider onDrag={(dx) => setSidebarW(sidebarW + dx)} />
        </>
      )}

      <main className="min-w-0 flex-1">
        {selected ? <ArticleReader article={selected} /> : <ArticleList />}
      </main>

      <Divider onDrag={(dx) => setPaneW(paneW - dx)} />
      <div style={{ width: paneW }} className="hidden shrink-0 md:block">
        <BriefingPane />
      </div>

      <AdminModal />
    </div>
  );
}
