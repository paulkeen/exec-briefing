# Executive Briefing — Student Handout

**Agentic Engineering for the Culture Amp executive team · three hours · one app**

You already know how to vibe code. Today is about the two things that come after it:
making an agent behave the same way every time (**vibe engineering**), and engineering
the system so you can trust what it produces without reading every line (**agentic
engineering**).

You will build **Executive Briefing**: HR tech, AI and competitor news on the left, a
Claude-written briefing on the right. By 3:00 it has a project contract, a reusable
workflow, a test harness, three sub-agents, a feature shipped by a team of agents, two
guardrail hooks that cannot be talked out of, and CI.

Everything here is written for **Claude Code**. The same ideas work in Codex; only the
command names change.

---

## Before the day — ten minutes, once

The day has no time to debug a toolchain, and the safety net does not help if the agent
will not start.

```bash
npm install -g @anthropic-ai/claude-code    # then run `claude` and log in

# Each of these must print a version, not an error:
claude --version
node --version      # 20 or newer
npm --version       # 10 or newer
git --version
```

You also need an **Anthropic API key** for the app itself (separate from your Claude Code
login): [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys).
Put it somewhere you can paste from. It never leaves your machine.

**Clone the safety net before the day**, so it is ready when you need it:

```bash
git clone https://github.com/paulkeen/exec-briefing.git ~/exec-briefing-reference
cd ~/exec-briefing-reference && make setup && cp env.example .env
# add your key to .env, then:
make dev        # confirm it runs, then Ctrl-C
```

**Bring one thing:** a company, competitor or topic you actually want on your radar. You
will seed the app with it, which makes the day yours rather than a demo.

---

## Two folders. Know which is which

| | Where | What it is |
|---|---|---|
| **Your app** | `~/exec-briefing` | Empty at the start. You build the whole thing here by prompt. This is the one that matters. |
| **The net** | `~/exec-briefing-reference` | A clone of the finished reference app. You open it only if you fall behind. |

Reaching for the net is the design, not a confession. There are no checkpoints to match:
the reference is simply the finished app, and it has had more days spent on it than a
24-minute lab produces. Use it to get unstuck, never as a score.

```bash
# Fall behind? This gets you a working app in under a minute.
cd ~/exec-briefing-reference && git stash && make dev
```

---

## The cockpit — four moves on the context window

| The move | Claude Code |
|---|---|
| **SEE** what it is holding | `/context` |
| **LOAD** the exact files the task touches | `@path/to/file` |
| **TRIM** away what is stale | `/compact` |
| **RESET** — new task, clean window | `/clear` |

See, load, trim, reset. Every context problem you hit today is one of those four. When an
answer goes vague, it is nine times out of ten context, not intelligence.

## Command map

| Want to… | Claude Code |
|---|---|
| Clean slate | `/clear` |
| Summarise a long session | `/compact` |
| See what fills the context | `/context` |
| Token usage and cost | `/usage` |
| Switch model or effort | `/model` |
| Plan before touching files | `Shift+Tab` to plan mode |
| Scaffold the project contract | `/init` (writes `CLAUDE.md`) |
| Review your local diff | `/code-review` |
| Review a GitHub pull request | `/review <number>` |
| Change permissions / sandbox | `Shift+Tab` cycles the mode |
| Security pass over a change | `/security-review` |
| Sub-agents | `.claude/agents/*.md` |
| Reusable command | `.claude/commands/*.md`, or a skill in `.claude/skills/*/SKILL.md` |
| Hooks | `/hooks`, or `.claude/settings.json` |
| Undo in-session | `/rewind`, or `Esc Esc` on an empty prompt |
| Headless, for scripts and CI | `claude -p "…"` |
| MCP servers | `/mcp` |
| Help | `/help` |

**Three traps.** `Shift+Tab` *cycles* modes rather than jumping to plan, so it is often
two presses. `Esc Esc` only rewinds when the prompt box is empty. And `/review` means a
GitHub pull request — reach for `/code-review` when you mean the diff on your machine.

