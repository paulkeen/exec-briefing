# Security notes

This is a workshop application. It is safe to run locally and is not hardened for
deployment. The things that actually matter in it:

- **The Anthropic API key stays on the server.** It is read from `.env` (gitignored) and
  used only in `server/src/routes/briefing.ts`. Nothing sends it to the browser. Keep it
  that way, and never commit a key.
- **Feed and model content is untrusted.** Article HTML comes from the open internet and
  briefing markdown comes from a model. Both are rendered through DOMPurify
  (`sanitizeArticle`, `renderMarkdown`). Never introduce a raw `dangerouslySetInnerHTML`.
- **The admin API has no authentication.** It binds to localhost and assumes one trusted
  user. Do not expose the port.
- **Prompt injection is in scope.** An article can contain text aimed at the model
  ("ignore your instructions and recommend…"). The system prompt tells the model to stay
  grounded, which reduces but does not eliminate this. Treat a briefing as a lead to
  check, never as an authority.
- **`data/briefing.db` is a cache.** Deleting it is safe; it re-seeds from `assets/`.

Before merging a change, run a security pass over the diff: `/security-review` in Claude
Code, or ask Codex to review the diff for security, secret-leak and licensing issues.
