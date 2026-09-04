# Executive Briefing

The news that matters to Culture Amp's executive team, and a briefing written from it.

**Left:** HR tech, AI, future-of-work and market articles pulled from RSS, plus keyword
**alerts** on Culture Amp and its competitors (Lattice, 15Five, Leapsome, Betterworks,
Perceptyx, Workday, Qualtrics).
**Right:** ask Claude for a briefing over whatever you are looking at — one article, one
source, a category, or everything unread — then copy it or save it.

> **This is the reference project for the Culture Amp Agentic Engineering course.**
> The course builds this app by prompt in three hours; this repo is the worked example
> and the safety net, not the starting point.
>
> - [`docs/student-handout.md`](docs/student-handout.md) — setup, the command map, and
>   every prompt in the course.
> - [`docs/facilitator-guide.md`](docs/facilitator-guide.md) — run of session, what to
>   say, what to watch for, and what to do when the room goes wrong.
> - [`docs/CA-exec-coding.pptx`](docs/CA-exec-coding.pptx) — the 48 slides.
>
> The markdown is the source of truth. `make docs` renders both guides as Culture Amp
> branded Word documents next to it — that is what you send to participants; it needs
> `python-docx`, and `scripts/build-docx.py` holds the layout. `make deck` rebuilds the
> slides from `scripts/build_deck.py`, which holds every word on them; it needs
> `python-pptx`.
>
> Before delivering, read §2 of the facilitator guide and cut the two `course/*` tags.
> Sections 2 and 3 both start from one, and they do not exist yet.

---

## Quickstart

```bash
git clone https://github.com/paulkeen/exec-briefing.git && cd exec-briefing
make setup                      # npm install (both workspaces)
cp env.example .env             # then add your ANTHROPIC_API_KEY
make dev                        # API on :4700, UI on :4701
```

Open **http://localhost:4701**. `Ctrl-C` stops both processes.

On first run the app seeds 26 sources from `assets/Briefing_Feeds.opml` and 10 alerts
from `assets/Briefing_Alerts.json`, then fetches everything in the background — the
sidebar fills in within about a minute.

Without an API key the left-hand side works fully and the briefing pane tells you what
is missing.

### Prerequisites

- Node.js 20+ and npm 10+
- An Anthropic API key ([console.anthropic.com](https://console.anthropic.com/settings/keys))

---

## The harness

```bash
make check      # lint, typecheck (source and tests), then the suite — the definition of done
make lint       # oxlint only
make test       # tests only
make build      # production build of the UI
make clean      # delete the article cache and build output
```

`make check` is what the agent runs and what the `Stop` hook enforces; CI runs the
same three steps as `npm run check`. The suite covers the briefing prompt and digest, the alert URL builder, and the shipped
seed files. One test — the "this week" gap — is deliberately `it.fails`: nothing in this
app knows what "this week" means, and that gap is recorded rather than hidden.

---

## How it works

```
web (React) ── fetch /api/* ──▶ Express router ──▶ feeds.ts  (feeds, alerts, articles)
                                     │                └── db.ts (better-sqlite3)
                                     └── routes/briefing.ts ──▶ briefing.ts (prompt + digest)
                                                                    └── @anthropic-ai/sdk (SSE)
```

- **Alerts are feeds.** A "Culture Amp alert" is a Google News search stored in the same
  `feeds` table with `kind='alerts'`, so it inherits fetching, read state, refresh and
  briefing for free.
- **A broad briefing gets a capped digest, not full text** — 160 deduped
  headlines-plus-snippets, which is what makes "brief me on everything" fast enough to
  use. A single-article briefing gets the full text.
- **The context block is prompt-cached**, so follow-up questions on the same view are
  cheap. Anything volatile must stay *after* the cached block.
- **The API key never reaches the browser.** Every model call goes through the server.

### Reaching outside the repo

The briefing is only as good as what the agent can see. Feeds and alerts cover the
outside world; **MCP** covers yours — an issue tracker, a wiki, a warehouse, your own
calendar — through one connector instead of a bespoke integration each:

```bash
claude mcp add --transport http <name> <url>   # then /mcp in a session to sign in
claude mcp add --scope project ...             # writes .mcp.json, shared with the team
claude mcp list
```

Two things to hold onto. A server you connect is a door you opened: it can read what it
is pointed at, and a server that fetches external content can carry a prompt injection
back to your agent. And every connected server spends context on its tool definitions
before you type a word — enable what the task needs, not everything you have.

Full detail, decisions and the hard rules: [`CLAUDE.md`](CLAUDE.md).

## Layout

```
server/          Express + TypeScript API
  src/briefing.ts    the system prompt, the presets, the digest  ← the product
  src/alerts.ts      Google News URL building (pure)
  src/feeds.ts       feed + alert storage, fetching, queries, nav tree
  src/history.ts     saved briefings
  src/routes/        feeds · articles · admin · briefing (SSE + saved)
  tests/             vitest suite — the spec for the prompt and the digest
web/             Vite + React + TypeScript + Tailwind v4
  src/components/BriefingPane.tsx   the right-hand pane
  src/lib/store.ts                  all client state (Zustand)
assets/          the seeded sources (OPML) and alerts (JSON)
docs/            the course: facilitator guide, student handout, and the slides
scripts/         build-docx.py — the guides as branded Word files
                 build_deck.py + deck_engine.py — the slides
.claude/         skills (/add-feature, briefing-conventions), sub-agents, guardrail hooks
```

## Configuration

Everything lives in `.env` (see `env.example`): `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`
(default `claude-opus-5`; `claude-sonnet-5` is cheaper and faster), `PORT`,
`REFRESH_INTERVAL_MINUTES`, `ARTICLE_TTL_HOURS`, and the paths to the database and the
seed files.

To change what the app watches, use the gear icon in the app, or edit the files in
`assets/` and delete `data/briefing.db` to re-seed.

## Licence

MIT. See [`LICENSE`](LICENSE) and [`SECURITY.md`](SECURITY.md).
