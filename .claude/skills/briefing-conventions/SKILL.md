---
name: briefing-conventions
description: The rules for changing what the briefing model sees — the system prompt, the digest, prompt caching and the cap. Read before editing server/src/briefing.ts or the briefing route.
user-invocable: false
paths: server/src/briefing.ts, server/src/routes/briefing.ts, server/tests/briefing.test.ts
---

You are about to change the part of this app that decides what the model reads. That is
the product, not plumbing. Hold to these.

## The rules

1. **A test comes with every change.** `server/tests/briefing.test.ts` is the spec for
   the prompt and the digest. A `PreToolUse` hook blocks an edit to `briefing.ts` that
   arrives without one, and exits 2 to do it. Change the assertion first, watch it fail,
   then make it pass.
2. **Never let the model answer ungrounded.** Every path must hand over real context or
   say there is none. `buildDigest` returning "NO ARTICLES … rather than briefing from
   memory" is deliberate: an empty view must not become a briefing from training data.
3. **The cap is a cost decision, not a detail.** `config.maxContextArticles` trades
   breadth against dollars and latency. Change it deliberately and say what it now costs
   per briefing.
4. **Keep the cache breakpoint last.** The context block carries
   `cache_control: {type: 'ephemeral'}`. Anything volatile — a timestamp, a request id,
   the user's question — must come *after* it, or the cache never hits and every
   follow-up pays full price.
5. **Deduplicate before you cap.** Aggregators republish one story under many
   headlines; capping first would fill the digest with the same item.
6. **The prompt's promises are testable.** It forbids inventing sources and requires the
   so-what. If you soften either, a test should fail. If no test fails, add one.

## What good looks like

A change here arrives as: a failing test, the smallest edit that makes it pass, and one
sentence on what the briefing will now do differently that a reader would notice.

---

This is a **model-invoked** skill: `user-invocable: false` means it never appears in the
`/` menu, and `paths:` means Claude loads it only when the briefing files are in play.
It is background knowledge, not a command — the opposite of `/add-feature`.
