// Dates that stay on screen for years say which year, once it's not this one.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLanguage } from '../src/i18n';
import { dayMonthPast } from '../src/i18n/format';
import { Data } from '../src/data/compute';
import { buildReport, readyReviews } from '../src/data/report';
import { addDays } from '../src/data/dates';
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

const logged = (from: string, n: number) =>
  new Data({
    entries: Array.from({ length: n }, (_, i) => ({ id: `${i}`, entry_date: addDays(from, i), status: 'clear', amount: null, created_at: '', updated_at: '' }) as never),
    intentions: [],
  });

describe('reviews Check-in mentions', () => {
  const dec = { year: 2026, month: 12 };
  it('the first week of January: December and the year', () => {
    const d = logged('2026-09-07', 116);
    expect(readyReviews(d, '2027-01-01')).toEqual([dec, { year: 2026, month: null }]);
    expect(readyReviews(d, '2027-01-07')).toHaveLength(2);
    expect(readyReviews(d, '2027-01-08')).toEqual([]);
    expect(readyReviews(d, '2026-12-01')).toEqual([{ year: 2026, month: 11 }]);
  });
  it('only December logged: no separate year review', () => expect(readyReviews(logged('2026-12-05', 20), '2027-01-02')).toEqual([dec]));
  it('nothing logged in December: the year only', () => expect(readyReviews(logged('2026-09-07', 20), '2027-01-02')).toEqual([{ year: 2026, month: null }]));
});

describe('a review counts from the first logged day', () => {
  it('the year tracking began', () => {
    expect(buildReport(logged('2026-09-07', 116), { year: 2026, month: null }, '2027-01-01', null)).toMatchObject({ from: '2026-09-07', daysInPeriod: 116, logged: 116 });
  });
  it('later periods in full, and earlier ones too', () => {
    const d = logged('2026-09-07', 116);
    expect(buildReport(d, { year: 2026, month: 10 }, '2027-01-01', null)).toMatchObject({ from: '2026-10-01', daysInPeriod: 31 });
    expect(buildReport(d, { year: 2026, month: 8 }, '2027-01-01', null)).toMatchObject({ from: '2026-08-01', daysInPeriod: 31, logged: 0 });
  });
});
