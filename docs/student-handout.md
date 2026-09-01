# Executive Briefing — Student Handout

**Agentic Engineering for the Culture Amp exec team · one app, three rungs**

Everything you need to paste is in here. Bring a laptop you can install on.

---

## Before the session — ten minutes, once

**1. Install Claude Code and log in.**

```bash
npm install -g @anthropic-ai/claude-code
claude          # follow the login prompt, then /exit
```

**2. Prove your tooling.** Each of these must print a version, not an error.

```bash
claude --version
node --version      # 20 or newer; 22 is what you want in 2026
npm --version       # 10 or newer
git --version
```

**3. Get an Anthropic API key** from
[console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys).

This is **not** the same thing as your Claude Code login. Claude Code is how *you*
talk to Claude. The API key is how *the app you build* talks to Claude. You need
both.

The key goes in a gitignored `.env`, and every model call goes through the app's
own server, so the key never reaches the browser and never reaches git. It does
of course travel to Anthropic on every briefing — that is the point of a key.
Treat it like any other production credential.

**4. Clone the net.** You will use this in Sections 2 and 3 whatever happens in
Section 1.

```bash
git clone https://github.com/paulkeen/exec-briefing.git ~/exec-briefing-course
cd ~/exec-briefing-course
make setup
cp env.example .env        # add your ANTHROPIC_API_KEY
make dev                   # confirm it runs, then Ctrl-C
```

Reply to the invite with one line confirming all four versions printed. If
something failed, say so before the day rather than on it.

---

## Two folders. Know which is which

| | Where | What it is |
|---|---|---|
| **Your app** | `~/exec-briefing` | What you build in Section 1, from an empty folder. Yours. |
| **The course repo** | `~/exec-briefing-course` | The working app. Sections 2 and 3 happen here, starting from a tag. |

Section 1 is deliberately over-ambitious, and most of the room will not finish
it. That is fine and it is the design. At 09:50 everyone moves to the course repo
so that Sections 2 and 3 start on identical, working code.

---

## The command map

| You want to | Type |
|---|---|
| See what the agent is holding | `/context` |
| Load a specific file into context | `@server/src/briefing.ts` |
| Summarise away what is stale | `/compact` |
| Start clean | `/clear` |
| Plan before acting | `Shift+Tab` cycles the mode, or `/plan` |
| Change what it may do unasked | `Shift+Tab` cycles the permission mode |
| Rewind a turn | `Esc Esc` (only from an empty prompt) |
| Run your own saved workflow | `/add-feature "…"` |
| Review your own diff | `/security-review` |
| Manage hooks | `/hooks` |
| Run one-shot, no conversation | `claude -p "…"` |

Two things that catch people: `Shift+Tab` **cycles**, so it often takes two
presses to land where you want; and `Esc Esc` only rewinds when the prompt is
empty.

---

# The prompts

Paste them as written the first time. Argue with them the second time.

---

## Section 1 · Vibe Coding — 40 minutes, 14 of them in the lab

Four blocks. Nobody is expected to finish.

### Block A — prove the tooling (2 min)

```bash
claude --version && node --version && npm --version && git --version
mkdir ~/exec-briefing && cd ~/exec-briefing && git init
claude
```

If any of those four failed, stop and put your hand up now rather than at 09:45.

### Block B — one prompt, one app (7 min)