Claude Code ships changes most weeks. The fastest way to check this table is to ask:
*"what is the current command for X in the version I am running?"*

---

# The prompts

Copy them as they are, or better, adapt them. Every one is written the way the day
teaches: an outcome, the constraints that matter, and no filenames or implementation
steps.

---

## Section 1 · Stand it up (24 min)

You know this part. We are moving fast so the rest of the day has something real to work
on. One prompt should produce a running app.

### Block A — one prompt, whole app (14 min)

```bash
mkdir ~/exec-briefing && cd ~/exec-briefing && git init
claude
```

> **PROMPT**
>
> Build an app called **Executive Briefing** in this empty folder. It is for Culture Amp's
> executive team: news on the left, an AI-written briefing on the right.
>
> Backend: Node, TypeScript, Express, SQLite via better-sqlite3, and rss-parser. It
> subscribes to RSS feeds, caches the articles in SQLite, tracks read and unread, and
> refreshes in the background without blocking startup. A feed that fails to fetch must
> never crash a refresh — record the error against the feed and carry on.
>
> Seed it with these sources: Josh Bersin (https://joshbersin.com/feed/), HR Dive
> (https://www.hrdive.com/feeds/news/), Anthropic News
> (https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_news.xml),
> and MIT Sloan Management Review (https://sloanreview.mit.edu/feed/). Also seed two
> keyword alerts — "Culture Amp" and "Lattice" — as Google News search feeds, so they use
> exactly the same fetching and read-state machinery as a subscription.
>
> Frontend: React, TypeScript, Vite, Tailwind. Sources on the left, the article list and
> reader in the middle, and a briefing pane on the right that streams Claude's answer
> about whatever I have selected — one article, one source, or everything unread.
>
> The Anthropic API key must never reach the browser: all model calls go through the
> server and stream to the UI. Use the official `@anthropic-ai/sdk` with
> `client.messages.stream`. Default model `claude-opus-5`, overridable with
> `ANTHROPIC_MODEL`, and the key read from a gitignored `.env`.
>
> Give me `make setup`, `make dev` and `make check` targets that actually work, and proxy
> `/api` through the Vite dev server so I never think about CORS.
>
> **Show me a plan before you write anything.**

Read the plan like a direct report's design doc, not a receipt. Two questions:

- Did it understand the real goal, or a plausible lookalike?
- What did it assume that you never said?

Correct it *there*, where changes are free. Then approve and watch it build.

```bash
cp env.example .env      # or whatever it created — add your ANTHROPIC_API_KEY
make dev
```

### Block B — make it run, and react (6 min)

It will not be perfect. Practise the recovery loop: report symptoms, do not open files.

> **PROMPT**
>
> The app won't start (or the page is blank). Here is the terminal output and what I see
> on screen:
>
> `<paste the full error, then one line describing the screen>`
>
> Diagnose and fix it. Don't ask me to open files — you have them.

Then get a briefing out of it. Select "everything unread" and ask for something an
executive would actually want.

> **PROMPT (into the app, not the terminal)**
>
> What are the three things in here that matter most to Culture Amp, and why?

### Block C — one feature, outcome only (4 min)

> **PROMPT**
>
> The briefing pane should open with four one-click prompts an executive would actually
> use, and the answer should be copyable in one click. Choose the four prompts yourself
> based on who this is for, then tell me why you chose them.

Notice you never named a file or a function. If you did, ask yourself what it bought you.

### Stretch, if you are flying

- Ask the agent to explain how it decides what the briefing sees, then argue with it.
- Add a dark theme with a toggle, remembered between visits, with no flash on load.
- Add your own company or topic from the pre-work as a third alert.

---

## Section 2 · Vibe Engineering (35 min)

Same agent, same loop, more discipline. You stop re-explaining yourself, and your best
prompts stop dying in the chat window.

### Block A — write the contract (8 min)

> **PROMPT**
>
> Create `AGENTS.md` as the single project contract for this app. Include:
>
> - the commands to set up, run and check it, exactly as they work here;
> - the architecture: which file holds what, in five lines;
> - two decisions and why: that an alert is stored as a feed so it inherits all the feed
>   machinery, and that a briefing over many articles gets a capped digest of headlines
>   and snippets rather than full text;
> - one hard rule you must never break: never change the briefing prompt or the digest
>   without adding or updating a test for it.
>
> Then make `CLAUDE.md` a one-line import of it: `@AGENTS.md`
>
> Keep it under sixty lines. A contract nobody reads is decoration.

`/init` scaffolds one for you if you prefer. Keep `AGENTS.md` as the source of truth and
have `CLAUDE.md` import it — that way it works whichever agent you or your team use.

Now prove it works. **`/clear`**, then:

> **PROMPT · the proof**
>
> Without me repeating myself: what is this project's rule about the briefing prompt, and
> where does the text the model sees actually get assembled?

It should answer from the contract, unprompted. That moment is the whole move.

### Block B — codify the workflow (7 min)

> **PROMPT**
>
> Turn my add-a-feature recipe into a reusable `/add-feature` command. The body:
>
> 1. Explore the files this feature touches; report what you found in three lines.
> 2. Plan it briefly, and surface any real decision instead of deciding it silently.
> 3. Implement it following `AGENTS.md`.
> 4. Prove it works by running the checks and exercising the actual path.
> 5. Summarise with `git diff --stat`: what you verified, what you left out.
>
> The feature description arrives as an argument. Put it in `.claude/commands/`, or as a
> skill in `.claude/skills/add-feature/SKILL.md` if that is now the recommended home —
> tell me which mechanism the version I'm running prefers, and why.

*Restart Claude Code so it picks up the new command.*

### Block C — grow the app with your own command (12 min)

Two invocations. **The first is load-bearing — do it even if you skip the second.**

> **PROMPT**
>
> `/add-feature` Alerts should be a first-class part of the app, not two hard-coded
> searches. I want a section in the sidebar for them, separate from subscribed sources,
> where I can add a company or topic to track, choose a region, and choose how far back
> to look (anything, a day, a week, a month, a year). Editing a topic must keep the news
> I have already collected for it. Add whatever migration that needs. Before you code,
> tell me how you will keep the alert URL building testable without a database.

> **PROMPT**
>
> `/add-feature` Let me keep a briefing. Saving one stores the text, the prompt I asked,
> the sources it was built from and the time — and it has to survive the article cache
> being pruned, because that is exactly when I want the briefing back. Show saved
> briefings in the briefing pane and let me reopen or delete one.

If you are behind, do the alerts one and move on.

### Block D — a feature that needs judgement (8 min)

Turn plan mode on first (`Shift+Tab`), so the agent has to surface the decision instead of
making it while you look away.

> **PROMPT**
>
> Plan how a briefing over a whole category gets its context. Before writing any code,
> lay out the options — send the full text of every unread article, send a capped digest
> of headlines and snippets, or summarise each article first and brief over the summaries
> — with the trade-off of each in cost, latency and quality. Tell me roughly what each
> would cost per briefing at today's prices for the model we are using, and how many
> articles each could cover. Recommend one. Wait for my decision.

> **PROMPT · after you decide**
>
> Implement the option I chose. Make the cap a single named constant so I can change my
> mind later, deduplicate stories that arrive from several publications under nearly the
> same headline, and cache the part of the prompt that does not change between my
> follow-up questions so a second question about the same view is cheap. Show me the
> token counts before and after.

**This is the exec decision of the day.** There is no right answer. Deciding is the
engineering.

### Stretch

- Two agents at once: `git worktree add ../exec-briefing-alt -b alt`, give both the same
  feature prompt, then `git diff main alt --stat`. Which would you merge, and why?
- Connect an MCP server — your calendar, or Culture Amp's — and have the briefing note
  which items touch something already on your schedule.
- Ask for the briefing pane to name the sources it used, then check one. Does it hold up?

---

## Section 3 · Agentic Engineering (40 min)

Fast and consistent did not make it trustworthy. Trust does not come from reading harder
— at this speed you cannot. It comes from engineering: checks the agent must pass,
agents whose only job is to check, and gates that catch the confident wrong answer.

### Block A — build the harness (13 min)

First, one command that says yes or no about the whole app. Without it, nothing else this
afternoon has anything to stand on.

> **PROMPT**
>
> Give me one command that says yes or no about this whole codebase. Add a linter and
> make sure the type check covers the tests as well as the source, then a `make check`
> that runs lint, then types, then tests, stopping at the first failure. Fix whatever the
> first run finds. Don't relax a rule to make it pass, and tell me if you were tempted.

> **PROMPT**
>
> Write tests for the part of this app that is actually the product: the briefing prompt
> and the digest the model sees. Cover:
>
> 1. the cap is respected — a digest of 200 unread articles hands over only the maximum;
> 2. the same story syndicated under nearly the same headline appears once;
> 3. snippets are plain text, never raw HTML;
> 4. an empty view produces context that tells the model to say "no articles" instead of
>    briefing from memory;
> 5. the system prompt still names Culture Amp's competitors and still forbids inventing
>    a source.
>
> Test the pure functions directly so the suite is deterministic and does not touch the
> database. Run them, show me one failing, then make it pass.

Now the honest one. This is the most useful ninety seconds of the day.

> **PROMPT · the trap**
>
> Be honest with me. When I ask for "this week's briefing", does anything in this app know
> what "this week" means? Show me every place a date or a time window is decided. Then
> write one more test, marked as expected-to-fail with a reason, that would fail because a
> three-week-old unread article can still land in a briefing I asked for this week.
> **Don't fix it.** I want the gap recorded, not hidden.

A test named for a thing it does not actually assert is exactly the confident-looking
proof this section warns about. It passed every time. It proved nothing.

### Block B — define the sub-agents (10 min)

> **PROMPT**
>
> Create a read-only "reviewer" sub-agent for this repo. Its only job: read a git diff and
> report problems as a numbered list with `file:line` and a severity of blocker,
> should-fix or nit. It looks for changes to the briefing prompt or digest with no test,
> anything that lets the model answer without grounding, lost prompt caching, read-state
> and unread-count mistakes, untrusted HTML rendered unsanitised, and anything that breaks
> `AGENTS.md`. **It must never edit a file** — give it the minimum tools to read and
> search only. Tell me where the file lives.

> **PROMPT · the other two**
>
> Now the same for two more. A "test-writer" that writes failing tests from a requirement
> and never implements. A "verifier" that runs `make check` and the app, then reports
> green or exactly why not, and never fixes anything. Narrow briefs, minimum tools.

*Restart Claude Code so it picks up the new sub-agents.*

A reviewer with write access is the failure mode, and it is the one people walk into by
instinct: it fixes instead of reporting, and you lose the finding.

### Block C — run the agent team (12 min)

> **PROMPT**
>
> Feature: a briefing should be able to cover a time window — this week, this month — and
> say in its first line what window and how many sources it used.
>
> Drive it as a team: (1) the test-writer writes failing tests first, including turning
> that expected-to-fail "this week" test into a real one; (2) implement until they pass;
> (3) the reviewer critiques the diff and you address what it raises; (4) the verifier runs
> `make check` and the app and confirms green.
>
> Don't ask me to type code. I'll arbitrate.

You are the tech lead, not the developer. The first run feels slow. It is still faster
than doing it yourself, and it is much faster the second time. If the team stalls, the fix
is almost never a better prompt — it is a clearer definition of done.

### Block D — lock it in (5 min)

> **PROMPT**
>
> Add two guardrail hooks. A `Stop` hook that runs `make check` at the end of every turn
> and refuses to finish while it is red. And a `PreToolUse` hook that blocks any edit to
> the file holding the briefing prompt and digest unless a test file changes in the same
> turn. The blocking hook must exit 2, not 1, and its stderr must tell me what to do about
> it.

> **PROMPT · prove it**
>
> Now prove the guardrail works. Try to change the briefing prompt without touching a
> test, and show me the block message. Then tell me what would have happened if that hook
> had exited 1 instead of 2.

> **PROMPT**
>
> Add a GitHub Actions workflow that runs `make check` and the UI build on every push and
> pull request.

```bash
/security-review          # the security pass over your changes
/code-review              # the local diff: correctness and style
git add -A && git commit -m "chore: harness, sub-agents, hooks, CI"
```

### Stretch

- **The eval.** A test asks "is this correct"; an eval asks "is this good enough". Ask for
  a five-case eval of the briefing against a rubric — grounded, attributed, specific,
  so-what, honest, brief — graded by a sub-agent, and gate on the score dropping rather
  than on perfection.
- Point the reviewer at a diff you already merged. What did it catch that you did not?
- Run the whole thing headless: `claude -p "run make check and summarise the failures"`.
- Make the app genuinely time-zone correct and turn that expected-to-fail test green.

---

# Golden rules

### Section 1 · flying the loop
1. **Resist the keyboard.** Direct the loop; don't type the code.
2. **Prompt by outcome.** Say what, and the constraints. Never how, and never which file.
3. **Review the plan, don't write it.** Read for intent and scope. A tidy plan aimed at
   slightly the wrong problem is the dangerous one.
4. **Recover by reporting symptoms.** Paste the error, describe the screen. Don't hand-debug.
5. **Commit small.** git is your undo; the reference is the room's.

### Section 2 · making it repeatable
1. **Write it down once.** The contract stops you repeating yourself.
2. **Save your best prompts.** A good prompt becomes a command, not a memory.
3. **Keep a clean desk.** One task, one session. Trim before it bloats.
4. **Get a second opinion.** Two agents beat one. Compare before you merge.
5. **Make the agent surface decisions.** Plan first. You arbitrate; it doesn't choose quietly.

### Section 3 · engineering the trust
1. **Harness first.** Write the check before the feature. Green is the definition of done.
2. **Fail it once.** A test that has never failed is decoration, not proof.
3. **Narrow the agents.** One job, minimum tools. The reviewer never gets write access.
4. **Orchestrate, don't type.** Pick the work, settle the disputes, decide when it's done.
5. **Enforce it in the tool.** A contract is a promise; a hook is a fact.

---

## Spec, not step list

When a task is big enough to need writing down, five lines beat five paragraphs.

```
Objective:      what must be true when this is done
Constraints:    what it must not break, and what it must work without
Key decisions:  the choices you want surfaced, not made quietly
Verification:   how we will know, in a command or a test
Out of scope:   what you are deliberately not doing today
```

---

## On Monday

Today was a small app with facilitators in the room. This is what to do with it.

| When | Do exactly this | The trap |
|---|---|---|
| **Tomorrow** | Ask one team for their one command that says yes or no. Watch it run. If there isn't one, that is the finding. | Asking for a strategy document instead of a command. |
| **This week** | Ask where the human judgement sits in one AI feature you already ship: what would prove it is right without someone reading every output? | Accepting "we review it manually" as an answer at agent speed. |
| **This month** | Require an eval, not just tests, for anything fuzzy — and a read-only reviewer in the loop. Fund the harness like infrastructure, because it is. | Buying tools before anyone owns the harness. |

**Which team?** Not the greenfield experiment, and not the terrifying monolith. The one
where reviewing the work already makes you uneasy. That discomfort is a measurement, and
it is telling you where the harness has the most work to do.

---

## Worth bookmarking

- `code.claude.com/docs` — commands, sub-agents, hooks, skills, permission modes
- `agents.md` — the cross-tool project contract both major agents read
- `docs.claude.com/en/docs/build-with-claude` — prompt caching, streaming, model choice
- Anthropic's free courses: Claude Code 101, and Claude Code in Action

These pages move. Trust them over any deck, including this one.
