# Executive Briefing — Facilitator Guide

**Agentic Engineering for the Culture Amp executive team**
Three hours · two sections that matter · one app they build themselves

- **Audience:** Culture Amp's executive team. They can already vibe code. Do not teach
  them what an agent is.
- **Format:** three hours, door to door. 170 minutes of content, one 10-minute break.
- **Shape:** one app — **Executive Briefing** — built from an empty folder, then engineered.
- **Student handout:** `CultureAmp-Executive-Briefing-Student-Handout.docx` (generated
  from `docs/student-handout.md`). Every prompt lives there. This guide does not repeat
  them, it tells you what to do while they run.
- **Reference repo:** [github.com/paulkeen/exec-briefing](https://github.com/paulkeen/exec-briefing). The finished app, the
  safety net, and the worked example. Not the starting point.
- **Tooling:** Claude Code only. Codex gets one sentence. This is a deliberate cut — in a
  three-hour session, showing two toolchains costs more than it teaches, and Culture Amp's
  own tooling is Claude.

---

## 1. The idea in one paragraph

Each participant builds one app and builds it three times over. In the first half hour they
make it work without caring how — the part they can already do, run fast and deliberately
under-resourced. Then they make the tool that makes it work behave the same way every
time. Then they stop trusting the agent and start engineering around it: a harness, three
narrow sub-agents, a team of agents that ships a feature under test-first discipline, and
two hooks that cannot be talked out of.

The promise: the app gets built either way, and an executive leaves able to ask their
teams a better question than "are you using AI?"

## 2. Why this shape, for this audience

| Section | What they stop doing | What they learn to do | Their relationship to the work |
|---|---|---|---|
| **1 · Vibe Coding** (fast pass) | Nothing new. This is the warm-up. | Get a real app standing in one prompt, and read a plan critically. | They run it and react. |
| **2 · Vibe Engineering** | Re-explaining themselves every session | Configure the tool so the agent behaves the same way every time | They shape the rules it follows. |
| **3 · Agentic Engineering** | Trusting output by eye | Build the harness, the narrow agents and the gates that prove it | They design the system that produces and checks the work. |

The names matter. Vibe coding is *using* the tool. Vibe engineering is *deliberate,
repeatable* use of it. Agentic engineering is the discipline of building software where
agents do the work and the engineering goes into making that trustworthy.

**Say this in the welcome, because it is why they are in the room:** the part of the job
that was automated is producing the work. The part that was not is deciding what "right"
means and proving it. Every move today is a way of writing that judgement down where a
machine can enforce it.

## 3. The project: Executive Briefing

News on the left, an AI-written briefing on the right. HR tech, AI, future of work and
market sources, plus keyword alerts on Culture Amp and its competitors.

The domain does the teaching for you:

- **They are the user.** Nobody has to imagine who this is for, and the quality bar is
  their own.
- **It has a real cost decision.** A briefing over 160 articles costs money and time. The
  digest-versus-full-text choice in Section 2 is a genuine trade-off with a dollar figure.
- **It can be confidently wrong.** A briefing that invents a funding round is exactly the
  failure that reading harder does not catch. Section 3 has something real to bite on.
- **It has an honest gap.** Nothing in the app knows what "this week" means. That gap is
  the best ninety seconds of the afternoon.

### The build arc

- **End of Section 1:** a running app in their own folder. Sources on the left, a streaming
  briefing on the right, `make dev` works. Ugly is fine.
- **End of Section 2:** a project contract, a reusable `/add-feature`, alerts as a
  first-class feature with region and freshness, saved briefings, and a deliberate,
  costed decision about what the model gets to see.
- **End of Section 3:** one `make check`, a real suite, a recorded gap, three sub-agents, a
  feature shipped by an agent team, two guardrail hooks, and CI.

### The stack they will end up with

```
server/    Express + TypeScript + SQLite (better-sqlite3) + rss-parser + @anthropic-ai/sdk
web/       React + TypeScript + Vite + Tailwind
Makefile   make setup | dev | check
```

They ask for the Makefile in the very first prompt, which is why `make dev` and
`make check` are true in their repo from the first half hour onwards — the handout and the
hooks assume both all day.

## 4. Run of day

Times shown from a 09:00 start. The segment lengths are what matter; they sum to 180.

| Time | Segment | Min |
|---|---|---|
| 08:45 | Room opens. Setup help for anyone whose toolchain is not ready | — |
| 09:00 | Welcome and framing | 8 |
| 09:08 | **Section 1 · Stand it up** — teach 8 / lab 24 | 32 |
| 09:40 | **Section 2 · Vibe Engineering** — teach 15 / lab 35 / reflect 5 | 55 |
| 10:35 | Break | 10 |
| 10:45 | **Section 3 · Agentic Engineering** — teach 18 / lab 40 / reflect 7 | 65 |
| 11:50 | Showcase and close | 10 |
| 12:00 | End | |

**Protect the labs.** If the room is slow to settle, take it out of the framing, never out
of Section 3's lab. Section 3 is why they came, even if they think they came for Section 1.

## 5. Pre-work, and what you owe them

Strict, and chased by name. An exec calendar is the enemy here: send it early and confirm
individually.

- Send the handout **at least three days ahead** — the `.docx` in `docs/`. Ask for a
  one-line reply confirming the four version checks pass.
- Two things they must have that a laptop does not come with: a working `claude` login,
  and an **Anthropic API key** for the app itself. People conflate the two — say it twice.
- Have them clone and run the reference repo before the day. Two minutes then, five
  stressful minutes at 09:35.
- Ask everyone to bring one company or topic they want on their radar. They seed an alert
  with it in Section 1, and it is what they will actually demo at the close.
- **Re-verify the command map in the handout the week of delivery.** Claude Code ships
  changes most weeks, and a wrong slash command on screen costs more authority than any
  content gap.

### Your own smoke test, the day before

```bash
git clone https://github.com/paulkeen/exec-briefing.git verify && cd verify
make setup && cp env.example .env      # add a key
make check                             # must be green, 30 tests
make dev                               # confirm the briefing pane streams
```

Also confirm the seeded feeds still fetch — a dead source is a distraction on screen.
`make dev`, wait a minute, and look for red icons in the sidebar.

## 6. Welcome and framing (8 min)

Three things to land, then get out of the way.

| On screen | The message to land | Min |
|---|---|---|
| Welcome | Three hours, one app, two ideas that are new to you. | 1 |
| What you can already do, and what you can't | Vibe coding is the part they have. The part they don't is proving the output. Ask: *who has read every line an agent wrote for them this month?* | 2 |
| The ladder | Use it → make it repeatable → make it trustworthy. Their relationship to the work changes at each rung. | 2 |
| The app | Show the finished reference for sixty seconds. Generate one live briefing. Do not explain the code. | 2 |
| No one gets stranded | Two folders on the whiteboard. Demo the reset live — break something first. | 1 |

Write the two folder paths on a whiteboard and leave them there all three hours.

## 7. Section 1 · Stand it up (32 min)

**Start state:** an empty folder. **End state:** a running app they built by prompt.

### Teach (8 min)

Do not teach the loop. Teach the two things they get wrong at speed.

| On screen | The message to land | Min |
|---|---|---|
| One prompt, whole app | What you can get for one well-shaped prompt, and why the shape matters: outcome plus constraints, no filenames. | 2 |
| Plan review, not plan writing | The risk has flipped. The dangerous plan is clean, confident, and aimed at slightly the wrong problem. Two questions: did it understand the goal, and what did it assume that you never said? | 3 |
| Permissions are a dial | The one place the day touches real risk. `Shift+Tab` cycles the modes. Auto-accept only with a tight scope, never destructive shell in a repo you care about. **Do not cut this.** | 2 |
| Let's build | One line, then start the timer. | 1 |

### Lab (24 min)

Blocks A, B and C in the handout. Facilitators circulate and resist helping for the first
three minutes of any block — the struggle is the lesson.

- **Block A (14 min)** is deliberately over-ambitious for the time. Say so out loud. The
  point is the plan review and the shape of the prompt, not a finished app. Make them read
  the plan before approving. **Watch for the person who approves in two seconds — that is
  the habit the whole day is aimed at.**
- **Block B (6 min)** something will break for a third of the room. Good. The nudge for a
  hand-debugger is a question, not an instruction: *"what would you type if you couldn't
  open the file?"*
- **Block C (4 min)** the presets prompt. Ask two people to read out the four prompts their
  agent chose. It reveals what the agent assumed about the audience, which is the whole
  lesson about context.

**Anyone whose app is not running at the 20-minute mark:** send them to the reference,
warmly and immediately. `cd ~/exec-briefing-reference && make dev`. Say the second
sentence every time, or the people who reset will quietly conclude they failed: *the
reference has had more days spent on it than a 24-minute lab produces.*

### Bridge to Section 2

"You have an app. But you re-explained your conventions in every prompt, and every good
prompt you wrote just died in that chat window. Next we make the agent remember, and make
your best prompts reusable."

## 8. Section 2 · Vibe Engineering (55 min)

**Start state:** their app (or the reference). **End state:** contract, reusable command,
alerts as a real feature, saved briefings, and one costed decision.

### Learning goals

- Use `AGENTS.md` as a persistent contract so you stop repeating yourself.
- Turn a good prompt into a reusable command or skill.
- Manage context deliberately rather than reactively.
- Make the agent surface a real engineering decision instead of making it quietly.

### Teach (15 min)

| On screen | The message to land | Min |
|---|---|---|
| What vibe engineering is | Deliberate, repeatable use. From "let me re-explain how we do things" to "the contract already tells you". | 2 |
| Move 1 · the project contract | Highest-leverage move of the section. It is the agent's onboarding doc, read every session. `AGENTS.md` is the cross-tool standard; `CLAUDE.md` imports it. Four things go in it: commands, architecture, decisions with reasons, hard rules. Under sixty lines. | 4 |
| Move 2 · codify a workflow | Explore → plan → implement → prove → summarise. A prompt stops being something you retype and becomes a versioned asset your whole team inherits. | 3 |
| Move 3 · manage context on purpose | One task per session. See, load, trim, reset. When answers go vague it is context, not intelligence, nine times in ten. | 2 |
| Move 4 · the decision the agent must not make alone | The heart of the section. What the model is allowed to see is a cost decision, a latency decision and a quality decision at once. Plan mode is how you force it into the open. | 4 |

**For this audience, land Move 1 as a management idea, not a file format.** A contract is
how a team's standards survive the person who set them. Ask: *if your best engineer's
conventions live only in their prompts, what happens when they go on leave?*

### Lab (35 min)

- **Block A — the contract (8 min).** The proof step is the point: `/clear`, then ask the
  fresh session what the rule is. Read one good contract aloud.
- **Block B — codify `/add-feature` (7 min).** Note the prompt asks the agent whether the
  command mechanism has been superseded by skills in the version they are running. Asking
  the agent about its own currency is a habit worth teaching explicitly.
- **Block C — two invocations (12 min).** Alerts first; it is load-bearing for Section 3's
  tests and for the reviewer's brief. If the room is behind, **cut saved briefings, never
  alerts.**
- **Block D — the judgement call (8 min).** Plan mode on first. The agent must lay out
  full-text versus digest versus pre-summarising, with a per-briefing cost. Ask three
  people what they chose and why. There is no right answer, and that is the point.

**Watch for:** someone approving a plan that quietly sends full article text for 160
articles. Let it happen, then ask the room what that costs per briefing per exec per day.
That number is the most persuasive thing you will say all morning.

### Reflect (5 min)

- What did the contract stop you repeating? What else belongs in it?
- Which of your prompts today deserved to be saved, and was not?
- You just made a cost-quality trade-off for an AI feature. Who makes that call in your
  teams today, and do you know what they chose?

### Bridge to Section 3

"The app has features now. Would you send its briefing to the board on Monday? After the
break we stop hoping. We build the thing that proves it is right, and hand the building to
a team of agents."

## 9. Section 3 · Agentic Engineering (65 min)

**Start state:** their app with features and no tests. **End state:** one `make check`, a
real suite, a recorded gap, three sub-agents, a feature shipped by an agent team, two
hooks, CI.

### The core idea

Sections 1 and 2 made the agent fast and consistent. Neither made its output trustworthy.
Fast and consistent are properties of your process; trustworthy is a property of the
artefact. Trust does not come from reading every line — at agentic speed you cannot. It
comes from engineering: checks the agent must pass, agents whose only job is to check, and
gates that catch the confident wrong answer before you do.

### Teach (18 min)

| On screen | The message to land | Min |
|---|---|---|
| Reading harder doesn't scale | Earns the whole section. The agent out-types you, attention decays, and models fail *confidently* — a wrong briefing looks exactly like a right one. | 3 |
| Move 1 · the harness | The most important technical slide. The harness is for the agent, not for you: one command, machine-readable, green or red. A harness the agent cannot run is documentation. | 3 |
| The tests are the spec | Prompts are transient; tests persist. "Show me one failing first" is not ceremony — a test that has never failed is decoration. Introduce the "this week" gap here. | 3 |
| Move 2 · sub-agents | Three narrow jobs. The **tools** line on each card matters more than the description. A reviewer with write access fixes instead of reporting, and you lose the finding. | 3 |
| Move 3 · the agent team | You are the tech lead, not the developer. Test-writer → implementer → reviewer → verifier. If it stalls, the fix is a clearer definition of done, not a better prompt. | 3 |
| Move 4 · make it non-optional | A contract is a promise; a hook is a fact. Pick the cadence first (session, turn, tool call), then the event. **Exit 2 blocks; exit 1 enforces nothing** — this one line saves someone forty minutes. | 2 |
| Evals · scoring what tests can't | A test asks "is this correct"; an eval asks "is this good enough". You cannot unit-test a briefing's judgement, so you score it against a rubric and gate on the score *dropping*, not on perfection. | 1 |

**The line to leave up during the lab:** *don't read harder — build the proof.*

**For this audience, Move 4 and evals are the two that transfer.** Everything else is
craft they will delegate. These two are policy: what your organisation makes non-optional,
and how it knows an AI feature got worse.

### The "this week" trap — teach it, don't fix it

The app has never known what "this week" means. The digest is built from *unread* articles
with no date window at all, so a three-week-old item lands in a briefing asked for this
week. The reference repo records this as a deliberately failing test.

The point to land: a test named for a time window that actually asserts something else is
exactly the confident-looking proof this section warns about. It passed every time. It
proved nothing. Ninety seconds, then move on — Section 3's Block C turns it green.

### Lab (40 min)

- **Block A — the harness (13 min).** `make check` before tests, because their app almost
  certainly has no linter and does not typecheck its own tests. Then the briefing tests. Then the
  trap, ninety seconds, no bug-fixing detour.
- **Block B — sub-agents (10 min).** Reviewer first; read a good one aloud. Keep pushing on
  minimum tools. Remind them to restart Claude Code so the agents load.
- **Block C — the agent team (12 min).** The time-window feature, driven test-first. Set the
  expectation out loud: the first pass feels slow and is still faster than doing it
  yourself. They orchestrate and arbitrate; they do not type.
- **Block D — lock it in (5 min).** Two hooks, then the prove-it prompt that deliberately
  trips the guardrail, then CI. The prove-it prompt is the best ninety seconds in the
  block: the exit-code trap stops being a claim and becomes something they watched happen.

If you are over time after the teach, take Block C to eight minutes and accept one
iteration. Never cut Block D — the hooks are the only part of the day that survives the
participants' enthusiasm wearing off.

### Reflect (7 min)

- Where did the harness catch something your eye would have missed?
- Which sub-agent earned its keep, and which was theatre?
- You now have a briefing tool whose output you cannot fully verify by reading. What would
  you need to see before you would forward one of these briefings to the board?
- What is the smallest version of this you could require of one team next week?

## 10. Showcase and close (10 min)

Three volunteers, sixty seconds each: one feature, and one thing the harness or the
reviewer caught. Pick them during Block D, not on the spot. Ask each to show the alert
they added from their own pre-work — it lands better than any feature.

Close on the ladder, then on the ask:

> This morning you ran the loop. Then you made it repeatable. Then you built the system
> that produces the work and proves it. The same shape scales from this to a production
> service; only the size of the harness changes.
>
> The mechanical part of engineering has been automated. Deciding what "right" means, and
> proving it, has not. That is a leadership job now, and it has a technical form: a harness,
> a reviewer with no write access, and an eval that tells you when something got worse.
> You have all three on your laptop. Ask one team for theirs.

## 11. Facilitator checklist

### Three days before
- [ ] Send the student handout `.docx`. Ask for a one-line reply confirming the version checks.
- [ ] Say twice that they need an **API key** as well as a Claude Code login.
- [ ] Run the smoke test in section 5 from a clean clone.
- [ ] Re-verify the handout's command map against the live docs.

### On the morning
- [ ] Warm up the reference clone on your own machine so the live reset demo cannot fail.
- [ ] Have the finished app open in a spare window, already refreshed, for the 60-second demo.
- [ ] Generate one briefing before the room fills, to confirm the key and the network.
- [ ] Write the two folder paths on the whiteboard.

### During each section
- [ ] Hold off helping for the first three minutes of any block.
- [ ] Watch for keyboard-reachers; nudge with a question, not an instruction.
- [ ] Watch for silent finishers; push them to the stretch prompts before they get bored.
- [ ] Name the reference as a tool, not a failure, every single time someone uses it.
- [ ] Check the clock at the two-thirds mark of every lab, not at the end.

## 12. If the room goes wrong

| Symptom | Do this |
|---|---|
| A third of the room has no running app at 09:35 | Move everyone to the reference now. Section 2 works identically on it, and Sections 2 and 3 are the day. |
| The network blocks feed fetching | `ALLOW_INSECURE_TLS=true` in `.env` handles a TLS-intercepting proxy. If feeds are blocked outright, share your own `data/briefing.db` — it is gitignored, so bring it on a drive — and have them drop it into their `data/` directory. |
| Nobody has an API key that works | Run Section 2 and 3 unchanged; every lab except the briefing itself is unaffected. The pane says what is missing. Demo the streaming from your own machine. |
| Someone is far ahead and bored | The stretch prompts, in order: the eval, the worktree comparison, then MCP. The eval is the one that will change how they think. |
| Someone is arguing that this is all engineering detail | Agree, then ask what they would accept as evidence that an AI feature their team ships is right. The answer is always a harness and an eval. That is the session. |
