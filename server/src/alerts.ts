// Alert URL building. An "alert" is a keyword topic — Culture Amp, a competitor,
// a market theme — tracked as a Google News search feed, which is why it reuses
// the whole feed/article/briefing machinery. Kept pure (no db, no network) so it
// is directly testable.

const FRESHNESS = new Set(['', '1d', '7d', '30d', '1y']);

export function normalizeFreshness(f: string | undefined): string {
  const v = (f ?? '').trim();
  return FRESHNESS.has(v) ? v : '';
}

// Build a Google News search RSS URL for a keyword or phrase. `freshness` maps
// to Google's `when:` operator (7d = the last seven days). `region` is an ISO
// country used for hl/gl/ceid; the language is English.
export function buildGoogleNewsUrl(
  query: string,
  region: string,
  freshness: string,
): string {
  const lang = 'en';
  const q = freshness ? `${query} when:${freshness}` : query;
  const params = new URLSearchParams({
    q,
    hl: `${lang}-${region}`,
    gl: region,
    ceid: `${region}:${lang}`,
  });
  return `https://news.google.com/rss/search?${params.toString()}`;
}
