# Executive Briefing — Facilitator Guide

**Audience** Culture Amp's executive team.
**Format** Three and a half hours, hands-on, everyone on their own laptop.
**Slides** [`CA-exec-coding.pptx`](CA-exec-coding.pptx) — 67 slides.
**Handout** [`student-handout.md`](student-handout.md) — every prompt lives there.
This guide does not repeat them.
**Reference repo** this one. Tagged per section (see §2, and do it before the day).
**Tooling** Claude Code only. No second tool, no comparisons.

---

## 1. The idea in one paragraph

One app, three rungs of a ladder, and the room already half-owns the
first, more or less. Section 1 still teaches it properly — the loop, what the
agent actually is, the four moves on the context window — because the room's
mental model is usually thinner than its confidence. Section 2 makes the agent
repeatable: a contract it reads every session, a workflow saved as a command,
context spent on purpose, and one real decision the agent surfaces and a human
makes. Section 3 is the point of the day: you cannot read every line at agentic
speed, so you engineer the proof instead — a harness, narrow sub-agents, a
feature shipped test-first by a team of them, and hooks that make the discipline
non-optional. The app is Executive Briefing, which matters because its whole job
is to be trusted: a briefing that invents a competitor is worse than no briefing.

---

## 2. Do this before the day: cut the two tags

**This is the one prep task that will hurt if you skip it, and it is not a
one-liner.** Sections 2 and 3 both start from a tag. That does two jobs: nobody
is ever stranded on their own half-finished app, and — the part that is easy to
get wrong — **each tag must not already contain what that section is supposed to
build.** `main` is the finished app, so a tag cut carelessly from it leaves the
room re-implementing features that are already there.

### What each tag must not contain

| Tag | Starts Section | Must NOT contain |
|---|---|---|
| `course/section-2` | 2 | `AGENTS.md`, `CLAUDE.md`, `.claude/`, `server/tests/`, `.github/`, the `check`/`typecheck`/`test` scripts — **and** the alerts feature and the digest cap, because blocks C and D build those |
| `course/section-3` | 3 | `.claude/agents/`, `.claude/hooks/`, `.claude/settings.json`, `server/tests/`, `.github/`, the `check`/`typecheck`/`test` scripts |

`course/section-3` keeps `AGENTS.md`, `CLAUDE.md`, `.claude/commands/add-feature.md`,
the alerts feature and the digest cap. That is exactly the output of Section 2, so
anyone who fell behind can pick up where the room is.

### The mechanical half

```bash
git checkout -b course-prep main

# --- section 2 starting point ---
git rm -rq AGENTS.md CLAUDE.md .claude server/tests .github
# then, by hand:
#   package.json  — drop the check / typecheck / test scripts and the oxlint dep
#   Makefile      — drop the check / lint / test / typecheck targets
git commit -am "course: section 2 starting point"
```

### The half that needs a real code change

Reverting the alerts feature and the digest cap is not a `git rm`. Do it as a
proper commit, on this branch, before you tag:

**Alerts back to hard-coded.** In `server/src/alerts.ts`, drop the `region` and
`freshness` parameters from the URL builder. In `server/src/feeds.ts` and
`server/src/routes/feeds.ts`, remove the add/edit-alert paths. In
`web/src/components/Sidebar.tsx` and `AdminModal.tsx`, remove the alerts section
and its editor. Cut `assets/Briefing_Alerts.json` down to two entries and drop
the `region` and `freshness` keys. Leave the `kind='alerts'` feed row intact —
that decision is the one Section 2 Block C's prompt asks the agent to
*discover*, and it is the best moment in that block.

**The digest back to full text.** In `server/src/briefing.ts`, delete
`dedupeByTitle()` and have `buildDigest()` send full article text with no cap. In
`server/src/config.ts`, remove `maxContextArticles`. In
`server/src/routes/briefing.ts`, remove the `cache_control` breakpoint. This is
what makes Block D's cost comparison real rather than theatre.

```bash
git commit -am "course: revert alerts and the digest cap for section 2"
git tag course/section-2

# --- section 3 starting point: replay section 2's output ---
git checkout main -- AGENTS.md CLAUDE.md .claude/commands/add-feature.md \
  server/src/alerts.ts server/src/briefing.ts server/src/config.ts \
  server/src/routes/briefing.ts server/src/routes/feeds.ts server/src/feeds.ts \
  web/src/components/Sidebar.tsx web/src/components/AdminModal.tsx \
  assets/Briefing_Alerts.json
git commit -m "course: section 3 starting point"
git tag course/section-3

git checkout main
git push origin course/section-2 course/section-3
```

