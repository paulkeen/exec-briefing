import { Readability } from '@mozilla/readability';
import { parseHTML } from 'linkedom';

// Some feeds only publish a short summary. When the user opens such an article
// we fetch the original page and extract the readable content with Mozilla's
// Readability (the Firefox Reader View engine), parsed by linkedom.

// 'ok'     — extracted usable content
// 'empty'  — fetched fine but nothing worth extracting (don't retry)
// 'failed' — couldn't fetch (network/timeout/blocked/non-HTML) → retry later
export type ExtractStatus = 'ok' | 'empty' | 'failed';

export interface ExtractResult {
  status: ExtractStatus;
  content: string | null;
}

// A real browser UA avoids the laziest bot blocks; sites that still refuse just
// fall back to the summary.
const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0 Safari/537.36';

const MAX_HTML_BYTES = 5_000_000;
const FETCH_TIMEOUT_MS = 15_000;

function stripTagsLength(html: string): number {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().length;
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

// Resolve relative src/href to absolute against the article URL. linkedom's
// baseURI support is partial, so this runs as a safety net after Readability.
function absolutizeUrls(html: string, base: string): string {
  return html.replace(
    /\b(src|href)=("|')(?!https?:|data:|mailto:|#)([^"']*)\2/gi,
    (_m, attr, quote, url) => {
      try {
        return `${attr}=${quote}${new URL(url, base).href}${quote}`;
      } catch {
        return `${attr}=${quote}${url}${quote}`;
      }
    },
  );
}

async function fetchHtml(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en',
      },
    });
    if (!res.ok) return null;
    const type = res.headers.get('content-type') ?? '';
    if (!/text\/html|application\/xhtml/i.test(type)) return null;
    const html = await res.text();
    return html.length > MAX_HTML_BYTES ? html.slice(0, MAX_HTML_BYTES) : html;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchArticleContent(url: string): Promise<ExtractResult> {
  const html = await fetchHtml(url);
  // Couldn't fetch — treat as transient so it retries next time.
  if (html === null) return { status: 'failed', content: null };

  try {
    // Inject <base> so document.baseURI resolves relative URLs during parse.
    const baseTag = `<base href="${escapeAttr(url)}">`;
    const withBase = /<head[^>]*>/i.test(html)
      ? html.replace(/<head([^>]*)>/i, `<head$1>${baseTag}`)
      : `<html><head>${baseTag}</head><body>${html}</body></html>`;

    const { document } = parseHTML(withBase) as any;
    const article = new Readability(document).parse();
    if (!article?.content) return { status: 'empty', content: null };

    const content = absolutizeUrls(article.content, url);
    // Guard against extractions that are just a nav shell or a paywall stub.
    if (stripTagsLength(content) < 200) return { status: 'empty', content: null };
    return { status: 'ok', content };
  } catch {
    return { status: 'empty', content: null };
  }
}
