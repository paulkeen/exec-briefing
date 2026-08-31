// The seed files are shipped content, so they get tested like code: a typo in
// the OPML or the alert list is a broken first run for everyone.
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseOpml } from '../src/opml.js';

const root = path.resolve(import.meta.dirname, '..', '..');
const opmlPath = path.join(root, 'assets', 'Briefing_Feeds.opml');
const alertsPath = path.join(root, 'assets', 'Briefing_Alerts.json');

describe('the seeded sources', () => {
  const feeds = parseOpml(fs.readFileSync(opmlPath, 'utf8'));

  it('parses into a healthy number of feeds', () => {
    expect(feeds.length).toBeGreaterThan(15);
  });

  it('covers the categories the briefing prompt assumes', () => {
    const categories = new Set(feeds.map((f) => f.category));
    expect(categories).toContain('HR Tech');
    expect(categories).toContain('AI');
  });

  it('gives every feed a title and an https url', () => {
    for (const f of feeds) {
      expect(f.title.trim().length).toBeGreaterThan(0);
      expect(f.xmlUrl).toMatch(/^https:\/\//);
    }
  });

  it('has no duplicate feed urls', () => {
    expect(new Set(feeds.map((f) => f.xmlUrl)).size).toBe(feeds.length);
  });
});

describe('the seeded alerts', () => {
  const alerts = JSON.parse(fs.readFileSync(alertsPath, 'utf8')) as {
    title: string;
    query: string;
    region: string;
    freshness: string;
  }[];

  it('tracks Culture Amp and its named competitors', () => {
    const titles = alerts.map((a) => a.title).join(' | ');
    expect(titles).toContain('Culture Amp');
    expect(titles).toContain('Lattice');
    expect(titles).toContain('15Five');
  });

  it('gives every alert a query and a valid freshness window', () => {
    for (const a of alerts) {
      expect(a.query.trim().length).toBeGreaterThan(0);
      expect(['', '1d', '7d', '30d', '1y']).toContain(a.freshness);
      expect(a.region).toMatch(/^[A-Z]{2}$/);
    }
  });
});
