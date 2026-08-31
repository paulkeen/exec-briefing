import { describe, expect, it } from 'vitest';
import { buildGoogleNewsUrl, normalizeFreshness } from '../src/alerts.js';

describe('normalizeFreshness', () => {
  it('accepts the windows the UI offers', () => {
    for (const f of ['', '1d', '7d', '30d', '1y']) {
      expect(normalizeFreshness(f)).toBe(f);
    }
  });

  it('falls back to no window for anything else', () => {
    expect(normalizeFreshness('42d')).toBe('');
    expect(normalizeFreshness(undefined)).toBe('');
    expect(normalizeFreshness('  ')).toBe('');
  });
});

describe('buildGoogleNewsUrl', () => {
  it('encodes a quoted phrase so "Culture Amp" stays one term', () => {
    const url = new URL(buildGoogleNewsUrl('"Culture Amp"', 'AU', ''));
    expect(url.origin + url.pathname).toBe('https://news.google.com/rss/search');
    expect(url.searchParams.get('q')).toBe('"Culture Amp"');
  });

  it('appends the freshness window as Google’s when: operator', () => {
    const url = new URL(buildGoogleNewsUrl('Lattice', 'US', '7d'));
    expect(url.searchParams.get('q')).toBe('Lattice when:7d');
  });

  it('omits the operator entirely when there is no window', () => {
    const url = new URL(buildGoogleNewsUrl('Lattice', 'US', ''));
    expect(url.searchParams.get('q')).toBe('Lattice');
  });

  it('sets the regional parameters together', () => {
    const url = new URL(buildGoogleNewsUrl('Perceptyx', 'AU', '30d'));
    expect(url.searchParams.get('hl')).toBe('en-AU');
    expect(url.searchParams.get('gl')).toBe('AU');
    expect(url.searchParams.get('ceid')).toBe('AU:en');
  });
});
