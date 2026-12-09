import { describe, expect, it } from 'vitest';
import { compareVersions, RELEASES, unseenRelease, type Release } from '../src/data/whatsNew';
import en from '../src/i18n/en.json';
import pkg from '../package.json';

const R: Release[] = [
  { version: '1.10.0', date: '2026-12-20', items: [] },
  { version: '1.9.0', date: '2026-12-09', items: [] },
];

describe("what's new", () => {
  it('compares versions as numbers', () => {
    expect(compareVersions('1.10.0', '1.9.2')).toBe(1);
    expect(compareVersions('1.9.0', '1.9.0')).toBe(0);
    expect(compareVersions('1.8.1', '1.9.0')).toBe(-1);
  });
  it('a device that had the app before hears about the newest release once', () => {
    expect(unseenRelease('', '1.10.0', R)?.version).toBe('1.10.0');
    expect(unseenRelease('1.9.0', '1.10.0', R)?.version).toBe('1.10.0');
    expect(unseenRelease('1.10.0', '1.10.0', R)).toBeNull();
  });
  it('a quiet fix with no entry shows nothing; an entry ahead of the running app is not shown', () => {
    expect(unseenRelease('1.10.0', '1.10.1', R)).toBeNull();
    expect(unseenRelease('1.8.1', '1.9.0', R)?.version).toBe('1.9.0');
  });
  it('the newest entry is this version, newest first, every line in English', () => {
    expect(RELEASES[0].version).toBe(pkg.version);
    for (let i = 1; i < RELEASES.length; i++) expect(compareVersions(RELEASES[i - 1].version, RELEASES[i].version)).toBe(1);
    for (const r of RELEASES) for (const k of r.items) expect(en).toHaveProperty([k]);
  });
});
