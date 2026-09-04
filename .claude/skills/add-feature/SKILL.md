---
name: add-feature
description: Explore, plan, implement, verify and summarise a feature on Executive Briefing, following CLAUDE.md. Use when asked to add or change a feature in this repo.
argument-hint: <what the feature should do, as an outcome>
disable-model-invocation: true
---

Feature request: $ARGUMENTS

Work it in five steps, in order, and show me each one.

1. **Explore.** Find the files this feature touches. Report what you found in three
   lines — no file dumps.
2. **Plan.** Briefly. Surface any real decision (a trade-off between cost, latency and
   quality; a schema change; anything that alters what the model sees) instead of
   deciding it quietly. If there is such a decision, stop and ask.
3. **Implement**, following `CLAUDE.md`. If the change touches
   `server/src/briefing.ts`, the test comes with it — that is a hard rule, and a hook
   will block you otherwise.
4. **Prove it.** Run `make check`. Then exercise the actual path: hit the endpoint with
   curl, or say exactly what to click in the running app.
5. **Summarise** with `git diff --stat`: what you verified, and what you left out.

Do not ask me to open files or type code. Report symptoms, not instructions.

---

This is a **user-invoked** skill: `disable-model-invocation: true` means Claude never
starts it on its own. You choose when a feature run begins. Compare
`briefing-conventions`, which is the opposite — Claude reaches for it unasked, and you
cannot invoke it at all.