Then **verify both tags from a clean clone in a fresh folder**: `make setup`,
`make dev`, click through the app, and confirm `make check` does *not* exist. A
tag that does not start is worse than no tag, and a tag that already contains the
exercise is worse still.

Budget an hour for this, not ten minutes.

---

## 3. Run of session

Times assume a 09:00 start. **Segment lengths are what matter**, not the clock.

| Time | Segment | Minutes |
|---|---|---|
| 09:00 | Welcome, Acknowledgement of Country, introductions | 5 |
| 09:05 | Setup check — one command, every laptop | 5 |
| 09:10 | **Section 1 · Vibe Coding** | 40 |
| 09:50 | Reset — everyone onto `course/section-2` | 5 |
| 09:55 | **Section 2 · Vibe Engineering** | 60 |
| 10:55 | Break | 10 |
| 11:05 | **Section 3 · Agentic Engineering** | 70 |
| 12:15 | Showcase and close | 10 |
| 12:25 | End | |

**205 minutes — three hours and twenty-five, not three.** The deck now carries
the full Section 1 teaching set and four extra reference slides in Section 3, so
say the longer number out loud when you book the room. If you must land on 180,
the two cheapest cuts are Section 3's lab from 42 minutes to 30, and Section 1's
lab from 14 to 8 — in that order. Do not cut Section 3's teaching.

There is no agenda slide any more, on purpose: this table is the only place the
times live, so changing them is a one-line edit here rather than a rebuild.

**Acknowledgement of Country.** The slide carries the general form on purpose.
Name the Traditional Owners of wherever you are actually delivering, out loud.
Do not read the slide and leave it at that.

**Introductions.** Ask: *what is the one thing you wish you had known before
Monday morning?* It takes ninety seconds and it sets up the app.

---

## 4. What each section is for

| Section | They stop | They learn | On the app |
|---|---|---|---|
| 1 · Vibe Coding | reaching for the keyboard | the loop, what an agent is, context, plan review, symptom reporting | it runs, on their own machine, mostly |
| 2 · Vibe Engineering | re-explaining themselves | contracts, commands, deliberate context, arbitrating a real trade-off | alerts become a real feature; the digest cap is chosen, not inherited |
| 3 · Agentic Engineering | trusting output by eye | harness, narrow sub-agents, agent teams, hooks, evals | hardened: tests, three sub-agents, a feature shipped test-first, hooks, CI |

The transferable content is Section 3. If you are running late, take it out of
Section 2, never out of Section 3.

---

## 5. Welcome and setup check (10 min)

Slides 1–7. Move fast; these are thirty-second slides. Slide 6, *what you'll walk
away with*, is the one to linger on — it is the slide that tells an exec why they
are in the room rather than delegating it.

The one thing to land: **you will not all finish Section 1, and that is the
design.** Say it before they start, not after they fail. Slide 7 exists for this.

Then the setup check, and mean it:

```bash
claude --version && node --version && npm --version && git --version
```

Anyone missing one gets fixed now, or pairs with a neighbour for the whole
session. Do not let a tooling problem surface at 10:45.

---

## 6. Section 1 · Vibe Coding (40 min), and the reset (5 min)

### Teach (26 min) — slides 8–24

Seventeen slides, about ninety seconds each. The shape: what vibe coding is
(10), the loop (11), what an agent actually is (12), then the two slides that do
the most work in the whole section — **one box, two voices** (13) and **context
engineering** (14). Those two are why an exec stops treating the model as
magic: the prompt is a stack somebody assembled, and RAG, MCP and memory files
are all just ways of writing a better system prompt. If you are short on time,
protect those two and cut *what changed in a year* (23).

Slide 15 is the rule for the section: **resist the keyboard.** Say the second
half out loud — this is harder for the people in the room who are still good at
writing code, and that is most of them.

Slides 19 and 20, the cockpit and the fuel gauge, pay back the context stack
from slide 14: four moves, and a gauge that tells you which one to reach for.
Land those as a pair.

Slide 24 collects the five rules. Read them; don't explain them again.

### Lab (14 min) — slide 25

Handout, Section 1, blocks A to D.

Block B is deliberately over-ambitious. The agent will not finish a working
backend and frontend in seven minutes, and you should not pretend otherwise. The
learning is entirely in the plan review: watch the plan come back, and ask the
room whether the agent understood that *an alert is just another feed* or whether
it is about to build a parallel system. Most will get the second answer. That is
the moment.

Nine minutes in, call block C whether or not anything is broken. Something will
be. Slide 26 closes the section: nobody is behind, the typing got automated and
the judgement did not.

