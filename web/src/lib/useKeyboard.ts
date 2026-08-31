import { useEffect } from 'react';
import { useStore } from './store';

// Global keyboard shortcuts, in the spirit of NetNewsWire / Reeder.
// Ignored while typing in a field or when a dialog owns the keyboard.
export function useKeyboard() {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const typing =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable;
      if (typing) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const s = useStore.getState();

      switch (e.key) {
        case 'j':
        case 'ArrowDown':
          e.preventDefault();
          s.step(1);
          break;
        case 'k':
        case 'ArrowUp':
          e.preventDefault();
          s.step(-1);
          break;
        case 'Escape':
          if (s.adminOpen) s.setAdminOpen(false);
          else if (s.selectedId) s.selectArticle(null);
          break;
        case 'm':
          if (s.selectedId) void s.toggleRead(s.selectedId);
          break;
        case 'e':
          // While reading: mark read and return to the list.
          if (s.selectedId) {
            void s.toggleRead(s.selectedId, true);
            s.selectArticle(null);
          }
          break;
        case 'r':
          void s.refresh();
          break;
        case 'a':
          void s.setShowRead(!s.showRead);
          break;
        case 'A':
          void s.markViewRead();
          break;
        default:
          break;
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
