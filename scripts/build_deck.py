#!/usr/bin/env python3
"""Build docs/CA-exec-coding.pptx — the three-hour Culture Amp exec session.

    python3 scripts/build_deck.py

Every slide is a clone of an archetype in docs/TCA-slides.pptx with new words and
the Culture Amp palette. `SLIDES` below is the whole deck: source slide number,
background family, and the text keyed by shape index. Nothing else decides the
output, so editing copy means editing this list.

Shape indexes come from the source deck's own shape order:

    python3 -c "from pptx import Presentation; \
      [print(i, s.name, repr(s.text_frame.text[:60]) if s.has_text_frame else '') \
       for i, s in enumerate(Presentation('docs/TCA-slides.pptx').slides[N-1].shapes)]"
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

import deck_engine as de  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "docs" / "TCA-slides.pptx"
OUTPUT = ROOT / "docs" / "CA-exec-coding.pptx"
BRAND = ROOT / "assets" / "brand"

# The official logo files, cropped to their own ink so placement is predictable.
WORDMARK = {
    "white": BRAND / "wordmark-white.png",
    "colour": BRAND / "wordmark-black.png",
}
CORNER = {
    "white": BRAND / "mark-white.png",
    "colour": BRAND / "mark-purple.png",
}

FOOTER = "Culture Amp  ·  Agentic Engineering"

# The reference repo's course tags. Section 2 and 3 both start from one, so the
# room can never be stranded on their own half-finished app.
TAG_2 = "course/section-2"
TAG_3 = "course/section-3"


# --------------------------------------------------------------------------
# The deck
# --------------------------------------------------------------------------
SLIDES: list[dict] = [
    # ---------------------------------------------------------------- open
    dict(  # 1
        src=1,
        bg="emphasis",
        text={
            5: FOOTER,
            6: "AGENTIC ENGINEERING  ·  A THREE-HOUR SESSION",
            7: "Welcome",
            8: "For Culture Amp's executive team",
        },
    ),
    dict(  # 2
        src=9,
        bg="emphasis",
        text={
            4: "ACKNOWLEDGEMENT OF COUNTRY",
            5: ["We meet on", "Aboriginal land.", "Always was, always will be."],
            6: (
                "We acknowledge the Traditional Custodians of the land on which we "
                "meet, and pay our respects to Elders past and present. We recognise "
                "their continuing connection to land, waters and community."
            ),
        },
    ),
    dict(  # 3
        src=5,
        bg="light",
        text={
            0: "THE PROMISE",
            1: "What these three hours are really about.",
            4: (
                "You build ",
                "one app, three times over",
                ",",
                " each time giving up a different crutch.",
            ),
            5: (
                "Nobody is expected to arrive able to code, and nobody leaves a "
                "developer. What changes is what you can ask for, and what you "
                "refuse to take on trust."
            ),
            7: "BY THE FIRST BREAK",
            8: "you have a working app you built by describing it. The tool stops being someone else's.",
            10: "BY THE END",
            11: "you can tell work worth trusting from work that only looks finished.",
        },
    ),
    dict(  # 4
        src=6,
        bg="light",
        text={
            1: "THREE HOURS IS A LADDER",
            2: "Not three workshops. Each rung gives up a different crutch.",
            4: "01",
            5: "Vibe Coding",
            6: "Use the tool. Make it work; don't care how.",
            8: "02",
            9: "Vibe Engineering",
            10: "Make it repeatable. Stop re-explaining yourself.",
            12: "03",
            13: "Agentic Engineering",
            14: "Stop trusting output by eye. Engineer the proof.",
        },
    ),
    dict(  # 5
        src=7,
        bg="light",
        text={
            0: "ONE PROJECT: EXECUTIVE BRIEFING",
            1: "The news that matters to this team, and a briefing written from it.",
            5: "END OF SECTION 1",
            6: "It runs. Sources on the left, the articles beside them, a pane waiting for the briefing.",
            10: "END OF SECTION 2",
            11: (
                "A project contract, a reusable /add-feature command, alerts as "
                "a real feature, and a context decision made on purpose."
            ),
            15: "END OF SECTION 3",
            16: (
                "Hardened. A test harness, three sub-agents, a feature shipped "
                "test-first, guardrail hooks and CI."
            ),
            17: (
                "Real feeds, a real model call, real edge cases — syndicated "
                "duplicates, empty views, what “this week” means — so the harness "
                "has something genuine to bite on."
            ),
        },
    ),
    dict(  # 6
        src=10,
        bg="light",
        text={
            0: "WHAT YOU'LL WALK AWAY WITH",
            1: "Three hours, three different kinds of useful.",
            4: "AS A BUILDER",
            5: "The loop, the tools, and a working mental model of what an agent is.",
            6: "You can build the thing yourself.",
            8: "AS A LEADER",
            9: "The vocabulary to tell a real agentic setup from a demo: contracts, harnesses, gates.",
            10: "You can tell whether a team is doing this well.",
            12: "AS THE PERSON WHO SIGNS OFF",
            13: "Where proof comes from when nobody can read every line, and where judgement still sits.",
            14: "You know what to ask for, and what to insist on.",
        },
    ),
    dict(  # 7
        src=8,
        bg="light",
        text={
            0: "NO ONE GETS STRANDED",
            1: "You will not all finish. The reference repo holds a working app at every section boundary.",
            4: "SMALL COMMITS",
            5: "Your undo.",
            6: "A bad turn is one revert away, no drama. git is your safety net inside a block.",
            8: "THE REFERENCE REPO",
            9: "The room's net.",
            10: (
                "One tag for each of the last two sections. Check it out and start "
                "the block clean, on code that already works."
            ),
            12: "Reaching for the tag is the design, not a confession.",
        },
    ),
    # ------------------------------------------------- section 1 · the cockpit
    dict(  # 8
        src=12,
        bg="emphasis",
        text={
            5: FOOTER,
            6: "SECTION 01  ·  THE COCKPIT",
            7: "Vibe Coding",
            8: "How to fly the agent instead of typing the code.",
            10: "40 MINUTES   ·   ONE LOOP   ·   FIVE SKILLS",
        },
    ),
    dict(  # 9
        src=15,
        bg="light",
        text={
            0: "THREE HOURS IS A LADDER",
            1: "Rung one. Fly the loop before you engineer around it.",
            4: "01",
            5: "Vibe Coding",
            6: "Use the tool. Make it work; don't care how.",
            8: "YOU ARE HERE",
            10: "02",
            11: "Vibe Engineering",
            12: "Make it repeatable. Stop re-explaining yourself.",
            14: "03",
            15: "Agentic Engineering",
            16: "Stop trusting output by eye. Engineer the proof.",
        },
    ),
    dict(  # 10
        src=16,
        bg="light",
        text={
            0: "WHAT VIBE CODING IS",
            1: "The one-line definition.",
            3: ("Vibe coding is ", "using the tool."),
            4: (
                "You describe the outcome. The agent writes, runs and fixes the "
                "code. You watch, react and steer."
            ),
            6: "THE MINDSET SHIFT",
            7: ("FROM   ", "“How do I write this function?”"),
            8: ("TO   ", "“What do I want to be true when this is done?”"),
        },
    ),
    dict(  # 11
        src=17,
        bg="light",
        text={
            0: "THE AGENTIC LOOP",
            1: "The mental model that matters most.",
            4: "1",
            5: "PROMPT",
            6: "State the outcome",
            7: "›",
            9: "2",
            10: "GENERATE",
            11: "Agent writes code",
            12: "›",
            14: "3",
            15: "RUN",
            16: "Agent executes it",
            17: "›",
            19: "4",
            20: "OBSERVE",
            21: "You look at reality",
            22: "›",
            24: "5",
            25: "REACT",
            26: "You steer, repeat",
            28: (
                "Your job lives in steps 1, 4 and 5.  ",
                "The agent owns 2 and 3. The faster you spin the loop the more you "
                "ship, so keep each turn small.",
            ),
        },
    ),
    dict(  # 12
        src=18,
        bg="light",
        text={
            0: "WHAT THE AGENT ACTUALLY IS",
            1: "Under the hood.",
            5: "1",
            6: "Context window",
            7: "Everything it can see now: your prompt, files, past turns, tool output. Finite, and it fills up.",
            10: "2",
            11: "Tools",
            12: "How it acts: read and write files, run the shell, run tests, git, search, MCP servers.",
            15: "3",
            16: "The loop",
            17: "Call a tool, read the result, decide the next move, repeat — until the goal is met.",
            20: "4",
            21: "Permissions",
            22: "What it may do without asking. You set the guardrails; it works inside them.",
            23: (
                "Not autocomplete.  ",
                "A program that reasons, acts through tools, and checks its own results in a loop.",
            ),
        },
    ),
    dict(  # 13
        src=13,
        bg="light",
        text={
            0: "ONE BOX, TWO VOICES",
            1: "ChatGPT's real invention wasn't a smarter model. It was splitting the prompt in two.",
            3: "WHAT YOU TYPE",
            5: "Brief me on this week.",
            7: "↑",
            8: [
                "Five words. One box.",
                "This is the only part of the prompt you ever see.",
            ],
            9: "›",
            10: ["the app", "prepends"],
            11: "WHAT THE MODEL ACTUALLY READS",
            14: "SYSTEM PROMPT  ·  you never see this",
            15: [
                "You are the briefing analyst inside Executive Briefing.",
                "Never invent a company, a figure, a quote or a source…",
            ],
            17: "USER PROMPT  ·  the bit you typed",
            18: "Brief me on this week.",
            20: (
                "One stream of text. The model cannot tell your words from the "
                "builder's — ",
                "it just reads the box, top to bottom.",
            ),
        },
    ),
    dict(  # 14
        src=14,
        bg="light",
        text={
            0: "CONTEXT ENGINEERING",
            1: "The system prompt isn't one thing. It's a stack, reassembled on every single call.",
            4: "THE CONTEXT WINDOW",
            5: "finite",
            7: "Persona, rules, guardrails",
            8: "set once by the builder",
            10: "Memory files",
            11: "CLAUDE.md",
            13: "Retrieved documents",
            14: "= RAG",
            16: "Live tool and server results",
            17: "= MCP",
            19: "Everything said so far",
            20: "conversation history",
            22: "YOUR PROMPT",
            23: "the only bit you type",
            25: "The whole job:",
            26: ["What goes in each layer.", "In what order.", "And what stays out."],
            28: "/context",
            29: "see the stack",
            30: "Every layer costs space. Fill the window and the model starts guessing.",
            32: (
                "RAG, MCP, memory, tools — none of them talk to the model. ",
                "They just write a better system prompt.",
            ),
        },
    ),
    dict(  # 15
        src=19,
        bg="emphasis",
        text={
            4: FOOTER,
            5: "THE ONE RULE FOR THIS SECTION",
            6: "Resist the keyboard.",
            7: (
                "The instinct to just fix it yourself is exactly what we are "
                "retraining. When your hands twitch toward the code, that is the "
                "moment to type a better prompt instead."
            ),
            8: "This is easier if you have not written code in years.",
            9: "It is hardest if you are still good at it. This one is for you.",
        },
    ),
    dict(  # 16
        src=20,
        bg="light",
        text={
            0: "PROMPT BY OUTCOME",
            1: "The habit that decides whether any of the rest of this works.",
            5: "✕",
            6: "Micromanaging",
            8: (
                "“Open feeds.ts, add a last_error column, then wrap the fetch "
                "in a try/catch and…”"
            ),
            9: "You are typing code with extra steps. And you have to be right.",
            12: "✓",
            13: "Outcome + constraint",
            15: (
                "“A feed that fails must never crash a refresh. Record the "
                "error against the feed and carry on. Show me a plan first.”"
            ),
            16: "You say what must be true. The agent picks how. No filename, no mechanics.",
        },
    ),
    dict(  # 17
        src=21,
        bg="light",
        text={
            0: "READ THE INTENT, NOT THE STEPS",
            1: "The review skill that changed most this year.",
            4: "THEN · 2025",
            5: "You checked the mechanics — right file, sane order. It got those wrong often enough to matter.",
            7: "NOW · 2026",
            8: "The mechanics are solid. The risk flips: clean, confident work aimed at slightly the wrong problem.",
            10: "So when it tells you what it is about to do, read for:",
            11: [
                "Did it understand the real goal, or a plausible lookalike?",
                "Is it about to touch more than it should?",
                "What did it assume that you never said?",
            ],
            12: "A tidy answer to the wrong question is the dangerous one — and it is free to fix here",
        },
    ),
    dict(  # 18
        src=22,
        bg="light",
        text={
            0: "PERMISSIONS ARE A DIAL",
            1: "The setting nobody touches. Touch it.",
            5: "✕",
            6: "Auto-accept everything",
            8: [
                "“Yes to all, it's faster.”",
                "Then one shell command, in a",
                "repo that matters.",
            ],
            9: "You approved that in advance, and you weren't watching when it ran.",
            12: "✓",
            13: "Match the dial to the blast radius",
            15: [
                "Ask-every-time while the task is new.",
                "Auto-accept only in a sandbox, or a",
                "repo you could afford to delete.",
            ],
            16: "Shift+Tab cycles the permission mode. Check it before any long unattended run.",
        },
    ),
    dict(  # 19
        src=23,
        bg="light",
        text={
            0: "THE COCKPIT",
            1: "Four moves on the context window. That is the entire cockpit.",
            3: "THE MOVE",
            4: "TYPE",
            5: "REACH FOR IT",
            7: ("SEE  ", "what it is holding right now"),
            8: "/context",
            9: "before a big task",
            11: ("LOAD  ", "the exact files the task touches"),
            12: "@path/to/file",
            13: "when it guesses wrong",
            15: ("TRIM  ", "summarise away what is stale"),
            16: "/compact",
            17: "when answers drift",
            19: ("RESET  ", "new task, clean window"),
            20: "/clear",
            21: "every new job",
            22: (
                "See, load, trim, reset. ",
                "Every context problem today is one of those four. The next slide "
                "is the gauge that tells you which.",
            ),
        },
    ),
    dict(  # 20
        src=24,
        bg="light",
        text={
            0: "CONTEXT IS THE FUEL",
            1: "The gauge tells you which of the four moves to reach for.",
            4: "Too little",
            5: "It was never told enough, so it guesses — wrong file, invented convention, confident nonsense.",
            7: "Just right",
            8: "One task. Only what that task touches. Nothing left over from an hour ago.",
            10: "Too much",
            11: "Slow, and old threads leak into new answers. The window is full, so it starts forgetting.",
            12: ("→ LOAD ", "more of the right thing"),
            13: ("→ HOLD ", "live here"),
            14: ("→ TRIM ", "then RESET"),
        },
    ),
    dict(  # 21 — /model
        src=22,
        bg="light",
        text={
            0: "PICK THE MODEL FOR THE JOB",
            1: "One command, and almost nobody touches it.",
            5: "✕",
            6: "Whatever it opened with",
            8: [
                "A cheap model on the architecture call.",
                "The expensive one renaming a variable.",
                "For an hour, because nobody looked.",
            ],
            9: "You pay for that in money, or in a wrong answer you had no reason to doubt.",
            12: "✓",
            13: "Match it to the stakes",
            15: [
                "Haiku — mechanical work, done cheap.",
                "Sonnet — the bulk of the building.",
                "Opus — when the thinking is the job.",
            ],
            16: (
                "/model",
                " switches mid-session and remembers it next time. ",
                "/model opusplan",
                " has the expensive model do the thinking and the cheap one do the typing.",
            ),
        },
    ),
    dict(  # 22
        src=25,
        bg="light",
        text={
            0: "WHEN IT BREAKS — IT WILL",
            1: "Report symptoms; don't reach for the file.",
            5: "✕",
            6: "Hand-debugging",
            7: [
                "Open the file, read the trace, start editing…",
                "You've grabbed the keyboard again.",
                "The agent has no idea what you just changed.",
            ],
            10: "✓",
            11: "Report symptoms",
            12: [
                "Paste the exact error text.",
                "Describe the screen: “the briefing pane is blank, no error.”",
                "Say what you saw, never what to change.",
            ],
        },
    ),
    dict(  # 23
        src=26,
        bg="light",
        text={
            0: "COMMIT SMALL, SHIP OFTEN",
            1: "Git is your undo.",
            4: "Let the agent run git for you:",
            5: "“Commit this with a sensible message.”",
            7: "TWO NETS — YOU'LL USE BOTH TODAY",
            8: (
                "Small commits",
                " = your undo. A bad turn is one revert away, no drama.",
            ),
            9: (
                "The course tags = the room's net. Fall behind and you check out "
                "the tag for the next section, which holds a working app. Using "
                "it is expected, not failure."
            ),
        },
    ),
    dict(  # 24
        src=27,
        bg="light",
        text={
            0: "WHAT CHANGED IN A YEAR",
            1: "The ground is moving.",
            3: "THEN · A YEAR AGO",
            4: "NOW · 2026",
            6: "PLANNING",
            7: "Coax a plan; check its mechanics.",
            8: "›",
            9: "Agents plan well. You check intent and scope.",
            11: "CONTEXT",
            12: "Tiny windows; constant manual pruning.",
            13: "›",
            14: "Repo-scale memory — but context engineering is now the skill.",
            16: "AGENTS",
            17: "One agent, one chat.",
            18: "›",
            19: "Parallel sub-agents and agent teams. That is section three.",
            20: (
                "The models got better at the mechanics.  ",
                "The human skill moved up the stack — intent, context, verification.",
            ),
        },
    ),
    dict(  # 25
        src=28,
        bg="light",
        text={
            0: "FIVE GOLDEN RULES",
            1: "Carry these into the lab.",
            4: "1",
            5: ("Resist the keyboard.   ", "Direct the loop; don't type the code."),
            7: "2",
            8: ("Prompt by outcome.   ", "Say what must be true, and the constraints. Not the how."),
            10: "3",
            11: (
                "Review the plan, not the steps.   ",
                "Read for intent and scope. The mechanics are fine now.",
            ),
            13: "4",
            14: ("Recover by reporting symptoms.   ", "Paste the error. Describe the screen."),
            16: "5",
            17: ("Commit small.   ", "Git is your undo. A bad turn is one revert away."),
        },
    ),
    dict(  # 26
        src=64,
        bg="light",
        text={
            0: "IN THE LAB — 14 MINUTES",
            1: "Four blocks. Nobody is expected to finish block B, and that is the design.",
            5: "A",
            6: "Prove the tooling",
            7: "claude, node, npm, git — all four print a version. Then log in.",
            8: "2 min",
            11: "B",
            12: "One prompt, one app",
            13: "Paste the build prompt. Read the plan it returns. Approve, or redirect.",
            14: "7 min",
            17: "C",
            18: "Report symptoms",
            19: "It will break. Paste the error, describe the screen, don't open the file.",
            20: "3 min",
            23: "D",
            24: "Commit it",
            25: "Ask the agent to commit with a sensible message, however far you got.",
            26: "2 min",
            27: f"At 09:30 everyone checks out {TAG_2}. Section 2 starts on identical code, for everybody.",
        },
    ),
    # --------------------------------------------- section 2 · vibe engineering
    dict(  # 27
        src=29,
        bg="emphasis",
        text={
            5: FOOTER,
            6: "LATER YOU'LL HARDEN THIS WITH A TEAM OF AGENTS",
            7: "Let's build.",
            8: (
                "First you learn to fly the loop. Nobody here is behind — the "
                "typing got automated; the judgement did not."
            ),
        },
    ),
    # --------------------------------------------- section 2 · vibe engineering
    dict(  # 28
        src=30,
        bg="light",
        corner="white",  # the corner sits on the purple panel here
        text={
            2: "02",
            3: "SECTION TWO OF THREE",
            7: "SECTION 02  ·  MAKE IT REPEATABLE",
            8: "Vibe Engineering",
            9: [
                "Stop re-explaining yourself. Make the agent behave",
                "the same way tomorrow, and your prompts reusable.",
            ],
            11: "60 MINUTES   ·   ONE CONTRACT   ·   FIVE MOVES",
            12: FOOTER,
        },
    ),
    dict(  # 29
        src=31,
        bg="light",
        text={
            0: "THREE HOURS IS A LADDER",
            1: "Rung two. The app works. Now make building it repeatable.",
            4: "01",
            5: "Vibe Coding",
            6: "Use the tool. Make it work; don't care how.",
            8: "DONE",
            10: "02",
            11: "Vibe Engineering",
            12: "Make it repeatable. Stop re-explaining yourself.",
            14: "YOU ARE HERE",
            16: "03",
            17: "Agentic Engineering",
            18: "Stop trusting output by eye. Engineer the proof.",
        },
    ),
    dict(  # 30
        src=32,
        bg="light",
        text={
            0: "WHAT VIBE ENGINEERING IS",
            1: "The one-line definition.",
            3: "Deliberate, repeatable use of the tool — so it is fast and consistent.",
            4: (
                "Same agent, same loop as ten minutes ago. What changes is "
                "discipline: the project ",
                "remembers",
                " your conventions, and your best prompts become ",
                "shared assets",
                " instead of vanishing into one chat.",
            ),
            6: "THE MINDSET SHIFT",
            7: ("FROM   ", "“Let me explain how this repo works… again.”"),
            8: ("TO   ", "“CLAUDE.md already told you how this repo works.”"),
        },
    ),
    dict(  # 31
        src=33,
        bg="light",
        text={
            0: "FIVE MOVES THIS SECTION",
            1: "Each one stops you repeating yourself.",
            4: "1",
            5: ("A project contract.   ", "Written once, read every session."),
            7: "2",
            8: ("A reusable workflow.   ", "Your best prompt becomes a skill you invoke by name."),
            10: "3",
            11: (
                "Context on purpose.   ",
                "/clear, /compact, @path — keep the agent's desk clean.",
            ),
            13: "4",
            14: (
                "Reach real data.   ",
                "Connect a real system over MCP. The agent sees past your repo.",
            ),
            16: "5",
            17: (
                "Make the decision explicit.   ",
                "Make it price the options, so the trade-off lands on you, not in a commit.",
            ),
        },
    ),
    dict(  # 32
        src=34,
        bg="light",
        text={
            0: "MOVE 1 · THE PROJECT CONTRACT",
            1: "CLAUDE.md — written once, read at the start of every session.",
            4: "WHAT GOES IN IT",
            5: "•  Commands: make dev / make check",
            6: "•  Architecture: where things live",
            7: "•  Decisions: an alert is a feed;",
            8: "     a broad briefing gets a digest",
            9: "•  One hard rule you never break",
            11: "WHY IT PAYS OFF",
            12: "•  It follows your conventions",
            13: "     without being told, every session",
            14: "•  New chats start smart, not blank",
            15: "•  One shared asset for the team",
            16: ("•  It is reviewable", ",", " like any other file"),
            18: (
                "/init",
                " drafts a starting point from the repo it can already see. ",
                "CLAUDE.md",
                " is the one file Claude Code reads unasked — so that is where the contract lives.",
            ),
        },
    ),
    dict(  # 33
        src=35,
        bg="light",
        text={
            0: "MOVE 2 · CODIFY A WORKFLOW",
            1: "A good prompt, saved once, reused forever.",
            3: (
                "Capture your “add a feature” recipe as a skill",
                ",",
                " the same five steps every time:",
            ),
            5: "1",
            6: "EXPLORE",
            7: "read what it touches",
            8: "›",
            10: "2",
            11: "PLAN",
            12: "surface decisions",
            13: "›",
            15: "3",
            16: "IMPLEMENT",
            17: "follow the contract",
            18: "›",
            20: "4",
            21: "PROVE IT",
            22: "run make check",
            23: "›",
            25: "5",
            26: "SUMMARISE",
            27: "the diff at a glance",
            29: "Where it lives",
            30: ".claude/skills/add-feature/",
            31: "SKILL.md",
            33: "Invoke it by name",
            34: "/add-feature “saved briefings”",
            35: "The prompt stops being something you retype. It becomes a shared, versioned asset.",
        },
    ),
    dict(  # 34 — commands and skills
        src=13,
        bg="light",
        text={
            0: "COMMAND OR SKILL?",
            1: (
                "They are now the same mechanism",
                " — and they are used for two different jobs.",
            ),
            3: "A COMMAND",
            5: [".claude/commands/", "add-feature.md"],
            7: "/",
            8: [
                "A saved prompt with a name.",
                "You type it. That is all it is.",
            ],
            10: ["same", "name"],
            11: "A SKILL  ·  the same, plus three things",
            14: "ITS OWN FOLDER  ·  scripts, templates, reference",
            15: [
                ".claude/skills/add-feature/SKILL.md",
                "Reference material costs nothing until it is used.",
            ],
            17: "FRONTMATTER  ·  who may invoke it",
            18: [
                "disable-model-invocation: true — only you",
                "user-invocable: false — only Claude",
            ],
            20: (
                "You already use skills: ",
                "/code-review",
                " and ",
                "/security-review",
                " ship with the tool. The ones your teams write are how a "
                "convention stops depending on the person who set it.",
            ),
        },
    ),
    dict(  # 35
        src=36,
        bg="light",
        text={
            0: "MOVE 3 · MANAGE CONTEXT ON PURPOSE",
            1: ("Context is the fuel", ", ", "spend it deliberately."),
            5: "One task, one session",
            6: "Start fresh for a new job so an old thread's assumptions don't leak in.",
            8: "/clear  ·  new session",
            11: "Trim when it bloats",
            12: "When answers drift or the window fills, compact before you continue.",
            14: "/compact",
            17: "Pin what matters",
            18: "Point the agent at the exact files, and check what it is already carrying.",
            20: "@path  ·  /context",
            21: (
                "A repeatable agent needs a clean desk. ",
                "Same discipline every task, not a scramble once answers go vague.",
            ),
        },
    ),
    dict(  # 36
        src=38,
        bg="light",
        text={
            0: "MOVE 4 · REACH REAL DATA WITH MCP",
            1: (
                "The agent is only as good as what it can see",
                ",",
                " and so far it can only see this repo.",
            ),
            3: (
                "MCP (Model Context Protocol)",
                " is one standard connector between an agent and a real system — "
                "Confluence, Jira, GitHub, Drive, a warehouse, your own product — "
                "so the fifth system you connect costs a fraction of the first.",
            ),
            5: "WHAT IT CHANGES HERE",
            6: [
                "Today the briefing reasons over public feeds.",
                "Connected, it also knows what your teams shipped",
                "and what customers said this week — and it can",
                "file the follow-up, not just print the text.",
            ],
            8: "THE TWO COSTS",
            9: [
                "A server is a door",
                "you opened, and can",
                "carry injected text.",
                "Each one spends",
                "context before you type.",
            ],
            10: (
                "Enable what the task needs",
                ", not everything you own. ",
                "claude mcp add …",
                "  then  ",
                "/mcp",
                "  to sign in.",
            ),
        },
    ),
    dict(  # 37 — why MCP matters to this team
        src=58,
        bg="light",
        text={
            0: "WHY THIS ONE IS YOURS, NOT ENGINEERING'S",
            1: "Four reasons MCP shows up in a strategy conversation, not just a config file.",
            4: "DEMO vs BRIEFING",
            6: "reach",
            7: (
                "Public feeds make a demo. Your own systems make a briefing nobody "
                "else in the market could write."
            ),
            9: "READ, THEN ACT",
            11: "leverage",
            12: (
                "An agent that can file the ticket and post the summary is a "
                "different product from one that prints text."
            ),
            14: "ONE STANDARD",
            16: "cost",
            17: (
                "The same protocol every time, so the fifth integration is cheap. "
                "That is a platform decision with a budget."
            ),
            19: "AI-LEGIBLE DATA",
            21: "risk",
            22: (
                "Whether our own systems expose a server is becoming a real limit "
                "on what our teams can build with agents."
            ),
            23: (
                "The question to take back: which of our systems can an agent reach "
                "today, and who decided that?"
            ),
        },
    ),
    dict(  # 38
        src=39,
        bg="light",
        text={
            0: "MOVE 5 · THE DECISION THAT NEEDS JUDGEMENT",
            1: (
                "This is where engineering starts",
                ",",
                " the agent surfaces the choice; you make it.",
            ),
            3: (
                "“Brief me on everything unread”",
                ":",
                " 160 articles. What does the model read?",
            ),
            5: "Full text, every article",
            6: ("+  ", "Nothing missed. The deepest possible read."),
            7: ("–  ", "Slow, expensive, and it will not fit."),
            9: "A capped digest",
            10: ("+  ", "Fast and cheap enough to use every morning."),
            11: ("–  ", "Headlines and snippets only. Nuance lost."),
            13: (
                "Plan mode",
                " (Shift+Tab) forces the agent to surface this choice instead of "
                "deciding it quietly. ",
                "You arbitrate.",
            ),
        },
    ),
    dict(  # 39
        src=40,
        bg="light",
        text={
            0: "WHERE YOU'LL BE AT THE BREAK",
            1: "Same app, five moves later.",
            4: "✓",
            5: (
                "A project contract",
                ":",
                "   ",
                "CLAUDE.md — checked in, reviewable, read every session",
            ),
            7: "✓",
            8: (
                "A reusable workflow",
                ":",
                "   ",
                "your /add-feature command, checked into the repo",
            ),
            10: "✓",
            11: "Alerts as a feature:   track any company or topic, and additively",
            13: "✓",
            14: (
                "A context decision",
                ":",
                "   ",
                "the digest cap — chosen by you, with the cost written down",
            ),
            16: "✓",
            17: (
                "A clean desk",
                ":",
                "   ",
                "one task per session, and you know what the agent is carrying",
            ),
            19: f"Behind? Check out {TAG_3} in the reference repo and start the next block clean.",
        },
    ),
    dict(  # 40
        src=41,
        bg="light",
        text={
            0: "FIVE RULES FOR THIS SECTION",
            1: "Carry these into the lab.",
            4: "1",
            5: ("Write it down once.   ", "The contract stops you repeating yourself."),
            7: "2",
            8: ("Save your best prompts.   ", "A good prompt becomes a command, not a memory."),
            10: "3",
            11: ("Keep a clean desk.   ", "Manage context on purpose, every task."),
            13: "4",
            14: ("Get a second opinion.   ", "Two agents beat one", ",", " compare before you merge."),
            16: "5",
            17: (
                "Make the agent surface decisions.   ",
                "It prices the options; you arbitrate. Nothing gets decided quietly.",
            ),
        },
    ),
    dict(  # 41
        src=64,
        bg="light",
        text={
            0: "IN THE LAB — 38 MINUTES",
            1: "Five blocks, on the course repo. The tag has the app and none of the discipline.",
            5: "A",
            6: "The contract",
            7: "Write CLAUDE.md. Then /clear, and prove the agent still knows the rules.",
            8: "8 min",
            11: "B",
            12: "The workflow",
            13: "Your add-a-feature recipe becomes a skill — and one Claude invokes itself.",
            14: "8 min",
            17: "C",
            18: "Grow the app",
            19: "Use your own skill to make alerts first-class, and additive.",
            20: "12 min",
            23: "D",
            24: "The judgement call",
            25: "Make it cost the options, then choose one yourself and have it implemented.",
            26: "6 min",
            27: "Then block E, 4 min: connect one MCP server and make the briefing cite it.",
        },
    ),
    dict(  # 42
        src=42,
        bg="emphasis",
        text={
            3: "BRIDGE TO SECTION 3 · AFTER THE BREAK",
            4: "Would you put this in front of the board?",
            5: [
                ("The app has features now", ",", " but nobody has proven it is right."),
                "And this app's whole job is to be trusted: a briefing that invents a competitor is worse than none.",
            ],
            7: "NEXT  ·  AGENTIC ENGINEERING",
            8: FOOTER,
        },
    ),
    # ------------------------------------------ section 3 · agentic engineering
    dict(  # 43
        src=29,
        bg="emphasis",
        text={
            5: FOOTER,
            6: "TEN MINUTES",
            7: "Break.",
            8: (
                f"Section 3 starts on the reference repo at {TAG_3}. If your own "
                f"work is in a mess, check it out before we resume."
            ),
        },
    ),
    # ------------------------------------------ section 3 · agentic engineering
    dict(  # 44
        src=43,
        bg="emphasis",
        text={
            5: FOOTER,
            6: "SECTION 03  ·  THE HARNESS",
            7: "Agentic Engineering",
            8: "How to trust the work when you cannot read every line.",
            10: "70 MINUTES   ·   FOUR MOVES   ·   ONE AGENT TEAM",
        },
    ),
    dict(  # 45
        src=44,
        bg="light",
        text={
            1: "THE TOP OF THE LADDER",
            2: "Two crutches gone. This is the last one: trusting output by eye.",
            4: "01",
            5: "Vibe Coding",
            6: "You stopped writing the code by hand.",
            7: "DONE",
            9: "02",
            10: "Vibe Engineering",
            11: "You stopped repeating yourself.",
            12: "DONE",
            14: "03",
            15: "Agentic Engineering",
            16: "You stop trusting output by eye.",
            18: "YOU ARE HERE",
        },
    ),
    dict(  # 46
        src=45,
        bg="light",
        text={
            0: "WHERE WE GOT TO",
            1: "Two things are fixed. One is still wide open.",
            4: "SECTION 1 GAVE YOU",
            5: "Fast.",
            6: "The agent writes, runs and fixes. You direct the loop.",
            8: "SECTION 2 GAVE YOU",
            9: "Consistent.",
            10: "A contract, reusable commands, deliberate context.",
            12: ("Neither made it ", "trustworthy."),
            13: "Would you put this in front of the board on Monday?",
        },
    ),
    dict(  # 47
        src=46,
        bg="light",
        text={
            0: "WHAT AGENTIC ENGINEERING IS",
            1: "The one-line definition.",
            3: (
                "Building systems where ",
                "agents do the work",
                ", and the engineering goes into making that ",
                "trustworthy.",
            ),
            5: "THE MINDSET SHIFT",
            6: ("FROM   ", "“Did the agent write good code?”"),
            7: ("TO   ", "“What would prove this is right, without me reading it?”"),
        },
    ),
    dict(  # 48
        src=47,
        bg="light",
        text={
            0: "READING HARDER DOESN'T SCALE",
            1: "At agentic speed, line-by-line review is the bottleneck — and it still misses things.",
            5: "✕   READ EVERY LINE",
            6: ("•  ", "It writes far faster than you can read."),
            7: ("•  ", "Attention fades. You skim by diff three."),
            8: ("•  ", "A confident, plausible bug reads as correct."),
            11: "✓   ENGINEER THE PROOF",
            12: ("•  ", "Tests the agent must pass every turn."),
            13: ("•  ", "Sub-agents whose only job is to check."),
            14: ("•  ", "Gates that block a change that fails."),
            15: (
                "You stop being the line reviewer and become the person who designs "
                "how correctness gets proved."
            ),
        },
    ),
    dict(  # 49
        src=48,
        bg="light",
        text={
            0: "THE FOUR MOVES",
            1: "Everything in this section is one of these. Nothing else.",
            5: "1",
            6: "Build the harness",
            7: "One command that proves the code still works: lint, types, tests.",
            10: "2",
            11: "Split the jobs",
            12: "Narrow sub-agents: one writes tests, one reviews, one verifies.",
            15: "3",
            16: "Run the team",
            17: "They work in sequence while you orchestrate and arbitrate.",
            20: "4",
            21: "Make it non-optional",
            22: "Hooks and CI, so the discipline survives a bad day.",
        },
    ),
    dict(  # 50
        src=49,
        bg="light",
        text={
            0: "MOVE 1 · THE HARNESS",
            1: "One command the agent runs against itself, every single turn.",
            4: [
                "$ make check",
                "  oxlint            # lint  — style and dead code",
                "  tsc --noEmit      # types — wrong shapes",
                "  vitest run        # tests — wrong behaviour",
            ],
            6: "WHY ONE COMMAND",
            7: "The agent can run it, read the failure, and fix itself — without asking you.",
            8: (
                "IN PLAIN TERMS   ",
                "A harness is one command that says yes or no. Pass, and the agent "
                "has proof. Fail, and it has a specific error to work from.",
            ),
            10: "The cheapest reliability win there is: the agent self-verifies at the end of every turn.",
        },
    ),
    dict(  # 51
        src=50,
        bg="light",
        text={
            0: "THE TESTS ARE THE SPEC",
            1: "Write them before the implementation — and make them fail first.",
            4: "PROMPT",
            5: (
                "“Write tests for the part of this app that is actually the "
                "product: the briefing prompt and the digest the model sees. Cover "
                "the cap, syndicated duplicates, and an empty view. Test the pure "
                "functions so the suite never touches the database. Run them, show "
                "me one failing, then make it pass.”"
            ),
            7: "THE CAP",
            8: "A digest of 200 unread articles hands the model only the maximum.",
            10: "DUPLICATES",
            11: "One story republished by four outlets appears once, not four times.",
            13: "AN EMPTY VIEW",
            14: "No articles must produce “say so” — never a briefing from memory.",
            15: "Seeing it fail first is the proof the test is real. A test that never failed proves nothing.",
        },
    ),
    dict(  # 52
        src=21,
        bg="light",
        text={
            0: "THE TRAP: “THIS WEEK'S BRIEFING”",
            1: "The bug an eyeball review will never find.",
            4: "WHAT YOU ASKED FOR",
            5: "A briefing on this week. It reads perfectly, and every article it cites is real.",
            7: "WHAT IT ACTUALLY GOT",
            8: "Every unread article, whatever its date. Nothing in this app knows what “this week” means.",
            10: "So make the gap a test, not a memory:",
            11: [
                "Write it as expected-to-fail, with the reason in the comment.",
                "A recorded gap survives the next refactor. A note in your head does not.",
                "Then close it — under test, by the agent team, in this section's lab.",
            ],
            12: "it.fails(“does not yet scope a weekly briefing to the last seven days”)",
        },
    ),
    dict(  # 53
        src=51,
        bg="light",
        text={
            0: "MOVE 2 · SUB-AGENTS",
            1: "Three narrow jobs, each with its own fresh context and minimal tools.",
            5: "TEST-WRITER",
            6: "Writes failing tests from a requirement. Never implements.",
            7: ("TOOLS:  ", "read + write tests"),
            10: "REVIEWER",
            11: "Reads the diff, reports findings as a numbered list with file:line.",
            12: ("TOOLS:  ", "read-only — no edits"),
            15: "VERIFIER",
            16: "Runs make check and the app. Confirms green, or says exactly why not.",
            17: ("TOOLS:  ", "read + run shell"),
            19: ".claude/agents/reviewer.md     # markdown, frontmatter: name · description · tools · model",
        },
    ),
    dict(  # 54
        src=52,
        bg="light",
        text={
            0: "WHY NARROW BEATS CAPABLE",
            1: "The counter-intuitive bit — give each agent less, not more.",
            5: "✕   ONE AGENT, ALL THE JOBS",
            6: (
                "It wrote the code, so it reviews its own work kindly. Its context is "
                "full of the reasons it thought the code was fine — the same blind "
                "spot, twice."
            ),
            9: "✓   SEPARATE, NARROW AGENTS",
            10: (
                "A reviewer that never saw the reasoning arrives fresh. And one with "
                "no write access can only report problems — it cannot quietly fix "
                "them into hiding."
            ),
            12: "A reviewer with no write access gives more honest reviews.",
        },
    ),
    dict(  # 55
        src=53,
        bg="light",
        text={
            0: "HOW THE HANDOFF WORKS",
            1: "A sub-agent doesn't share your conversation. It gets a brief, and hands back a verdict.",
            5: "YOU BRIEF IT",
            6: "Only what you write in the prompt crosses over. It cannot see the conversation that led here.",
            7: ("CROSSES:  ", "the prompt only"),
            10: "IT WORKS ALONE",
            11: "Its own context window, its own tool permissions. It fills up, then it is gone.",
            12: ("ITS OWN:  ", "context + tools"),
            15: "IT HANDS BACK",
            16: "One summary comes back to your session. Not its reasoning, not the forty files it read.",
            17: ("RETURNS:  ", "one summary"),
            18: (
                "IN PLAIN TERMS   ",
                "Every handoff needs a defined input and output. “Here is the "
                "diff, return numbered findings with file:line and severity” "
                "works. “Reviewer, thoughts?” returns mush.",
            ),
            20: "Context isn't shared. It is passed — and only what you pass exists.",
        },
    ),
    dict(  # 56
        src=54,
        bg="light",
        text={
            0: "MOVE 3 · THE AGENT TEAM",
            1: "The centrepiece. Four roles in sequence, you at the top.",
            4: "TEST-WRITER",
            5: "writes failing tests",
            6: "›",
            8: "IMPLEMENTER",
            9: "codes until green",
            10: "›",
            12: "REVIEWER",
            13: "critiques the diff",
            14: "›",
            16: "VERIFIER",
            17: "runs make check",
            19: "You orchestrate and arbitrate. You do not type the implementation.",
            20: (
                "IN PLAIN TERMS   ",
                "You are the tech lead, not the developer. You pick the feature, "
                "settle disagreements between agents, and decide when it is done.",
            ),
            21: "If it stalls, the fix is almost never a better prompt. It is a clearer definition of done.",
        },
    ),
    dict(  # 57
        src=55,
        bg="light",
        text={
            0: "MOVE 4 · MAKE IT NON-OPTIONAL",
            1: "A hook is a script the tool runs automatically at a defined moment. Not a reminder. Enforcement.",
            5: "THE CONTRACT",
            6: "CLAUDE.md",
            7: ("·  ", "Read at the start of a session."),
            8: ("·  ", "Followed while the agent is paying attention."),
            9: ("·  ", "Quietly forgotten as the context fills."),
            12: "THE HOOK",
            13: ".claude/settings.json",
            14: ("·  ", "Runs every single time the event fires."),
            15: ("·  ", "Its exit code decides what happens next."),
            16: ("·  ", "Can block the action outright."),
            18: "A contract is a promise. A hook is a fact.",
        },
    ),
    dict(  # 58
        src=56,
        bg="light",
        text={
            0: "WHEN A HOOK CAN FIRE",
            1: "Pick the cadence first, then the event. Three rhythms cover everything you'll actually wire.",
            5: ["ONCE PER", "SESSION"],
            6: "SessionStart   SessionEnd",
            7: "Set the scene, or clean up after.",
            10: ["ONCE PER", "TURN"],
            11: "UserPromptSubmit   Stop",
            12: "Gate what goes in, and what counts as finished.",
            15: ["EVERY", "TOOL CALL"],
            16: "PreToolUse   PostToolUse",
            17: "The tight loop. Where guardrails actually live.",
            18: "Claude Code exposes about thirty events. You will use six of them.",
        },
    ),
    dict(  # 59
        src=57,
        bg="light",
        text={
            0: "THE SIX WORTH KNOWING",
            1: "Six events cover every guardrail in this section.",
            3: "EVENT",
            4: "FIRES WHEN",
            5: "BLOCKS?",
            6: "WHAT YOU'D USE IT FOR",
            8: "SessionStart",
            9: "a session begins or resumes",
            10: "No",
            11: "Brief the agent: branch, ticket, what's failing",
            13: "UserPromptSubmit",
            14: "you hit enter, before the model sees it",
            15: "Yes",
            16: "Append standards; reject a prompt with a secret in it",
            18: "PreToolUse",
            19: "before a tool call runs",
            20: "Yes",
            21: "Block an edit to the briefing prompt with no test",
            23: "PostToolUse",
            24: "after a tool call succeeds",
            25: "No",
            26: "Format the file just written; log the diff",
            28: "Stop",
            29: "the agent thinks it has finished",
            30: "Yes",
            31: "Run make check. Refuse to stop while it is red",
            33: "SubagentStop",
            34: "a sub-agent finishes",
            35: "Yes",
            36: "Check the sub-agent actually did its job",
            37: (
                "“Blocks?” is the column that matters: only some events can stop "
                "the thing that is about to happen."
            ),
        },
    ),
    dict(  # 60
        src=58,
        bg="light",
        text={
            0: "FOUR HOOKS WORTH WIRING",
            1: "Concrete, and all four are useful on Executive Briefing before you leave.",
            4: "THE VERIFIER",
            6: "Stop",
            7: "Run make check when the agent says it is done. Red means not done.",
            9: "THE GUARDRAIL",
            11: "PreToolUse",
            12: "Block an edit to the briefing prompt unless a test changes in the same turn.",
            14: "THE TIDIER",
            16: "PostToolUse",
            17: "Format whatever file was just written. Style never reaches review.",
            19: "THE BRIEFER",
            21: "SessionStart",
            22: "Echo the branch and any failing tests, so the agent starts oriented.",
            23: "The first two are this lab. The other two take about a minute each.",
        },
    ),
    dict(  # 61
        src=59,
        bg="light",
        text={
            0: "THE ONE THING THAT WILL CATCH YOU",
            1: "A hook signals its decision through the exit code. The numbers are not what you would guess.",
            5: "exit 0",
            6: "Fine, carry on.",
            7: "Success. Anything on stdout can add context.",
            10: "exit 2",
            11: "BLOCK IT.",
            12: "stderr is handed back to the agent as the reason.",
            15: "exit 1",
            16: "Nothing happens.",
            17: "A non-blocking error. The action proceeds anyway.",
            18: "Unix says 1 means failure. A policy hook that exits 1 enforces nothing at all.",
            20: ".claude/settings.json  +  .claude/hooks/     ·     manage them with /hooks",
        },
    ),
    dict(  # 62
        src=60,
        bg="light",
        text={
            0: "THE FULL CATALOGUE",
            1: "Reference, not memorisation. Know the six; know this page exists.",
            4: "CLAUDE CODE  ·  ABOUT THIRTY EVENTS",
            5: "Session",
            6: "SessionStart · Setup · SessionEnd",
            7: "Turn",
            8: "UserPromptSubmit · UserPromptExpansion · Stop · StopFailure",
            9: "Tools",
            10: "PreToolUse · PostToolUse · PostToolUseFailure · PostToolBatch · PermissionRequest · PermissionDenied",
            11: "Agents & tasks",
            12: "SubagentStart · SubagentStop · TaskCreated · TaskCompleted · TeammateIdle",
            13: "Context",
            14: "PreCompact · PostCompact · InstructionsLoaded",
            15: "Environment",
            16: "ConfigChange · CwdChanged · FileChanged · WorktreeCreate · WorktreeRemove",
            17: "MCP & display",
            18: "Elicitation · ElicitationResult · Notification · MessageDisplay",
            # The right-hand column was Codex's event list. Repurposed as the
            # short list that actually matters, so the space still earns itself.
            20: "THE SIX YOU WILL WIRE",
            21: "SessionStart",
            22: "UserPromptSubmit",
            23: "PreToolUse",
            24: "PostToolUse",
            25: "Stop",
            26: "SubagentStop",
            27: " ",
            28: " ",
            29: " ",
            30: " ",
            31: " ",
            33: "code.claude.com/docs/en/hooks",
        },
    ),
    dict(  # 63
        src=61,
        bg="light",
        text={
            0: "EVALS · SCORING WHAT TESTS CAN'T",
            1: "The harness proves correctness. A briefing has no correct answer.",
            4: (
                "A TEST",
                " answers pass or fail.        ",
                "AN EVAL",
                " answers with a number.",
            ),
            6: "1",
            7: "Write a rubric",
            8: "Grounded, attributed, specific, so-what, honest, brief. Two points each.",
            10: "2",
            11: "Let a model grade",
            12: "A read-only sub-agent scores each briefing against the rubric.",
            14: "3",
            15: "Gate on the score",
            16: "CI blocks any change that scores worse than what you already had.",
            17: ("IN PLAIN TERMS   ", "Gate on the score dropping, not on perfection."),
            19: "If you cannot test it, score it. If you cannot score it, do not automate it.",
        },
    ),
    dict(  # 64 — parallel agents, now that the harness is real
        src=37,
        bg="light",
        text={
            0: "AND NOW YOU CAN RUN MORE THAN ONE",
            1: (
                "This belongs here, not in section 2",
                ": one agent you can watch. Three you cannot.",
            ),
            4: "main repo",
            5: "your source of truth",
            6: "›",
            8: "Agent A  ·  its own worktree",
            9: "claude -w alerts-ui",
            10: "›",
            12: "Agent B  ·  its own worktree",
            13: "claude -w brief-window",
            14: "›",
            16: "YOU",
            17: [
                "Two green diffs.",
                "Which one ships?",
                "That judgement does",
                "not scale by adding",
                "more agents.",
            ],
            19: (
                "claude -w <name>",
                "  — branch worktree-<name>, its own folder under .claude/worktrees/, "
                "an agent already in it.",
            ),
            20: (
                "The harness is what makes this safe. ",
                "Each worktree has to come back green on its own; two passing "
                "checks still do not prove the two belong in one repo.",
            ),
        },
    ),
    dict(  # 65 — the worktree workflow, spelled out
        src=33,
        bg="light",
        text={
            0: "TWO AGENTS, END TO END",
            1: "Only the first command is Claude's. The rest is plain git.",
            4: "1",
            5: (
                "Start two.   ",
                "claude -w alerts-ui in one terminal, claude -w brief-window in another.",
            ),
            7: "2",
            8: (
                "Same brief to both.   ",
                "One prompt, one definition of done. Then commit inside each worktree.",
            ),
            10: "3",
            11: (
                "Compare from the main repo.   ",
                "git diff main worktree-alerts-ui --stat, then the same for the other.",
            ),
            13: "4",
            14: (
                "Merge the one you pick.   ",
                "git merge worktree-alerts-ui. There is no Claude merge command.",
            ),
            16: "5",
            17: (
                "Clean up.   ",
                "git branch -d, then git worktree remove .claude/worktrees/<name>.",
            ),
        },
    ),
    dict(  # 66
        src=62,
        bg="light",
        text={
            0: "MAKING IT STICK AFTER TODAY",
            1: "Everything so far lives on one laptop. These three make it survive other people.",
            4: "CI",
            5: "GitHub Actions runs the harness and the build on every push and pull request.",
            6: ("SO THAT  ", "someone who was never in this room still cannot break it."),
            8: ".github/workflows/ci.yml",
            10: "HEADLESS",
            11: "Run the agent one-shot from a script, inside a verification loop.",
            12: ("SO THAT  ", "the routine work happens without you in a conversation."),
            14: "claude -p “…”",
            16: "SECURITY PASS",
            17: "Correctness, secrets and licensing, reviewed over the diff before merge.",
            18: ("SO THAT  ", "nothing ships that you could not explain to someone else."),
            20: "/security-review",
            21: (
                "Automate the generation, automate the verification, and keep the "
                "sign-off human. Accountability does not delegate."
            ),
        },
    ),
    dict(  # 67
        src=63,
        bg="emphasis",
        text={
            4: "THE ONE RULE FOR THIS SECTION",
            5: ["Don't read harder.", "Build the proof."],
            6: (
                "Every time you feel the urge to scroll the diff looking for the bug, "
                "ask instead: what test, what sub-agent, or what gate would have "
                "caught this for me?"
            ),
            7: "The harness is the artefact. Everything else is a habit, and habits decay.",
            8: "It is also how you already run a team you cannot read line by line.",
        },
    ),
    dict(  # 68
        src=64,
        bg="light",
        text={
            0: "IN THE LAB — 42 MINUTES",
            1: "Four blocks, and a fifth if you are quick. You orchestrate; you do not type.",
            5: "A",
            6: "The harness",
            7: "One command: lint, types, tests. Then tests over the digest, failing first.",
            8: "13 min",
            11: "B",
            12: "The sub-agents",
            13: "Create the test-writer, the read-only reviewer, and the verifier.",
            14: "9 min",
            17: "C",
            18: "The team",
            19: "Ship the time-window briefing end to end, test-first, whole team.",
            20: "14 min",
            23: "D",
            24: "Lock it in",
            25: "Two hooks, CI, a security pass. Prove the guardrail blocks you.",
            26: "6 min",
            27: "Ahead? Block E: claude -w, two agents, two worktrees, one decision. Behind? Check out the tag.",
        },
    ),
    dict(  # 69
        src=65,
        bg="light",
        text={
            0: "FIVE GOLDEN RULES",
            1: "The ones worth carrying out of the room.",
            5: "1",
            6: ("Harness first.   ", "Write the check before the feature. Green is the definition of done."),
            9: "2",
            10: ("Fail it once.   ", "A test that has never failed is decoration, not proof."),
            13: "3",
            14: ("Narrow the agents.   ", "One job, minimal tools. The reviewer never gets write access."),
            17: "4",
            18: ("Orchestrate, don't type.   ", "Pick the work, arbitrate disputes, decide when it is finished."),
            21: "5",
            22: ("Enforce it in the tool.   ", "Hooks and CI, not good intentions."),
        },
    ),
    dict(  # 70
        src=66,
        bg="light",
        text={
            0: "ON MONDAY, WITH YOUR OWN TEAMS",
            1: "Today was one app on a projector. This is the order to do it in on work that matters.",
            5: "1",
            6: "Ask for the harness",
            7: "One repo, one command: lint, types, tests. Ask to see it fail once.",
            8: "THIS WEEK",
            11: "2",
            12: "Fund one agent, one hook",
            13: "A read-only reviewer, and a hook that blocks a recurring mistake.",
            14: "THIS MONTH",
            17: "3",
            18: "Make it the default",
            19: "Harness into CI, an eval for what tests cannot judge, a named owner.",
            20: "THIS QUARTER",
            22: "Start where the diffs already make someone nervous.",
        },
    ),
    dict(  # 71
        src=67,
        bg="emphasis",
        text={
            5: FOOTER,
            6: "THE HARNESS IS THE PART THAT SCALES",
            7: "That's the job.",
            8: (
                "You ran the loop. You made it repeatable. Then you built the system "
                "that produces the work and proves it. The same skills scale from "
                "this app to a production service — only the size of the harness "
                "changes. What does not change is that the sign-off is still yours."
            ),
        },
    ),
]


# --------------------------------------------------------------------------
def main() -> int:
    prs, slides = de.build_deck(SOURCE, [s["src"] for s in SLIDES])
    rescued: list[str] = []

    for n, (spec, slide) in enumerate(zip(SLIDES, slides), 1):
        try:
            de.set_slide_text(slide, spec["text"])
        except (IndexError, ValueError) as exc:
            raise SystemExit(
                f"slide {n} (from source {spec['src']}): {exc}\n"
                + "\n".join(
                    f"  {i:2d} {sh.name}: "
                    + (repr(sh.text_frame.text[:60]) if sh.has_text_frame else "-")
                    for i, sh in enumerate(slide.shapes)
                )
            ) from exc
        de.set_background(slide, de.BG[spec["bg"]])
        text_map, fill_map = de.MAPS[spec["bg"]]
        de.recolour(slide, text_map, fill_map)
        de.soften_large_fills(slide)
        de.separate_touching_fills(slide)
        de.fix_panel_accents(slide)
        de.retype(slide)
        rescued.extend(
            f"slide {n}: {c}"
            for c in de.harmonise_text_contrast(slide, de.BG[spec["bg"]])
        )
        de.restyle_branding(
            slide, spec["bg"], WORDMARK, CORNER, spec.get("corner")
        )

    prs.save(str(OUTPUT))
    print(f"{len(prs.slides)} slides → {OUTPUT.relative_to(ROOT)}")
    if rescued:
        print(f"\n{len(rescued)} runs moved along the ramp to stay readable:")
        for line in rescued:
            print("  ", line)

    problems = de.audit(prs)
    if problems:
        print(f"\n{len(problems)} audit failures:")
        for line in problems[:40]:
            print("  ", line)

    tight = de.overflow_report(prs)
    if tight:
        print(f"\n{len(tight)} boxes may overflow:")
        for line in tight:
            print("  ", line)
    if not problems and not tight:
        print("audit clean, nothing overflowing")
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