### The reset (5 min)

Everyone, together, out loud:

```bash
cd ~/exec-briefing-course && git checkout course/section-2 && make dev
```

Wait until the room confirms it runs. Section 2 does not start until it does.

---

## 7. Section 2 · Vibe Engineering (60 min)

### Teach (17 min) — slides 27–39

Slides 31 to 35 are the five moves, about ninety seconds each. Slides 27 to 30
are thirty seconds each. That leaves four minutes for slide 36, which is where
they belong.

**Move 1, the contract.** The line that lands: *a contract is a promise, and a
promise is what you have instead of enforcement.* It sets up Section 3's hook
slide, which is the same idea with teeth.

**Move 4, worktrees.** Optional if you are behind. Nobody's day is worse for
skipping it.

**Move 5, MCP.** Keep it concrete and Culture Amp specific: one system this team
already reads, cited in the briefing alongside the feeds. Then the permissions
line, because an exec room hears "connect it to everything" and someone in it
owns that risk.

**Slide 36, the judgement call.** This is the most persuasive thing you will say
in Section 2. Make the agent produce a per-briefing cost in dollars during the
lab and read it out. The decision is not interesting in the abstract; it is
interesting when the difference between two defensible architectures is a number
on the screen.

One caveat you must say out loud, because it is the same lesson as Section 3:
**the agent does not reliably know current prices.** Have someone open
[anthropic.com/pricing](https://www.anthropic.com/pricing) and check the
per-token rate the agent used before anyone believes the total. A room that
catches its own agent inventing a price has learned more than a room that got a
tidy number.

### Lab (38 min) — slide 39

Handout, Section 2, blocks A to D. Nine, seven, fourteen, eight.

Block A's second prompt is the one that teaches. After `/clear`, if the agent
answers the rule from `AGENTS.md`, the contract is real. If it starts grepping,
their contract is too vague to be worth reading, and that is a better lesson than
a contract that happened to work.

Block C is where the time goes and where the time gets lost. Thirty minutes into
the lab, tell the room to wrap C wherever it is and move to D. D is the block
they will still be talking about next week; C is just a feature.

### Reflect (5 min)

Two questions, hands up:

1. Who got a cost number they did not expect? What was it?
2. Whose contract failed the `/clear` test?

The second question is the useful one. Answer it honestly yourself if nobody
volunteers.

---

## 8. Section 3 · Agentic Engineering (65 min)

### The core idea

Reading harder does not scale. The agent out-types you fifty to one, your
attention fades by the third diff, and a confident plausible bug reads as
correct. So you stop being the line reviewer and become the person who designs
how correctness gets proved. That is the whole section and it is the one thing
this room can act on with their own teams on Monday.

### Teach (26 min) — slides 42–63

Four moves, plus the trap and the evals slide.

**Slide 49, the tests are the spec.** The prompt is on the slide. Point out that
the tests are over `server/src/briefing.ts`, which holds the system prompt and
the digest. In this app the prompt *is* the product, so the tests are the spec in
the most literal sense.

**Slide 50, the "this week" trap.** Teach this. Do not fix it.

The setup: ask for this week's briefing. It comes back beautifully written. Every
article it cites is real. Nothing is fabricated. And it is wrong, because nothing
in the app knows what "this week" means, so a three-week-old unread article is
sitting in it. Then the point, which is the whole reason this room is in the
building: **no amount of reading the output would have caught that, and no amount
of reading the code would have either — but one test would.**

Then say what to do with a gap you are not going to close today: record it as an
expected-to-fail test with the reason in the comment. A recorded gap survives a
refactor. A note in your head does not. Section 3's lab closes it.

**Slides 51 to 53, the sub-agents.** The line worth landing: *a reviewer with no
write access gives more honest reviews.* One with write access fixes things
quietly instead of reporting them, and you lose the finding.

**Slide 59, exit codes.** This is the slide people thank you for. Unix says 1
means failure; a policy hook that exits 1 enforces nothing at all. Exit 2 blocks,
and stderr becomes the reason handed back to the agent. Say the numbers twice.

**Slide 61, evals.** For an exec audience this is the most portable idea in the
session, because most of what their teams are shipping on models has no correct
answer. A test asks *is this correct*; an eval asks *is this good enough* and
answers with a number. Gate on the score dropping, not on perfection.

### Lab (42 min) — slide 64

Handout, Section 3, blocks A to D. Thirteen, nine, fourteen, six.

Block A ends with the trap prompt. Do not let anyone fix it.

Block D's second prompt is the best ninety seconds of the lab: they try to edit
the briefing prompt without a test and get blocked by their own hook. If a hook
does not fire, hand them the working version from §11 rather than debugging it in
front of the room. The lesson is that enforcement beats intention, not that JSON
is fiddly.

If you are behind: cut block D to four minutes by dropping CI, or cut block C to
ten by giving them the reviewer's findings yourself. Never cut D entirely.

### Reflect (3 min)

One question: **what is the first thing you would ask your team for on Monday?**
Take three answers. If nobody says "the harness", say it for them.

---

## 9. Showcase and close (10 min)

Two or three people show one thing, three minutes total. Best material is
usually somebody's hook message, or a reviewer finding that was actually right.

Then slides 65 to 67. Land the close on slide 66, not 67: this week, ask for the
harness. This month, one sub-agent and one hook. This quarter, CI, an eval, and a
named owner. Start where the diffs already make someone nervous.

The last thing to say, and it is on slide 67: the sign-off is still theirs.
Automate the generation, automate the verification, keep the accountability
human.

---

## 10. Facilitator checklist

**Three days before**

- Send the handout. Ask for a one-line reply confirming the four version checks.
- Confirm the two tags exist and each one runs from a clean clone.
- Re-verify the command map in §"The command map" of the handout against the
  version of Claude Code you will be using. It changes.
- Ask everyone to bring one competitor or topic they want tracked.

**The day before**

```bash
git clone https://github.com/paulkeen/exec-briefing.git verify && cd verify
make setup && cp env.example .env      # add a key
make check                             # must be green
make dev                               # confirm the briefing pane streams
git checkout course/section-2 && make setup && make dev    # and again
git checkout course/section-3 && make setup && make dev    # and again
```

**On the morning**

- Slides on the second screen, terminal on the first, font at a size the back row
  can read.
- Your own `~/exec-briefing` folder deleted, so Section 1 is real for you too.
- A phone hotspot, in case the venue blocks feed hosts.

**During every section**

- Say the section's one rule out loud before the lab, not during it (slides 15,
  38 and 63).
