import { XMLBuilder, XMLParser } from 'fast-xml-parser';
import crypto from 'node:crypto';

export interface ParsedFeed {
  title: string;
  xmlUrl: string;
  htmlUrl: string | null;
  category: string;
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  isArray: (name) => name === 'outline',
});

export function feedIdForUrl(xmlUrl: string): string {
  return crypto.createHash('sha1').update(xmlUrl).digest('hex').slice(0, 16);
}

function titleFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

// Walk the outline tree. A group outline (no xmlUrl) contributes its title as a
// fallback category for the feeds nested inside it. A feed's own `category`
// attribute always wins; comma-separated categories collapse to the first.
function walk(
  outlines: any[] | undefined,
  inheritedCategory: string,
  out: ParsedFeed[],
): void {
  if (!outlines) return;
  for (const node of outlines) {
    const xmlUrl: string | undefined = node['@_xmlUrl'] || node['@_xmlurl'];
    const rawCategory: string | undefined = node['@_category'];
    const title: string | undefined = node['@_title'] || node['@_text'];

    if (xmlUrl) {
      const category = (rawCategory?.split(',')[0].trim() ||
        inheritedCategory ||
        'Uncategorized') as string;
      out.push({
        title: (title || '').trim() || titleFromUrl(xmlUrl),
        xmlUrl: xmlUrl.trim(),
        htmlUrl: (node['@_htmlUrl'] as string | undefined)?.trim() || null,
        category,
      });
    }

    if (node.outline) {
      // This node is a group; use its title as the inherited category.
      const groupCategory = (title || '').trim() || inheritedCategory;
      walk(node.outline, groupCategory, out);
    }
  }
}

export function parseOpml(xml: string): ParsedFeed[] {
  const doc = parser.parse(xml);
  const body = doc?.opml?.body;
  const feeds: ParsedFeed[] = [];
  walk(body?.outline, '', feeds);

  // De-duplicate by xmlUrl, keeping the first occurrence.
  const seen = new Set<string>();
  return feeds.filter((f) => {
    if (seen.has(f.xmlUrl)) return false;
    seen.add(f.xmlUrl);
    return true;
  });
}

// Build an OPML document grouping feeds under category outlines, suitable for
// re-importing into any reader.
export function buildOpml(
  feeds: { title: string; xmlUrl: string; htmlUrl: string | null; category: string }[],
): string {
  const byCategory = new Map<string, typeof feeds>();
  for (const feed of feeds) {
    const list = byCategory.get(feed.category) ?? [];
    list.push(feed);
    byCategory.set(feed.category, list);
  }

  const builder = new XMLBuilder({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    format: true,
    suppressEmptyNode: true,
  });

  const categoryOutlines = [...byCategory.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([category, list]) => ({
      '@_text': category,
      '@_title': category,
      outline: list.map((f) => ({
        '@_type': 'rss',
        '@_text': f.title,
        '@_title': f.title,
        '@_xmlUrl': f.xmlUrl,
        ...(f.htmlUrl ? { '@_htmlUrl': f.htmlUrl } : {}),
      })),
    }));

  const doc = {
    '?xml': { '@_version': '1.0', '@_encoding': 'UTF-8' },
    opml: {
      '@_version': '2.0',
      head: { title: 'Executive Briefing export' },
      body: { outline: categoryOutlines },
    },
  };

  return builder.build(doc);
}
