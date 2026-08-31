import { useEffect, useRef, useState } from 'react';
import { streamBriefing } from '../lib/api';
import { relativeTime, renderMarkdown } from '../lib/format';
import { useStore } from '../lib/store';
import type { BriefingMessage, SavedBriefing } from '../types';
import {
  CheckIcon,
  ChevronRight,
  DownloadIcon,
  ReadIcon,
  SendIcon,
  SparkleIcon,
  TrashIcon,
  XIcon,
} from './icons';

// Fallbacks only: the real presets come from the server so the UI and the system
// prompt share one opinion about what an executive asks for.
const FALLBACK_SCOPE_PRESETS = ['Draft this week’s executive briefing'];
const FALLBACK_ARTICLE_PRESETS = ['Summarise this for the exec team in three bullets'];

// A briefing is worth keeping or pasting into Slack, so every finished answer
// gets a copy and a save action.
function MessageActions({
  body,
  prompt,
  sources,
}: {
  body: string;
  prompt: string;
  sources: string[];
}) {
  const saveBriefing = useStore((s) => s.saveBriefing);
  const [copied, setCopied] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(body);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked — nothing useful to say about it */
    }
  }

  async function save() {
    // First markdown heading, else the prompt, makes a good enough title.
    const heading = body.match(/^#{1,3}\s*(.+)$/m)?.[1];
    await saveBriefing({
      title: (heading || prompt || 'Briefing').slice(0, 120),
      prompt,
      body,
      sources,
    });
    setSavedOk(true);
    setTimeout(() => setSavedOk(false), 1500);
  }

  return (
    <div className="mt-2 flex gap-1">
      <button className="btn-ghost px-2 py-1 text-[11px]" onClick={copy}>
        {copied ? <CheckIcon width={12} /> : <ReadIcon width={12} />}
        {copied ? 'Copied' : 'Copy'}
      </button>
      <button className="btn-ghost px-2 py-1 text-[11px]" onClick={save}>
        {savedOk ? <CheckIcon width={12} /> : <DownloadIcon width={12} />}
        {savedOk ? 'Saved' : 'Save'}
      </button>
    </div>
  );
}