- Call time on the lab yourself. Nobody stops on their own.
- Name the block someone is behind on and point them at the tag. Out loud, so it
  is normalised rather than a confession.

---

## 11. If the room goes wrong

| Symptom | Do this |
|---|---|
| Feeds do not fetch — corporate TLS proxy | `ALLOW_INSECURE_TLS=true` in `.env`. This exists in the course repo only; a self-built Section 1 app will not have it, so for those, move the person on to the reset early. |
| Feed hosts blocked outright | Share a pre-populated `data/briefing.db` on a USB drive. Build one the day before. |
| Someone has no API key | The left-hand side works fully without one; the briefing pane says what is missing. Pair them for the briefing blocks. |
| `make setup` fails on Node 18 | They ignored the pre-work. Pair them; do not debug node versions in the room. |
| A hook does not fire, or `settings.json` is malformed | Hand them the working pair below. Twenty seconds, not five minutes. |
| The agent team stalls in block C | It is almost never the prompt. Ask them to state the definition of done in one sentence, then paste that. |
| Section 2 overran and it is 10:50 | Cut Section 2's reflect and go straight into 3. Everyone checks out `course/section-3`. |
| Someone finished everything at 11:20 | Point them at the eval stretch in the handout. It is the best thing in the document. |

**The answer key.** When block D's hooks will not behave, these two files are in
this repo already and are the fastest way to unblock someone:

- [`.claude/settings.json`](../.claude/settings.json) — the `Stop` and
  `PreToolUse` wiring.
- [`.claude/hooks/guard_briefing.mjs`](../.claude/hooks/guard_briefing.mjs) — the
  guardrail, including the `exit 2` that makes it enforcement and the
  no-commits-yet case that would otherwise wave every edit through.

The sub-agents and the `/add-feature` command are in
[`.claude/agents/`](../.claude/agents) and
[`.claude/commands/`](../.claude/commands) for the same reason. Note there are
**four** agents in there, not three: `test-writer`, `reviewer` and `verifier` are
what block B builds, and `briefing-grader` is the finished answer to the eval
stretch. Don't hand that one out until somebody has tried it.

---

## 12. Lines worth keeping

Not a script. These are the six that do the work.

- Resist the keyboard. Direct the loop; don't type the code.
- A contract is a promise. A hook is a fact.
- A test that has never failed is decoration, not proof.
- A reviewer with no write access gives more honest reviews.
- Context isn't shared. It is passed, and only what you pass exists.
- If you cannot test it, score it. If you cannot score it, don't automate it.
