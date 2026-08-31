// Saved briefings. A briefing is worth keeping precisely because the articles
// behind it are not: the article cache is pruned on a TTL, so this table stores
// the finished text and the source titles rather than foreign keys.
import crypto from 'node:crypto';
import { db } from './db.js';
import type { SavedBriefing } from './types.js';

const HISTORY_LIMIT = 200;

function rowToBriefing(r: any): SavedBriefing {
  let sources: string[] = [];
  try {
    const parsed = JSON.parse(r.sources ?? '[]');
    if (Array.isArray(parsed)) sources = parsed.filter((s) => typeof s === 'string');
  } catch {
    /* a malformed row must never break the list */
  }
  return {
    id: r.id,
    title: r.title,
    scopeLabel: r.scope_label,
    prompt: r.prompt,
    body: r.body,
    model: r.model,
    sources,
    createdAt: r.created_at,
  };
}

export function listBriefings(limit = 50): SavedBriefing[] {
  return db
    .prepare('SELECT * FROM briefings ORDER BY created_at DESC LIMIT ?')
    .all(limit)
    .map(rowToBriefing);
}

export function getBriefing(id: string): SavedBriefing | undefined {
  const row = db.prepare('SELECT * FROM briefings WHERE id = ?').get(id);
  return row ? rowToBriefing(row) : undefined;
}

export function saveBriefing(input: {
  title: string;
  scopeLabel: string;
  prompt: string;
  body: string;
  model: string;
  sources: string[];
}): SavedBriefing {
  const id = crypto.randomBytes(8).toString('hex');
  db.prepare(
    `INSERT INTO briefings (id, title, scope_label, prompt, body, model, sources, created_at)
     VALUES (@id, @title, @scopeLabel, @prompt, @body, @model, @sources, @createdAt)`,
  ).run({
    id,
    title: input.title.slice(0, 200),
    scopeLabel: input.scopeLabel,
    prompt: input.prompt,
    body: input.body,
    model: input.model,
    sources: JSON.stringify(input.sources.slice(0, 200)),
    createdAt: Date.now(),
  });
  // Keep the table small; it is a convenience, not an archive of record.
  db.prepare(
    `DELETE FROM briefings WHERE id NOT IN (
       SELECT id FROM briefings ORDER BY created_at DESC LIMIT ?
     )`,
  ).run(HISTORY_LIMIT);
  return getBriefing(id)!;
}

export function deleteBriefing(id: string): void {
  db.prepare('DELETE FROM briefings WHERE id = ?').run(id);
}