function SavedList({ onOpen, onBack }: { onOpen: (b: SavedBriefing) => void; onBack: () => void }) {
  const saved = useStore((s) => s.saved);
  const deleteBriefing = useStore((s) => s.deleteBriefing);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
      <button className="btn-ghost mb-2 px-2 py-1 text-xs" onClick={onBack}>
        <ChevronRight width={12} className="rotate-180" />
        Back to briefing
      </button>
      {saved.length === 0 ? (
        <p className="px-3 py-8 text-center text-xs text-subtle">
          Nothing saved yet. Generate a briefing and press Save.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {saved.map((b) => (
            <li
              key={b.id}
              className="group rounded-xl border border-border bg-surface px-3 py-2.5 transition-colors hover:border-accent"
            >
              <button className="w-full text-left" onClick={() => onOpen(b)}>
                <p className="line-clamp-2 text-[13px] font-semibold text-ink">{b.title}</p>
                <p className="mt-0.5 text-[11px] text-subtle">
                  {b.scopeLabel} · {relativeTime(b.createdAt)} · {b.sources.length} sources
                </p>
              </button>
              <button
                className="mt-1 text-[11px] text-subtle opacity-0 transition-opacity hover:text-danger group-hover:opacity-100"
                onClick={() => void deleteBriefing(b.id)}
              >
                <TrashIcon width={11} className="inline" /> Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function BriefingPane() {
  const aiEnabled = useStore((s) => s.aiEnabled);
  const aiModel = useStore((s) => s.aiModel);
  const selectedId = useStore((s) => s.selectedId);
  const articles = useStore((s) => s.articles);
  const viewLabel = useStore((s) => s.viewLabel());
  const briefingScope = useStore((s) => s.briefingScope);
  const presets = useStore((s) => s.presets);
  const savedCount = useStore((s) => s.saved.length);

  const [messages, setMessages] = useState<BriefingMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sources, setSources] = useState<string[]>([]);
  const [showSaved, setShowSaved] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const lastPrompt = useRef('');

  const selectedArticle = articles.find((a) => a.id === selectedId);
  const scopeLabel = selectedArticle ? selectedArticle.title : viewLabel;
  const scopeKind = selectedArticle ? 'Article' : 'View';
  const suggestions = selectedArticle
    ? presets.article.length
      ? presets.article
      : FALLBACK_ARTICLE_PRESETS
    : presets.scope.length
      ? presets.scope
      : FALLBACK_SCOPE_PRESETS;

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, streaming]);

  function autosize() {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 160) + 'px';
  }

  async function send(text: string) {
    const content = text.trim();
    if (!content || streaming) return;
    setError(null);
    setShowSaved(false);
    lastPrompt.current = content;
    const history: BriefingMessage[] = [
      ...messages,
      { role: 'user', content },
      { role: 'assistant', content: '' },
    ];
    setMessages(history);
    setInput('');
    requestAnimationFrame(autosize);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    await streamBriefing(
      briefingScope(),
      history.slice(0, -1), // exclude the empty assistant placeholder
      {
        onMeta: (meta) => setSources(meta.sources),
        onDelta: (delta) =>
          setMessages((prev) => {
            const next = [...prev];
            next[next.length - 1] = {
              role: 'assistant',
              content: next[next.length - 1].content + delta,
            };
            return next;
          }),
        onDone: () => setStreaming(false),
        onError: (message) => {
          setError(message);
          setStreaming(false);
          setMessages((prev) => prev.slice(0, -1));
        },
        signal: controller.signal,
      },
    );
    abortRef.current = null;
  }

  function stop() {
    abortRef.current?.abort();
    setStreaming(false);
  }

  function clear() {
    stop();
    setMessages([]);
    setError(null);
    setSources([]);
  }

  function openSaved(b: SavedBriefing) {
    setShowSaved(false);
    setMessages([
      { role: 'user', content: b.prompt || b.title },
      { role: 'assistant', content: b.body },
    ]);
    setSources(b.sources);
  }

  return (
    <div className="pane border-l border-border">
      <header className="flex items-center gap-2 border-b border-border px-4 py-3.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accentsoft text-accent">
          <SparkleIcon width={17} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold leading-tight text-ink">Briefing</h2>
          {aiEnabled && <p className="truncate text-[11px] text-subtle">{aiModel}</p>}
        </div>
        <button
          className="btn-ghost text-xs"
          onClick={() => setShowSaved((v) => !v)}
          title="Saved briefings"
        >
          Saved{savedCount > 0 ? ` (${savedCount})` : ''}
        </button>
        {messages.length > 0 && (
          <button className="btn-ghost text-xs" onClick={clear}>
            <XIcon width={14} />
            New
          </button>
        )}
      </header>

      {/* What this briefing is about */}
      <div className="flex items-center gap-2 border-b border-border bg-surface2 px-4 py-2">
        <span className="chip">{scopeKind}</span>
        <span className="truncate text-xs text-muted" title={scopeLabel}>
          {scopeLabel}
        </span>
      </div>

      {showSaved ? (
        <SavedList onOpen={openSaved} onBack={() => setShowSaved(false)} />
      ) : (
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          {!aiEnabled ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
              <SparkleIcon width={34} className="text-subtle" />
              <p className="font-serif text-lg text-ink">Briefing pane is off</p>
              <p className="text-sm text-subtle">
                Add <code className="rounded bg-surface2 px-1">ANTHROPIC_API_KEY</code> to
                your <code className="rounded bg-surface2 px-1">.env</code> and restart the
                server to build briefings from what is on the left.
              </p>
            </div>
          ) : messages.length === 0 ? (
            <div className="mx-auto flex h-full w-full max-w-xs flex-col items-center justify-center gap-5">
              <div className="text-center">
                <p className="font-serif text-lg text-ink">
                  Brief me on {selectedArticle ? 'this article' : 'what I am looking at'}
                </p>
                <p className="mt-1 text-sm text-subtle">
                  {selectedArticle
                    ? 'I can read the full article on the left.'
                    : `I can survey everything unread in ${viewLabel}.`}
                </p>
              </div>
              <div className="w-full space-y-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-center text-[13px] text-muted transition-colors hover:border-accent hover:text-ink"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((m, i) =>
                m.role === 'user' ? (
                  <div key={i} className="flex justify-end animate-slide-in">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-accent px-3.5 py-2 text-sm text-accentfg">
                      {m.content}
                    </div>
                  </div>
                ) : (
                  <div key={i} className="animate-fade-in">
                    {m.content ? (
                      <>
                        <div
                          className="prose prose-briefing"
                          dangerouslySetInnerHTML={{ __html: renderMarkdown(m.content) }}
                        />
                        {!streaming && (
                          <MessageActions
                            body={m.content}
                            prompt={lastPrompt.current}
                            sources={sources}
                          />
                        )}
                      </>
                    ) : (
                      <div className="flex gap-1 py-1">
                        {[0, 1, 2].map((d) => (
                          <span
                            key={d}
                            className="h-2 w-2 rounded-full bg-subtle animate-pulse-dot"
                            style={{ animationDelay: `${d * 0.15}s` }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ),
              )}
            </div>
          )}

          {error && (
            <div className="mt-3 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
              {error}
            </div>
          )}
        </div>
      )}

      {aiEnabled && !showSaved && (
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-2 rounded-xl border border-border bg-app px-3 py-2 focus-within:border-accent">
            <textarea
              ref={taRef}
              rows={1}
              value={input}
              placeholder={`Ask about ${selectedArticle ? 'this article' : viewLabel}…`}
              onChange={(e) => {
                setInput(e.target.value);
                autosize();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              className="max-h-40 flex-1 resize-none bg-transparent text-sm text-ink outline-none placeholder:text-subtle"
            />
            {streaming ? (
              <button
                className="icon-btn text-danger"
                onClick={stop}
                title="Stop"
                aria-label="Stop"
              >
                <span className="h-3 w-3 rounded-[2px] bg-current" />
              </button>
            ) : (
              <button
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accentfg transition-colors hover:bg-accenthover disabled:opacity-40"
                onClick={() => send(input)}
                disabled={!input.trim()}
                aria-label="Send"
              >
                <SendIcon width={16} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