> **PROMPT**
>
> Build the first slice of an app called **Executive Briefing** in this empty
> folder. It is for Culture Amp's executive team: news on the left, an
> AI-written briefing on the right. Today, build only the left.
>
> Backend: Node, TypeScript, Express, SQLite via better-sqlite3, and rss-parser.
> It subscribes to RSS feeds, caches the articles in SQLite, tracks read and
> unread, and refreshes in the background without blocking startup. A feed that
> fails to fetch must never crash a refresh — record the error against the feed
> and carry on.
>
> Seed it with Josh Bersin (https://joshbersin.com/feed/), HR Dive
> (https://www.hrdive.com/feeds/news/) and MIT Sloan Management Review
> (https://sloanreview.mit.edu/feed/). Also seed one keyword alert — "Culture
> Amp" — as a Google News search feed, so it uses exactly the same fetching and
> read-state machinery as a subscription.
>
> Frontend: React, TypeScript, Vite, Tailwind. Sources on the left, the article
> list and reader on the right. Leave a visibly empty pane where the briefing
> will go; we build that later.
>
> Give me `make setup` and `make dev` targets that actually work, and proxy
> `/api` through the Vite dev server so I never think about CORS.
>
> **Show me a plan before you write anything.**

**Read the plan before you approve it.** Not the file list — the intent. Did it
understand that an alert is just another feed, or is it about to build a second
system? Is it about to touch more than you asked for? What did it assume that
you never said?

Then:

```bash
make setup && make dev
```

### Block C — report symptoms (3 min)

It will break. Do not open the file.

> **PROMPT**
>
> The app won't start, or the page is blank. Here is the terminal output, and
> what I see on screen:
>
> `<paste the full error, then one line describing the screen>`
>
> Diagnose and fix it. Don't ask me to open files — you have them.

Say what you saw. Never say what to change.

### Block D — commit it (2 min)

> **PROMPT**
>
> Commit this with a sensible message.

However far you got. That commit is your undo.

### Then everyone resets

```bash
cd ~/exec-briefing-course
git checkout course/section-2
make dev            # confirm it runs, then Ctrl-C
```

Section 2 starts here, on working code, for everybody.

---

## Section 2 · Vibe Engineering — 60 minutes, 38 of them in the lab

Four blocks, in `~/exec-briefing-course`. The tag you just checked out has the
app but none of the discipline. You are adding the discipline.

### Block A — write the contract (9 min)

> **PROMPT**
>
> Create `AGENTS.md` as the single project contract for this app. Include:
>
> - the commands to set up, run and check it, exactly as they work here;
> - the architecture: which file holds what, in five lines;
> - two decisions and why: that an alert is stored as a feed so it inherits all
>   the feed machinery, and that a briefing over many articles gets a capped
>   digest of headlines and snippets rather than full text;
> - one hard rule: never change the briefing prompt or the digest without adding
>   or updating a test for it.
>
> Then make `CLAUDE.md` a one-line import of it: `@AGENTS.md`
>
> Keep it under seventy lines. A contract nobody reads is decoration.

Now prove it works. `/clear` first, so the agent has forgotten everything you
just told it.

> **PROMPT · the proof**
>
> Without me repeating myself: what is this project's rule about the briefing
> prompt, and where does the text the model sees actually get assembled?

If it answers from the contract, the contract is real. If it goes hunting
through files, your contract is too vague to be worth reading.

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
> The feature description arrives as an argument. Put it in `.claude/commands/`,
> or as a skill in `.claude/skills/add-feature/SKILL.md` if that is now the
> recommended home — tell me which mechanism the version I'm running prefers,
> and why.

### Block C — grow the app with your own command (14 min)

> **PROMPT**
>
> `/add-feature` Alerts should be a first-class part of the app, not a hard-coded
> search. I want a section in the sidebar for them, separate from subscribed
> sources, where I can add a company or topic to track, choose a region, and
> choose how far back to look — anything, a day, a week, a month, a year.
> Editing a topic must keep the news I have already collected for it. Add
> whatever migration that needs. Before you code, tell me how you will keep the
> alert URL building testable without a database.

Add the competitor or topic you brought with you as a second alert.

### Block D — the judgement call (8 min)

Plan mode on first: `Shift+Tab` until it says plan.

> **PROMPT**
>
> Plan how a briefing over a whole category gets its context. Before writing any
> code, lay out the options — send the full text of every unread article, send a
> capped digest of headlines and snippets, or summarise each article first and
> brief over the summaries — with the trade-off of each in cost, latency and
> quality. Tell me roughly what each would cost per briefing at today's prices
> for the model we are using, and how many articles each could cover. Recommend
> one. Wait for my decision.

Then check the number before you believe it. The agent does not reliably know
current prices — open [anthropic.com/pricing](https://www.anthropic.com/pricing)
and confirm the per-token rate it used. This is the same failure mode Section 3
is about, arriving early and in your own lab.

> **PROMPT · after you decide**
>
> Implement the option I chose. Make the cap a single named constant so I can
> change my mind later, deduplicate stories that arrive from several
> publications under nearly the same headline, and cache the part of the prompt
> that does not change between my follow-up questions so a second question about
> the same view is cheap. Show me the token counts before and after.

### If you are flying

```bash
git worktree add ../exec-briefing-alt -b alt      # a second agent, its own folder
```

Give both agents the same feature. Then `git diff main alt --stat` and decide
which one you would merge, and why. Or connect one MCP server you already use
and have the agent reach past your files.

---

## Section 3 · Agentic Engineering — 65 minutes, 42 of them in the lab

Four blocks. You orchestrate; you do not type the implementation.

Behind, or your Section 2 work is in a mess? `git checkout course/section-3`
and start clean. Using the net is expected.

### Block A — build the harness (13 min)

> **PROMPT**
>
> Give me one command that says yes or no about this whole codebase. Add a
> linter, and make sure the type check covers the tests as well as the source,
> then a `make check` that runs lint, then types, then tests, stopping at the
> first failure. Fix whatever the first run finds. Don't relax a rule to make it
> pass, and tell me if you were tempted.

> **PROMPT**
>
> Write tests for the part of this app that is actually the product: the
> briefing prompt and the digest the model sees. Cover:
>
> 1. the cap is respected — a digest of 200 unread articles hands over only the maximum;
> 2. the same story syndicated under nearly the same headline appears once;
> 3. snippets are plain text, never raw HTML;
> 4. an empty view produces context that tells the model to say "no articles"
>    instead of briefing from memory;
> 5. the system prompt still names Culture Amp's competitors and still forbids
>    inventing a source.
>
> Test the pure functions directly so the suite is deterministic and never
> touches the database. Run them, show me one failing, then make it pass.

> **PROMPT · the trap**
>
> Be honest with me. When I ask for "this week's briefing", does anything in
> this app know what "this week" means? Show me every place a date or a time
> window is decided. Then write one more test, marked as expected-to-fail with a
> reason, that would fail because a three-week-old unread article can still land
> in a briefing I asked for this week. **Don't fix it.** I want the gap
> recorded, not hidden.

That last one is the whole section in ninety seconds. The briefing read
perfectly. Every article it cited was real. And the answer to the question you
asked was wrong.

### Block B — define the sub-agents (9 min)

> **PROMPT**
>
> Create a read-only "reviewer" sub-agent for this repo. Its only job: read a git
> diff and report problems as a numbered list with `file:line` and a severity of
> blocker, should-fix or nit. It looks for changes to the briefing prompt or
> digest with no test, anything that lets the model answer without grounding,
> lost prompt caching, read-state and unread-count mistakes, untrusted HTML
> rendered unsanitised, and anything that breaks `AGENTS.md`. **It must never
> edit a file** — give it the minimum tools to read and search only. Tell me
> where the file lives.

> **PROMPT · the other two**
>
> Now the same for two more. A "test-writer" that writes failing tests from a
> requirement and never implements. A "verifier" that runs `make check` and the
> app, then reports green or exactly why not, and never fixes anything. Narrow
> briefs, minimum tools.

### Block C — run the agent team (14 min)

> **PROMPT**
>
> Feature: a briefing should be able to cover a time window — this week, this
> month — and say in its first line what window it used and how many sources.
>
> Drive it as a team: (1) the test-writer writes failing tests first, including
> turning that expected-to-fail "this week" test into a real one; (2) implement
> until they pass; (3) the reviewer critiques the diff and you address what it
> raises; (4) the verifier runs `make check` and the app and confirms green.
>
> Don't ask me to type code. I'll arbitrate.

If it stalls, the fix is almost never a better prompt. It is a clearer
definition of done.

### Block D — lock it in (6 min)

> **PROMPT**
>
> Add two guardrail hooks. A `Stop` hook that runs `make check` at the end of
> every turn and refuses to finish while it is red. And a `PreToolUse` hook that
> blocks any edit to the file holding the briefing prompt and digest unless a
> test file changes in the same turn. The blocking hook must exit 2, not 1, and
> its stderr must tell me what to do about it.

> **PROMPT · prove it**
>
> Now prove the guardrail works. Try to change the briefing prompt without
> touching a test, and show me the block message. Then tell me what would have
> happened if that hook had exited 1 instead of 2.

> **PROMPT**
>
> Add a GitHub Actions workflow that runs `make check` and the UI build on every
> push and pull request.

In Claude Code:

```
/security-review
```

Then, in the shell:

```bash
git add -A && git commit -m "chore: harness, sub-agents, hooks, CI"
```

### If you are flying

The eval. This is the one that changes how you think about shipping anything
built on a model.

> **PROMPT**
>
> A test asks "is this correct". For a briefing there is no correct answer, so
> build an eval instead. Write five saved digests as fixtures, and a rubric with
> six dimensions scored 0 to 2: grounded, attributed, specific, so-what, honest,
> brief. Then a read-only sub-agent that scores a briefing against the rubric
> and reports the six scores, a total out of twelve, and the single biggest
> weakness with the offending sentence quoted. Any ungrounded claim caps the
> total at 5, whatever the writing is like. Explain how I would gate CI on the
> score dropping rather than on perfection.

---

# Golden rules

Five per section. Read them once now; you will recognise them when you need them.

**Section 1 · flying the loop.** Resist the keyboard. Prompt by outcome. Review
the plan, not the steps. Recover by reporting symptoms. Commit small.

And four ideas the slides spend real time on, because they are what stop you
treating the model as magic: the prompt is one box with two voices in it; the
system prompt is a stack somebody assembled; the agent is a context window plus
tools plus a loop plus permissions; and every context problem is one of four
moves — see, load, trim, reset.

**Section 2 · making it repeatable.** Write it down once. Save your best
prompts. Keep a clean desk. Get a second opinion. Make the agent surface
decisions.

**Section 3 · engineering the trust.** Harness first. Fail it once. Narrow the
agents. Orchestrate, don't type. Enforce it in the tool.

---

## Spec, not step list

The shape of a prompt that works, whatever the task:

```
Goal        one sentence about what must be true when this is done
Constraints the rules it must not break
Interfaces  what already exists that it must fit into
Proof       how we will both know it worked
Out of scope what you are not to touch
```

No filenames. No mechanics. If you find yourself naming a function, you have
gone back to typing code with extra steps.

---

## On Monday

**This week.** Ask one team for the harness: one repo, one command, lint and
types and tests. Ask to watch it fail once.

**This month.** Fund one read-only reviewer sub-agent, and one hook that blocks
the mistake your team keeps making.

**This quarter.** Harness into CI, an eval for anything tests cannot judge, and
a named owner. Start where the diffs already make someone nervous.

---

## Worth bookmarking

- Claude Code docs — [code.claude.com/docs](https://code.claude.com/docs)
- Hooks reference — [code.claude.com/docs/en/hooks](https://code.claude.com/docs/en/hooks)
- Sub-agents — [code.claude.com/docs/en/sub-agents](https://code.claude.com/docs/en/sub-agents)
- The finished app, decisions and hard rules — [`AGENTS.md`](../AGENTS.md)
