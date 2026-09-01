# Executive Briefing — project contract

The single contract for this repo. Read it before you change anything. Claude Code
reads it through `CLAUDE.md`, which is one line: `@AGENTS.md`.

## What this is

A two-sided reading tool for Culture Amp's executive team. **Left:** HR tech, AI and
market articles pulled from RSS, plus keyword *alerts* on Culture Amp and its
competitors. **Right:** a Claude-written briefing over whatever is selected — one
article, one source, a category, or everything unread — which can be copied or saved.

## Commands

```bash
make setup     # npm install (both workspaces)
make dev       # API on :4700, UI on :4701 — open http://localhost:4701
make check     # THE HARNESS: lint, then typecheck (source and tests), then the suite
make lint      # oxlint only
make test      # tests only
```

`make check` is the definition of done. Do not finish a turn while it is red, and
never relax a rule to make it pass.

## Architecture, in five lines

- `server/src/briefing.ts` — the system prompt, the prompt presets, and the digest
  the model reasons over. **The product lives here.**
- `server/src/feeds.ts` — feed and alert storage, fetching, article queries, the
  navigation tree. Most feature work lands here.
- `server/src/routes/` — thin HTTP: `feeds`, `articles`, `admin`, `briefing` (SSE stream
  plus saved briefings).
- `web/src/lib/store.ts` — all client state and actions (Zustand). Components read it.
- `web/src/components/BriefingPane.tsx` — the right-hand pane; `ArticleList` /
  `ArticleReader` / `Sidebar` are the left.

## Decisions, and why

- **Alerts are feeds.** A "Culture Amp alert" is a Google News search stored in the
  `feeds` table with `kind='alerts'`, so it inherits fetching, read state, refresh and
  briefing for free. Don't build a parallel system for it.
- **Broad briefings get a capped digest, not full text.** `config.maxContextArticles`
  (160) headlines-plus-snippets, deduped by title; a single-article briefing gets the
  full text. This is the knob that trades breadth against cost and latency.
- **Read state is a separate table.** The article cache is pruned on a TTL; what you
  have read, and what you have saved, must survive that.
- **The API key never reaches the browser.** Every model call goes through
  `server/src/routes/briefing.ts`.

## The agent config in this repo

`.claude/` is part of the contract, not decoration:

- `skills/add-feature/SKILL.md` — the five-step feature workflow. **User-invoked**
  (`disable-model-invocation: true`), so a feature run starts when you say so: `/add-feature "…"`.
- `skills/briefing-conventions/SKILL.md` — the rules for changing what the model sees.
  **Model-invoked** (`user-invocable: false`, scoped with `paths:`), so it loads itself
  when the briefing files are in play and never appears in the `/` menu.
- `agents/` — `reviewer` (read-only), `test-writer`, `verifier`, `briefing-grader`.
- `hooks/guard_briefing.mjs` + `settings.json` — a `Stop` hook running `make check`, and a
  `PreToolUse` hook that blocks an edit to `briefing.ts` with no test. It exits 2, which is
  what makes it a block rather than a log line.

Custom commands and skills are the same mechanism: `.claude/commands/x.md` and
`.claude/skills/x/SKILL.md` both give you `/x`. Prefer a skill — it can carry its own
folder of supporting files, and its frontmatter decides who may invoke it.

## Hard rules

- **Never change `server/src/briefing.ts` without adding or updating a test.** The
  prompt is the product; `server/tests/briefing.test.ts` is its spec. A hook enforces this.
- **Never render feed or model output as raw HTML.** Use `sanitizeArticle()` /
  `renderMarkdown()` (DOMPurify) — feed content is untrusted.
- **Domain types are duplicated** in `server/src/types.ts` and `web/src/types.ts`.
  Change an API shape, change both.
- **Feeds fail. That must never crash a refresh.** Failures are caught per feed, stored
  in `feeds.last_error`, and only surfaced after three consecutive failures.
- **Use the semantic colour tokens** (`bg-surface`, `text-ink`, `bg-accent`, …) from
  `web/src/index.css`. No raw hex in components.
