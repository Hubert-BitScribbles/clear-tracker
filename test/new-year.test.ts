// Dates that stay on screen for years say which year, once it's not this one.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLanguage } from '../src/i18n';
import { dayMonthPast } from '../src/i18n/format';
import { pastSpanText, sinceText } from '../src/lib/challengeText';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2027, 0, 1, 10));
});
afterEach(async () => {
  await setLanguage('en');
  vi.useRealTimers();
});
const plain = (s: string) => s.replace(/[\u2009\u202f\u00a0]/g, ' ');

describe('on 1 January 2027', () => {
  it('this year stays short, earlier years say so', () => {
    expect(dayMonthPast('2027-01-01')).toBe('Jan 1');
    expect(dayMonthPast('2026-11-08')).toBe('Nov 8, 2026');
    expect(sinceText('2026-10-02')).toBe('Oct 2, 2026');
    expect(sinceText('2027-01-01')).toBe('Fri, Jan 1');
  });
  it('the challenge record', () => {
    expect(plain(pastSpanText('2026-10-02', '2026-10-04'))).toBe('Oct 2 – 4, 2026');
    expect(plain(pastSpanText('2026-09-28', '2026-10-04'))).toBe('Sep 28 – Oct 4, 2026');
    expect(plain(pastSpanText('2026-12-28', '2027-01-03'))).toBe('Dec 28 – Jan 3'); // ended this year
  });
  it('in German and French', async () => {
    await setLanguage('de');
    expect(plain(pastSpanText('2026-10-02', '2026-10-04'))).toMatch(/^2\.\s?–\s?4\. Okt\. 2026$/);
    await setLanguage('fr');
    expect(plain(pastSpanText('2026-10-02', '2026-10-04'))).toMatch(/^2\s?–\s?4 oct\. 2026$/);
  });
});
