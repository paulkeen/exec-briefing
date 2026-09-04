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
cp env.example .env        # add your ANTHROPIC_API_KEY (Paul Keen to provide)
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
| **Choose the model for the job** | **`/model`** |
| Make it propose before it acts | `Shift+Tab` to plan mode |
| Change what it may do unasked | `Shift+Tab` cycles the permission mode, or `/permissions` |
| Rewind a turn | `Esc Esc` (only from an empty prompt) |
| Run your own saved workflow | `/add-feature "…"` |
| Review your own diff | `/code-review`, and `/security-review` |
| Connect or sign in to a system | `/mcp` |
| Manage hooks | `/hooks` |
| A second agent in its own worktree | `claude -w <name>` (branch `worktree-<name>`) |
| Run one-shot, no conversation | `claude -p "…"` |

Two things that catch people: `Shift+Tab` **cycles**, so it often takes two
presses to land where you want; and `Esc Esc` only rewinds when the prompt is
empty.

### `/model` — the dial nobody touches

Running everything on one model is how you end up paying Opus rates to rename a
variable, or asking Haiku to choose an architecture. `/model` switches
mid-session and remembers the choice next time:

| Model | Reach for it when |
|---|---|
| **Haiku** | mechanical work — renames, boilerplate, formatting, bulk edits |
| **Sonnet** | the bulk of the building; this is the sensible default |
| **Opus** | the thinking *is* the job — architecture, trade-offs, review of someone else's design |

`/model opusplan` is the useful middle: the expensive model does the thinking,
the cheap one does the typing. `claude --model sonnet` sets it for one session
from the shell.

### Reading what it proposes

Whatever the agent tells you it is about to do — a plan, a summary, a list of
files — you are not reading it for mechanics. Those are reliable now. You are
reading it for two things:

- did it understand the actual goal, or a plausible lookalike?
- what did it assume that you never said?

A tidy answer to slightly the wrong question is the dangerous one, and it is
free to fix at this stage. `Shift+Tab` cycles into plan mode if you want it to
stop and propose rather than start.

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

Five blocks, in `~/exec-briefing-course`. The tag you just checked out has the
app but none of the discipline. You are adding the discipline.

### Block A — write the contract (8 min)

> **PROMPT**
>
> Create `CLAUDE.md` as the single project contract for this app. Include:
>
> - the commands to set up, run and check it, exactly as they work here;
> - the architecture: which file holds what, in five lines;
> - two decisions and why: that an alert is stored as a feed so it inherits all
>   the feed machinery, and that a briefing over many articles gets a capped
>   digest of headlines and snippets rather than full text;
> - one hard rule: never change the briefing prompt or the digest without adding
>   or updating a test for it.
>
> Keep it under seventy lines. A contract nobody reads is decoration.

