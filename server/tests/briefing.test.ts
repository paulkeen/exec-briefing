import { describe, expect, it } from 'vitest';
import {
  ARTICLE_PRESETS,
  SCOPE_PRESETS,
  SYSTEM_PROMPT,
  buildArticleContext,
  buildDigest,
  dedupeByTitle,
  formatDate,
  stripHtml,
} from '../src/briefing.js';
import type { Article } from '../src/types.js';

// A minimal article: the tests care about title/feed/date/text, nothing else.
function article(over: Partial<Article> = {}): Article {
  return {
    id: Math.random().toString(36).slice(2),
    feedId: 'feed1',
    feedTitle: 'HR Dive',
    category: 'HR Tech',
    guid: null,
    title: 'Lattice raises a round',
    link: 'https://example.com/a',
    author: null,
    summary: '<p>Some <b>summary</b> text.</p>',
    content: '<p>Body text.</p>',
    thumbnail: null,
    publishedAt: Date.UTC(2026, 7, 20),
    fetchedAt: Date.UTC(2026, 7, 20),
    read: false,
    fullFetched: false,
    summaryOnly: false,
    ...over,
  };
}

describe('stripHtml', () => {
  it('removes tags, scripts and styles and collapses whitespace', () => {
    const html =
      '<style>.x{}</style><script>bad()</script><p>Hello   <b>world</b></p>';
    expect(stripHtml(html)).toBe('Hello world');
  });

  it('decodes the entities feeds actually emit', () => {
    expect(stripHtml('<p>A&nbsp;&amp;&nbsp;B &lt;ok&gt; &#39;quoted&#39;</p>')).toBe(
      "A & B <ok> 'quoted'",
    );
  });

  it('is safe on empty input', () => {
    expect(stripHtml(null)).toBe('');
    expect(stripHtml(undefined)).toBe('');
  });
});

describe('formatDate', () => {
  it('formats a timestamp as an ISO date', () => {
    expect(formatDate(Date.UTC(2026, 0, 5))).toBe('2026-01-05');
  });

  it('says so when an article has no date', () => {
    expect(formatDate(null)).toBe('undated');
  });
});

describe('dedupeByTitle', () => {
  it('collapses the same story syndicated under different publications', () => {
    const items = dedupeByTitle([
      article({ title: 'Lattice raises $80M - TechCrunch' }),
      article({ title: 'Lattice raises $80M | HR Dive' }),
      article({ title: 'Workday buys a survey vendor' }),
    ]);
    expect(items.map((a) => a.title)).toEqual([
      'Lattice raises $80M - TechCrunch',
      'Workday buys a survey vendor',
    ]);
  });

  it('ignores case and punctuation differences', () => {
    const items = dedupeByTitle([
      article({ title: 'AI, performance reviews and the law' }),
      article({ title: 'AI performance reviews and the law' }),
    ]);
    expect(items).toHaveLength(1);
  });

  it('keeps the first (most recent) copy', () => {
    const items = dedupeByTitle([
      article({ title: 'Same story', publishedAt: Date.UTC(2026, 7, 21) }),
      article({ title: 'Same story', publishedAt: Date.UTC(2026, 7, 1) }),
    ]);
    expect(items[0].publishedAt).toBe(Date.UTC(2026, 7, 21));
  });
});

describe('buildDigest', () => {
  it('respects the cap, because the cap is what keeps a briefing affordable', () => {
    const many = Array.from({ length: 50 }, (_, i) =>
      article({ title: `Story number ${i}` }),
    );
    const digest = buildDigest(many, 'everything unread', 10);
    expect(digest).toContain('(10 unread items in everything unread)');
    expect(digest).toContain('[10] Story number 9');
    expect(digest).not.toContain('[11]');
  });

  it('numbers items and names the source and date of each', () => {
    const digest = buildDigest([article()], 'HR Tech', 20);
    expect(digest).toContain('[1] Lattice raises a round');
    expect(digest).toContain('HR Dive · HR Tech · 2026-08-20');
  });

  it('carries plain-text snippets, never raw HTML', () => {
    const digest = buildDigest([article()], 'HR Tech', 20);
    expect(digest).toContain('Some summary text.');
    expect(digest).not.toContain('<b>');
  });

  it('tells the model to say nothing rather than brief from memory when empty', () => {
    const digest = buildDigest([], 'Alerts', 20);
    expect(digest).toContain('NO ARTICLES');
    expect(digest.toLowerCase()).toContain('rather than briefing from memory');
  });

  // Recorded gap, not a bug to fix here. Nothing in this app knows what "this
  // week" means: the digest is built from *unread* articles with no date window,
  // so a three-week-old unread item lands in a briefing asked for "this week".
  // This test asserts the behaviour we would want, and is expected to fail until
  // the digest takes a time window.
  it.fails('does not yet scope a weekly briefing to the last seven days', () => {
    const now = Date.now();
    const digest = buildDigest(
      [
        article({ title: 'Fresh item', publishedAt: now - 2 * 86400_000 }),
        article({ title: 'Stale item', publishedAt: now - 30 * 86400_000 }),
      ],
      'this week',
      20,
    );
    expect(digest).not.toContain('Stale item');
  });
});

describe('buildArticleContext', () => {
  it('hands over the labelled full text of one article', () => {
    const text = buildArticleContext(
      article({ author: 'A Writer', content: '<p>The whole body.</p>' }),
    );
    expect(text).toContain('Title: Lattice raises a round');
    expect(text).toContain('Source: HR Dive (HR Tech)');
    expect(text).toContain('Author: A Writer');
    expect(text).toContain('Published: 2026-08-20');
    expect(text).toContain('The whole body.');
  });

  it('omits lines it has no value for rather than printing "null"', () => {
    const text = buildArticleContext(article({ author: null, link: null }));
    expect(text).not.toContain('Author:');
    expect(text).not.toContain('Link:');
    expect(text).not.toContain('null');
  });
});

// The system prompt is the product. These assertions are the closest thing the
// repo has to a spec for it: change the prompt deliberately, not accidentally.
describe('the system prompt', () => {
  it('names who it is briefing and what they care about', () => {
    expect(SYSTEM_PROMPT).toContain('Culture Amp');
    expect(SYSTEM_PROMPT).toContain('Lattice');
    expect(SYSTEM_PROMPT).toMatch(/executive/i);
  });

  it('forbids inventing sources and requires the so-what', () => {
    expect(SYSTEM_PROMPT).toMatch(/never invent/i);
    expect(SYSTEM_PROMPT).toMatch(/so what/i);
  });

  it('offers presets for both scopes', () => {
    expect(SCOPE_PRESETS.length).toBeGreaterThan(2);
    expect(ARTICLE_PRESETS.length).toBeGreaterThan(2);
  });
});
