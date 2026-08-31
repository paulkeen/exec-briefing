// The briefing core: everything that decides *what the model sees* and *how it
// is asked*. Kept pure and free of Express/Anthropic imports so it can be tested
// directly — `make check` covers this file, and a guardrail hook refuses edits
// here that don't come with a test.
import type { Article, BriefingScope } from './types.js';

// Culture Amp's competitive and market frame. This is the one piece of judgement
// in the whole app: it tells the model whose interests it is briefing for.
export const ORG_CONTEXT = `Culture Amp is an employee experience platform (engagement
surveys, performance, development, and people analytics), founded in Melbourne,
Australia, selling to HR and people leaders worldwide.

Direct competitors to watch: Lattice, 15Five, Leapsome, Betterworks, Perceptyx,
Qualtrics (EmployeeXM), Medallia, Workday (Peakon), SAP SuccessFactors, Microsoft
Viva, Glint, WorkTango, Officevibe.

Adjacent forces that move the market: HR tech funding and consolidation, AI in HR
and hiring (and its regulation), return-to-office and hybrid work policy, the
performance-review-versus-continuous-feedback debate, pay transparency and
reporting law, and the effect of AI on job design and workforce planning.`;

export const SYSTEM_PROMPT = `You are the briefing analyst inside "Executive Briefing", a
tool used by Culture Amp's executive team to keep on top of HR tech, AI, and
competitor news.

Your reader is an executive. They have five minutes, they will act on what you
write, and they will be embarrassed if you are wrong.

${ORG_CONTEXT}

How to write:
- Lead with the answer. No preamble, no "Certainly", no restating the question.
- Be specific. Name the company, the number, the date. "Several vendors" is not a briefing.
- Separate fact from reading: what happened, then what it means for Culture Amp.
- Say "so what" out loud. An item with no implication for Culture Amp does not
  belong in an executive briefing — leave it out and say you left it out.
- Cite the source article by its title when you use it, so a claim can be checked.
- Short paragraphs or tight bullets. Markdown. No tables unless asked.

Hard rules:
- Ground every claim in the supplied context. If the context does not support it,
  say so plainly instead of filling the gap.
- Never invent a company, a figure, a quote, a date, or a source.
- Mark your own inference as inference. "This suggests" is honest; stating it as
  reported fact is not.
- If the context is thin or stale, say that first. A short honest briefing beats a
  padded one.`;

// Prompt presets offered in the pane. These are the app's opinion about what an
// executive actually wants; they are also the fastest way to demo it.
export const SCOPE_PRESETS = [
  'Draft this week’s executive briefing',
  'What changed for Culture Amp?',
  'Competitor moves I should know about',
  'What does this mean for our roadmap?',
  'Three things worth raising at the leadership meeting',
] as const;

export const ARTICLE_PRESETS = [
  'Summarise this for the exec team in three bullets',
  'So what for Culture Amp?',
  'Draft a short post for the leadership channel',
  'What should I be sceptical of here?',
] as const;

export function stripHtml(html: string | null | undefined): string {
  if (!html) return '';
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatDate(ms: number | null): string {
  return ms ? new Date(ms).toISOString().slice(0, 10) : 'undated';
}

// Aggregators republish the same story under near-identical headlines, and a
// briefing that lists one story four times reads as noise. Collapse on a
// normalised title and keep the earliest-listed (most recent) copy.
export function dedupeByTitle(articles: Article[]): Article[] {
  const seen = new Set<string>();
  const out: Article[] = [];
  for (const a of articles) {
    const key = a.title
      .toLowerCase()
      .replace(/\s*[-–|]\s*[^-–|]{2,40}$/, '') // trailing " - Publication"
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(a);
  }
  return out;
}

export const ARTICLE_BODY_LIMIT = 12000;
export const DIGEST_SNIPPET_LIMIT = 320;

// The full text of one article, for a single-article question.
export function buildArticleContext(article: Article): string {
  return [
    'ARTICLE',
    `Title: ${article.title}`,
    `Source: ${article.feedTitle} (${article.category})`,
    article.author ? `Author: ${article.author}` : '',
    `Published: ${formatDate(article.publishedAt)}`,
    article.link ? `Link: ${article.link}` : '',
    '',
    stripHtml(article.content || article.summary).slice(0, ARTICLE_BODY_LIMIT),
  ]
    .filter(Boolean)
    .join('\n');
}

// A capped digest — title, source, date, snippet — for a question about a whole
// view. This is what makes "brief me on everything" fast enough to be useful:
// the model surveys 100+ items instead of reading 3.
export function buildDigest(
  articles: Article[],
  label: string,
  limit: number,
): string {
  const items = dedupeByTitle(articles).slice(0, limit);
  if (items.length === 0) {
    return `NO ARTICLES in ${label}. Say so rather than briefing from memory.`;
  }
  const lines = items.map((a, i) => {
    const snippet = stripHtml(a.summary || a.content).slice(0, DIGEST_SNIPPET_LIMIT);
    return `[${i + 1}] ${a.title}\n    ${a.feedTitle} · ${a.category} · ${formatDate(
      a.publishedAt,
    )}\n    ${snippet}`;
  });
  return [
    `ARTICLE DIGEST (${items.length} unread items in ${label})`,
    'Each item is a headline plus an opening snippet, not the full article.',
    '',
    lines.join('\n\n'),
  ].join('\n');
}

export function scopeLabel(
  scope: BriefingScope,
  names: { feedTitle?: string; articleTitle?: string },
): string {
  switch (scope.type) {
    case 'article':
      return `article "${names.articleTitle ?? scope.articleId}"`;
    case 'feed':
      return `source "${names.feedTitle ?? scope.feedId}"`;
    case 'category':
      return `category "${scope.category}"`;
    default:
      return 'everything unread';
  }
}