`CLAUDE.md` is the one file Claude Code reads without being asked, which is why
the contract lives there. (You will see `AGENTS.md` in other repos — it is the
same idea under a cross-tool name, and Claude Code only picks it up if
`CLAUDE.md` imports it with a line reading `@AGENTS.md`. One file is simpler;
use two only if you are running more than one vendor's agent.)

Now prove it works. `/clear` first, so the agent has forgotten everything you
just told it.

> **PROMPT · the proof**
>
> Without me repeating myself: what is this project's rule about the briefing
> prompt, and where does the text the model sees actually get assembled?

If it answers from the contract, the contract is real. If it goes hunting
through files, your contract is too vague to be worth reading.

### Block B — codify the workflow, as a skill (8 min)

> **PROMPT**
>
> Turn my add-a-feature recipe into a **skill** at
> `.claude/skills/add-feature/SKILL.md`, so `/add-feature` runs it. The body:
>
> 1. Explore the files this feature touches; report what you found in three lines.
> 2. Plan it briefly, and surface any real decision instead of deciding it silently.
> 3. Implement it following `CLAUDE.md`.
> 4. Prove it works by running the checks and exercising the actual path.
> 5. Summarise with `git diff --stat`: what you verified, what you left out.
>
> The feature description arrives as `$ARGUMENTS`. In the frontmatter set a
> `description`, an `argument-hint`, and `disable-model-invocation: true` — I
> decide when a feature run starts, not you. Then tell me in three lines what a
> skill gives me that a file in `.claude/commands/` would not.

Restart Claude Code once, then use `/add-feature` in Block C.

You only need that restart because `.claude/skills/` did not exist when this
session started. From then on Claude Code watches the directory and picks up
edits to a skill live — worth knowing, because it means iterating on a skill is
free. Sub-agent files in `.claude/agents/` are *not* watched, so those do need a
restart, which is why Section 3 asks for one too.

If a skill's frontmatter is malformed, `/name` still works but Claude gets no
description to match on, so it will never reach for it unasked. `claude plugin
validate .claude/skills` finds that in a second.

**Commands and skills are the same mechanism now.** `.claude/commands/deploy.md`
and `.claude/skills/deploy/SKILL.md` both give you `/deploy`. Skills add three
things worth having:

| | A command | A skill |
|---|---|---|
| Invoked by you | `/add-feature` | `/add-feature` |
| Invoked by Claude when relevant | no | yes, unless you turn it off |
| Its own folder for scripts, templates, reference files | no | yes |
| Frontmatter that decides who may invoke it | no | yes |

That third row is the one that changes how you use them. A skill is not only a
saved prompt you type; it is a capability the agent can reach for on its own. So
the two kinds are used for different jobs:

- **You invoke it** — a workflow with consequences. `/add-feature`, `/deploy`,
  `/commit`. Set `disable-model-invocation: true` so Claude never decides on its
  own that your code looks ready to ship.
- **Claude invokes it** — standing knowledge that is not an action. Set
  `user-invocable: false` and it never clutters the `/` menu, and `paths:` so it
  loads only when the relevant files are in play.

The second kind is the one people miss, so build one:

> **PROMPT · the kind Claude reaches for**
>
> Now a second skill, `briefing-conventions`, for the rules that apply whenever
> anyone changes what the model sees: a test comes with every prompt change, an
> empty view must never become a briefing from memory, the cap is a cost
> decision, and anything volatile stays after the cache breakpoint. Make it
> `user-invocable: false` and scope it with `paths:` to the briefing files, so it
> loads itself when they are touched and never appears in my `/` menu. Then show
> me the difference between this skill's frontmatter and `/add-feature`'s, and
> say why each is right for its job.

You already use skills without noticing: `/code-review` and `/security-review`
are exactly this, shipped with the tool.

### Block C — grow the app with your own skill (12 min)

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

### Block D — the judgement call (6 min)

Make it stop and propose before it builds: `Shift+Tab` until the prompt says plan.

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

### Block E — reach real data with MCP (4 min)

Everything so far kept the agent inside this repo. **MCP (Model Context
Protocol)** is the standard connector that lets it read and act on a real system
— an issue tracker, a wiki, a warehouse, a calendar, your own product — through
one interface instead of a bespoke integration each.

Four reasons this matters more to you than any other move today:

1. **It is the difference between a demo and a briefing.** Right now the app
   reasons over public feeds. The version worth having also knows what your teams
   shipped this week and what customers are saying. That is not a model upgrade;
   it is a connector.
2. **The agent can act, not just read.** A briefing that files the follow-up, or
   posts itself to the leadership channel, is a different product from one that
   prints text.
3. **It is one standard, not fifteen integrations.** Every connected system uses
   the same protocol, so the cost of adding the fifth is much lower than the
   first. That is a procurement and platform question as much as an engineering
   one.
4. **It is the shortest path to your own data being AI-legible.** Whether your
   systems expose an MCP server is quietly becoming a real constraint on what
   your teams can build.

```bash
claude mcp list                                  # what is connected here
claude mcp add --transport http <name> <url>     # add one
claude mcp add --scope project <name> <url>      # writes .mcp.json, shared via git
```

Then `/mcp` inside a session to check status and sign in. Connect one server you
already have access to — Confluence, Jira, GitHub, Google Drive, your own — and
then:

> **PROMPT**
>
> You now have access to <the system you connected>. Take the briefing you just
> generated and enrich it: for each item, say whether anything in <that system>
> already relates to it — a ticket, a page, a customer conversation — and cite
> what you found. If nothing does, say so rather than reaching.

**Two things to hold onto, because they are yours to decide, not the tool's.**
A server you connect is a door you opened: it reads what it is pointed at, and a
server that fetches outside content can carry a prompt injection back to your
agent. And every connected server spends context on its tool definitions before
you type a word — enable what the task needs, not everything you own.

### If you are flying

Connect a second server and ask the briefing to reconcile the two: where does
what your teams are doing disagree with what the market is saying? That question
is the actual product.

---

## Section 3 · Agentic Engineering — 70 minutes, 42 of them in the lab

Four blocks, and a fifth if you are quick. You orchestrate; you do not type
the implementation.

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
> rendered unsanitised, and anything that breaks `CLAUDE.md`. **It must never
> edit a file** — give it the minimum tools to read and search only. Tell me
> where the file lives.

> **PROMPT · the other two**
>
> Now the same for two more. A "test-writer" that writes failing tests from a
> requirement and never implements. A "verifier" that runs `make check` and the
> app, then reports green or exactly why not, and never fixes anything. Narrow
> briefs, minimum tools.

Restart Claude Code before Block C. Unlike skills, `.claude/agents/` is not
watched for changes, so your three sub-agents do not exist until the session
reloads.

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

### Block E — more than one agent at once (if the room is ahead)

The harness is what makes this safe, which is why it is here and not in Section 2.
One agent you can watch. Three agents you cannot — so each one needs its own
copy of the repo, and each one has to come back green.

Claude Code creates the worktree for you, so you never type `git worktree add`.
What follows is the whole workflow, start to finish. Nothing after step 1 is
Claude-specific — it is ordinary git, which is exactly the point.

**What `claude -w <name>` actually does.** Three things at once: creates a git
worktree at `.claude/worktrees/<name>/`, puts it on a new branch called
`worktree-<name>`, and starts an agent inside it. Two worktrees are two separate
folders on disk, so two agents can edit "the same" file simultaneously without
touching each other.

**Step 1 — start both.** Two terminals, both starting from your main repo:

```bash
# terminal 1
cd ~/exec-briefing-course
claude -w alerts-ui           # → .claude/worktrees/alerts-ui, branch worktree-alerts-ui

# terminal 2
cd ~/exec-briefing-course
claude -w brief-window        # → .claude/worktrees/brief-window, branch worktree-brief-window
```

**Step 2 — give both the same brief.** Paste this into each session:

> **PROMPT · the same words to both agents**
>
> Implement this feature: the briefing pane should show which sources an answer
> was built from, and let me click one to open that article. Follow `CLAUDE.md`,
> and finish with `make check` green.

**Step 3 — commit inside each worktree.** Do this in both sessions before you go
anywhere near the merge. Uncommitted work will block the cleanup in step 6, and
`git diff` cannot see it from the main repo:

```bash
git add -A && git commit -m "sources in the briefing pane"
```

**Step 4 — compare, from the main repo.** Back in a third terminal, in
`~/exec-briefing-course` itself:

```bash
git diff main worktree-alerts-ui --stat
git diff main worktree-brief-window --stat
```

Note the branch names: `worktree-` **plus** the name you gave. `git diff main
alerts-ui` will just tell you there is no such branch.

**Step 5 — merge the one you pick.** There is no Claude command for this. It is
`git merge`, from the main repo, on the branch you want to keep:

```bash
git checkout main
git merge worktree-alerts-ui
```

If both branches touched the same lines and you merge both, the second merge
conflicts and you resolve it by hand like any other conflict. Usually you do not
want both — picking one is the exercise.

**Step 6 — clean up.** Delete the branch you rejected, then remove both
worktrees:

```bash
git branch -d worktree-alerts-ui              # already merged, so -d is safe
git branch -D worktree-brief-window           # not merged, so -D to force
git worktree remove .claude/worktrees/alerts-ui
git worktree remove .claude/worktrees/brief-window
git worktree prune                            # tidy any stale references
```

`git worktree list` at any point tells you what still exists and where.

**If you want more than two.** Watching two terminals is manageable; four is
not. `claude --bg "<prompt>"` starts a session in the background and prints an
id, and then:

```bash
claude agents        # every session, and what state it is in
claude attach <id>   # bring a background session into this terminal
claude logs <id>     # what it has been doing while you weren't looking
claude rm <id>       # delete the session
```

**"Which would you merge, and why?" is the entire exercise.** The code is
incidental. What you are practising is the thing your week actually looks like:
several agents producing plausible work in parallel, and a human deciding which
of it is real. Run the reviewer sub-agent over both diffs before you choose — it
is faster than reading them, and it is more honest than either agent about its
own work.

The trap: two agents that each pass `make check` can still contradict each
other. The harness proves each diff is internally sound, not that the two belong
in the same repo. That judgement is still yours, and it does not scale by adding
agents.

### If you are flying further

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

And five ideas the slides spend real time on, because they are what stop you
treating the model as magic: the prompt is one box with two voices in it; the
system prompt is a stack somebody assembled; the agent is a context window plus
tools plus a loop plus permissions; every context problem is one of four moves —
see, load, trim, reset; and `/model` decides which brain is doing the work.

**Section 2 · making it repeatable.** Write it down once. Save your best prompts
as skills. Keep a clean desk. Reach real data on purpose. Make the agent surface
decisions.

**Section 3 · engineering the trust.** Harness first. Fail it once. Narrow the
agents. Orchestrate, don't type. Enforce it in the tool. And once it is all
true, run more than one agent — never before.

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
- Skills — [code.claude.com/docs/en/skills](https://code.claude.com/docs/en/skills)
- MCP — [code.claude.com/docs/en/mcp](https://code.claude.com/docs/en/mcp)
- Hooks reference — [code.claude.com/docs/en/hooks](https://code.claude.com/docs/en/hooks)
- Sub-agents — [code.claude.com/docs/en/sub-agents](https://code.claude.com/docs/en/sub-agents)
- The Agent Skills standard, which is not Claude-specific — [agentskills.io](https://agentskills.io)
- Memory and `CLAUDE.md` — [code.claude.com/docs/en/memory](https://code.claude.com/docs/en/memory)
- Worktrees — [code.claude.com/docs/en/worktrees](https://code.claude.com/docs/en/worktrees)
- The finished app, decisions and hard rules — [`CLAUDE.md`](../CLAUDE.md)
- The two worked skills — [`.claude/skills/`](../.claude/skills)
