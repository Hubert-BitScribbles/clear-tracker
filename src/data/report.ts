// "Month in review" / "Year in review": everything the report shows, for
// one period. Pure: takes the data, today and the savings settings.
//
// Written for the user first; sound enough to share with a therapist or
// health advisor: it says how complete the record is, gives amounts as the
// ranges they are, and never grades.

import { Data } from './compute';
import { addDays, daysBetween, daysInMonth, isoOf, mondayOf, yearOf, type Iso } from './dates';
import type { DrinkAmount } from './db';
import { monthChallenge, type ChallengeSettings } from './challenges';
import { estimate, MIN_LOGGED_MONTH, rate, type DrinksEstimate } from './trend';
import { earnedMilestones } from './timeline';
import { backOnTrackWeeks } from './milestones';
import { monthTitle } from '../lib/challengeText';
import { t } from '../i18n';

export interface Period {
  year: number;
  month: number | null; // null = the whole year
}

type Level = 'clear' | DrinkAmount;
const DRINKS: Record<Level, [number, number | null]> = { clear: [0, 0], 'a-few': [1, 2], moderate: [3, 4], 'a-lot': [5, null] };

export interface Report {
  period: Period;
  start: Iso;
  end: Iso; // the period's last day, or today if the period is still running
  complete: boolean;
  /** The first day counted: the period's start, or the first logged day if tracking began within it. */
  from: Iso;
  daysInPeriod: number; // from `from` to `end`
  logged: number;
  levels: Record<Level, number>;
  // before: completed weeks in the period from before the first intention (not measured)
  /** unclear: neither met nor missed for certain (not enough logged to say). */
  weeks: { counted: number; met: number; exceeded: number; before: number; unclear: number };
  /** Each week with an intention, oldest first, this week (in progress) included. */
  weekList: { from: Iso; target: number; clear: number; state: WeekState }[];
  targets: { target: number; from: Iso }[];
  backOnTrack: number;
  dayOfWeek: { weekday: number; clear: number; aFew: number; more: number; aLot: number }[];
  /** Estimated drinks a week (see trend.ts); null without 7+ logged days. */
  drinksPerWeek: DrinksEstimate | null;
  /** Savings in dollars against the baseline; least is null when open-ended. */
  savings: { most: number; least: number | null } | null;
  previous: { clear: number; logged: number } | null;
  /** Drinks a week against the previous period (one figure per level); null without 7+ logged days in each. */
  drinksChange: { diff: number } | null;
  /** Chosen challenges in the period: earned clear weekends/weeks, and chosen months with how they went. */
  challenges: { title: string; date: Iso | null; note: string }[];
  calendar: Record<Iso, Level>; // month reports
  // year reports; available = days that could have been logged (from the first
  // logged day, up to today), so future months and pre-tracking days aren't "missed"
  months: { month: number; clear: number; logged: number; aFew: number; more: number; aLot: number; available: number }[];
  milestones: { title: string; date: Iso }[];
}

const levelOf = (d: Data, iso: Iso): Level | null => {
  const e = d.byDate.get(iso);
  return !e ? null : e.status === 'clear' ? 'clear' : (e.amount ?? 'a-lot');
};

export function periodBounds(p: Period): { start: Iso; endFull: Iso } {
  return p.month
    ? { start: isoOf(p.year, p.month, 1), endFull: isoOf(p.year, p.month, daysInMonth(p.year, p.month)) }
    : { start: isoOf(p.year, 1, 1), endFull: isoOf(p.year, 12, 31) };
}

export function previousPeriod(p: Period): Period {
  if (!p.month) return { year: p.year - 1, month: null };
  return p.month === 1 ? { year: p.year - 1, month: 12 } : { year: p.year, month: p.month - 1 };
}

/** A week belongs to the period containing its Thursday, as everywhere else. */
const weekIn = (monday: Iso, p: Period) => {
  const th = addDays(monday, 3);
  return yearOf(th) === p.year && (!p.month || Number(th.slice(5, 7)) === p.month);
};

/** beyond/met/missed; unclear: too few logged to say; sofar: this week, not yet met. */
export type WeekState = 'beyond' | 'met' | 'missed' | 'unclear' | 'sofar';

export function buildReport(
  d: Data,
  p: Period,
  today: Iso,
  savings: { baselinePerWeek: number; price: number } | null,
  challenges?: ChallengeSettings,
): Report {
  const { start, endFull } = periodBounds(p);
  const end = endFull < today ? endFull : today;
  // Days before tracking began weren't missed, so they aren't counted (1.12.0).
  const from = d.earliest && d.earliest > start && d.earliest <= end ? d.earliest : start;
  const days: Iso[] = [];
  for (let x = start; x <= end; x = addDays(x, 1)) days.push(x);

  const levels: Record<Level, number> = { clear: 0, 'a-few': 0, moderate: 0, 'a-lot': 0 };
  const calendar: Record<Iso, Level> = {};
  const dow = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, clear: 0, aFew: 0, more: 0, aLot: 0 }));
  let least = 0;
  let most: number | null = 0;
  for (const iso of days) {
    const lv = levelOf(d, iso);
    if (!lv) continue;
    levels[lv]++;
    calendar[iso] = lv;
    const w = dow[new Date(`${iso}T00:00:00Z`).getUTCDay()];
    if (lv === 'clear') w.clear++;
    else if (lv === 'a-few') w.aFew++;
    else {
      w.more++;
      if (lv === 'a-lot') w.aLot++;
    }
    least += DRINKS[lv][0];
    most = most === null || DRINKS[lv][1] === null ? null : most + (DRINKS[lv][1] as number);
  }
  const logged = levels.clear + levels['a-few'] + levels.moderate + levels['a-lot'];

  // Completed weeks belonging to the period.
  const weeks = d.intentionWeeks(today).filter((w) => weekIn(w, p)); // weeks with an intention
  const targets: { target: number; from: Iso }[] = [];
  let met = 0;
  let exceeded = 0;
  let unclear = 0;
  const weekList: Report['weekList'] = [];
  for (const w of weeks) {
    const t = d.scaleTarget(w);
    if (!targets.length || targets[targets.length - 1].target !== t) targets.push({ target: t, from: w });
    const c = d.clearCountBetween(w, addDays(w, 6));
    if (c >= t) met++;
    if (c > t) exceeded++;
    if (c < t && !d.weekMissed(w)) unclear++;
    weekList.push({ from: w, target: t, clear: c, state: c > t ? 'beyond' : c === t ? 'met' : d.weekMissed(w) ? 'missed' : 'unclear' });
  }
  // This week, still in progress: counted once its intention is met (as the
  // streak counts it); until then shown as "so far", never as missed.
  const done = weeks.length;
  const current = mondayOf(today);
  if (weekIn(current, p) && d.intentionWeeksSoFar(today).includes(current)) {
    const t = d.scaleTarget(current);
    const c = d.clearCountBetween(current, addDays(current, 6));
    // A new intention shows from the week it starts, met yet or not.
    if (!targets.length || targets[targets.length - 1].target !== t) targets.push({ target: t, from: current });
    if (c >= t) {
      weeks.push(current);
      met++;
      if (c > t) exceeded++;
    }
    weekList.push({ from: current, target: t, clear: c, state: c > t ? 'beyond' : c === t ? 'met' : 'sofar' });
  }
  const backOnTrack = backOnTrackWeeks(d, today).filter((day) => weekIn(mondayOf(day), p)).length; // dated the day each week was met

  // Estimates need at least a week of logged days to say anything per week.
  const drinksPerWeek = estimate(d, start, end);
  let savingsOut: Report['savings'] = null;
  if (savings && logged > 0) {
    const perDay = savings.baselinePerWeek / 7;
    savingsOut = {
      most: (perDay * logged - least) * savings.price,
      least: most === null ? null : (perDay * logged - most) * savings.price,
    };
  }

  // The previous period, for a gentle comparison.
  const pp = previousPeriod(p);
  const pb = periodBounds(pp);
  let pClear = 0;
  let pLogged = 0;
  for (let x = pb.start; x <= pb.endFull; x = addDays(x, 1)) {
    const lv = levelOf(d, x);
    if (!lv) continue;
    pLogged++;
    if (lv === 'clear') pClear++;
  }

  const months = p.month
    ? []
    : Array.from({ length: 12 }, (_, i) => {
        const ms = isoOf(p.year, i + 1, 1);
        const me = isoOf(p.year, i + 1, daysInMonth(p.year, i + 1));
        const from = d.earliest && d.earliest > ms ? d.earliest : ms;
        const to = me < today ? me : today;
        const available = from > to ? 0 : Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1;
        const m = { month: i + 1, clear: 0, logged: 0, aFew: 0, more: 0, aLot: 0, available };
        const prefix = `${p.year}-${String(i + 1).padStart(2, '0')}-`;
        for (const [iso, lv] of Object.entries(calendar)) {
          if (!iso.startsWith(prefix)) continue;
          m.logged++;
          if (lv === 'clear') m.clear++;
          else if (lv === 'a-few') m.aFew++;
          else {
            m.more++;
            if (lv === 'a-lot') m.aLot++;
          }
        }
        return m;
      });

  return {
    period: p,
    start,
    end,
    complete: endFull < today,
    from,
    daysInPeriod: daysBetween(from, end) + 1,
    logged,
    levels,
    weeks: { counted: weeks.length, met, exceeded, unclear, before: d.completedWeeks(today).filter((w) => weekIn(w, p)).length - done },
    weekList,
    targets,
    backOnTrack,
    dayOfWeek: [1, 2, 3, 4, 5, 6, 0].map((wd) => dow[wd]),
    drinksPerWeek,
    savings: savingsOut,
    // Only compare with a period that was tracked from its start: a year whose
    // tracking began in November isn't a fair comparison for a whole year.
    previous: pLogged > 0 && d.earliest !== null && d.earliest <= pb.start ? { clear: pClear, logged: pLogged } : null,
    calendar: p.month ? calendar : {},
    months,
    milestones: milestonesInPeriod(d, today, start, end, challenges).filter((m) => m.kind !== 'challenge').map(({ title, date }) => ({ title, date })),
    drinksChange: (() => {
      const now = rate(d, start, end);
      const before = rate(d, pb.start, pb.endFull);
      return now.logged >= MIN_LOGGED_MONTH && before.logged >= MIN_LOGGED_MONTH ? { diff: now.perWeek - before.perWeek } : null;
    })(),
    challenges: [
      ...milestonesInPeriod(d, today, start, end, challenges).filter((m) => m.kind === 'challenge').map((m) => ({ title: m.title, date: m.date as Iso | null, note: t('report.note.earned') })),
      ...(challenges?.months ?? [])
        .filter((ym) => ym.startsWith(String(p.year)) && (!p.month || Number(ym.slice(5, 7)) === p.month))
        .map((ym) => ({ ym, s: monthChallenge(d, today, ym) }))
        .filter(({ s }) => s.state === 'under-way' || s.state === 'to-log' || s.state === 'ended')
        .map(({ ym, s }) => ({
          title: monthTitle(ym),
          date: null,
          note: s.state === 'ended' ? t('report.note.notThisTime') : s.state === 'to-log' ? t('report.note.toLog') : t('report.note.underWay'),
        })),
    ],
  };
}

/** Milestones reached within the period, oldest first, titled as on Milestones. */
export function milestonesInPeriod(
  d: Data,
  today: Iso,
  start: Iso,
  end: Iso,
  challenges?: ChallengeSettings,
): { title: string; date: Iso; kind: string }[] {
  return earnedMilestones(d, today, { challenges })
    .filter((m) => m.date >= start && m.date <= end)
    .map(({ title, date, kind }) => ({ title, date, kind }));
}

/** Where "this review has been opened or dismissed" is kept, for Check-in's note. */
export const reviewSeenKey = (p: Period) => `report_seen_${p.year}${p.month ? `-${String(p.month).padStart(2, '0')}` : ''}`;

/**
 * The reviews Check-in can mention: in the first week of a month, last month's;
 * in the first week of January, the past year's too, when it holds more than
 * December.
 */
export function readyReviews(d: Data, today: Iso): Period[] {
  if (Number(today.slice(8, 10)) > 7) return [];
  const last = defaultPeriod(today);
  const { start, endFull } = periodBounds(last);
  const out: Period[] = d.anyEntryBetween(start, endFull) ? [last] : [];
  if (last.month === 12 && d.datesAsc.some((x) => yearOf(x) === last.year && x < start)) out.push({ year: last.year, month: null });
  return out;
}

/** The default report: the last complete month (or this one, if there's no earlier data). */
export function defaultPeriod(today: Iso): Period {
  const y = yearOf(today);
  const m = Number(today.slice(5, 7));
  return m === 1 ? { year: y - 1, month: 12 } : { year: y, month: m - 1 };
}


export interface RangeSummary {
  logged: number;
  levels: Record<'clear' | DrinkAmount, number>;
  drinksPerWeek: DrinksEstimate | null;
}

/** Levels and the drinks-per-week range for any span of days (e.g. All time). */
export function summarizeRange(d: Data, start: Iso, end: Iso): RangeSummary {
  const levels: Record<Level, number> = { clear: 0, 'a-few': 0, moderate: 0, 'a-lot': 0 };
  for (const iso of d.datesAsc) {
    if (iso < start || iso > end) continue;
    levels[levelOf(d, iso)!]++;
  }
  const logged = levels.clear + levels['a-few'] + levels.moderate + levels['a-lot'];
  return { logged, levels, drinksPerWeek: estimate(d, start, end) };
}

/** The same calendar stretch a year earlier: 2026-01-01..2026-09-30 → 2025-01-01..2025-09-30. */
export function sameStretchLastYear(start: Iso, end: Iso): { start: Iso; end: Iso } {
  const back = (iso: Iso) => {
    const y = yearOf(iso) - 1;
    const m = Number(iso.slice(5, 7));
    return isoOf(y, m, Math.min(Number(iso.slice(8, 10)), daysInMonth(y, m))); // 29 Feb → 28 Feb
  };
  return { start: back(start), end: back(end) };
}

/** One weekday within a span: its level counts and drinks on a typical such day. */
export function weekdaySummary(
  d: Data,
  start: Iso,
  end: Iso,
  weekday: number, // 0 = Sunday
): { logged: number; levels: Record<Level, number>; perDay: { least: number; most: number | null } | null } {
  const levels: Record<Level, number> = { clear: 0, 'a-few': 0, moderate: 0, 'a-lot': 0 };
  let least = 0;
  let most: number | null = 0;
  for (const iso of d.datesAsc) {
    if (iso < start || iso > end || new Date(`${iso}T00:00:00Z`).getUTCDay() !== weekday) continue;
    const lv = levelOf(d, iso)!;
    levels[lv]++;
    least += DRINKS[lv][0];
    most = most === null || DRINKS[lv][1] === null ? null : most + (DRINKS[lv][1] as number);
  }
  const logged = levels.clear + levels['a-few'] + levels.moderate + levels['a-lot'];
  return { logged, levels, perDay: logged ? { least: least / logged, most: most === null ? null : most / logged } : null };
}

/** A month's clear days and estimated drinks a week, for a report's month-by-month trends. */
export interface TrendMonth {
  year: number;
  month: number;
  clear: number;
  logged: number;
  perWeek: number | null; // null with fewer than 7 logged days
  soFar: boolean; // the current month, still running
}
/** Two stretches of months side by side: the share of logged days that were clear, and drinks a week. */
export interface TrendWindow {
  clear: { pct: number; before: number } | null;
  drinksDiff: number | null; // drinks a week, recent − before; negative = fewer lately
  challenges: string[]; // chosen challenge months inside the stretches, as "2026-08"
}
export interface ReportTrends {
  months: TrendMonth[];
  three: TrendWindow;
  six: TrendWindow;
}

const monthKey = (y: number, m: number) => y * 12 + (m - 1);
const fromKey = (k: number) => ({ year: Math.floor(k / 12), month: (k % 12) + 1 });
const monthEnd = (k: number) => {
  const { year, month } = fromKey(k);
  return isoOf(year, month, daysInMonth(year, month));
};

/**
 * Month-by-month trends for a report: a year report shows its year's months; a
 * month report the 12 months ending with it. Months before the first logged
 * day and after today are left out. The 3- and 6-month comparisons end with
 * the report's period and set its last months against the same number before,
 * with the minimums the Trends screen uses (30 and 60 logged days in each).
 */
export function reportTrends(d: Data, p: Period, today: Iso, ranges: { start: Iso; end: Iso; ym: string }[] = []): ReportTrends {
  const endKey = monthKey(p.year, p.month ?? 12);
  const todayKey = monthKey(yearOf(today), Number(today.slice(5, 7)));
  const lastKey = Math.min(endKey, todayKey);
  const firstKey = Math.max(
    p.month ? endKey - 11 : monthKey(p.year, 1),
    d.earliest ? monthKey(yearOf(d.earliest), Number(d.earliest.slice(5, 7))) : lastKey + 1,
  );
  const months: TrendMonth[] = [];
  for (let k = firstKey; k <= lastKey; k++) {
    const { year, month } = fromKey(k);
    const start = isoOf(year, month, 1);
    const full = monthEnd(k);
    const end = full < today ? full : today;
    const s = summarizeRange(d, start, end);
    const r = rate(d, start, end);
    months.push({ year, month, clear: s.levels.clear, logged: s.logged, perWeek: r.logged >= MIN_LOGGED_MONTH ? r.perWeek : null, soFar: full >= today });
  }
  const window = (n: number, minLogged: number): TrendWindow => {
    const end = monthEnd(lastKey) < today ? monthEnd(lastKey) : today;
    const start = isoOf(fromKey(lastKey - n + 1).year, fromKey(lastKey - n + 1).month, 1);
    const prevStart = isoOf(fromKey(lastKey - 2 * n + 1).year, fromKey(lastKey - 2 * n + 1).month, 1);
    const prevEnd = monthEnd(lastKey - n);
    const now = summarizeRange(d, start, end);
    const before = summarizeRange(d, prevStart, prevEnd);
    const enough = now.logged >= minLogged && before.logged >= minLogged;
    return {
      clear: enough ? { pct: Math.round((now.levels.clear / now.logged) * 100), before: Math.round((before.levels.clear / before.logged) * 100) } : null,
      drinksDiff: enough ? rate(d, start, end).perWeek - rate(d, prevStart, prevEnd).perWeek : null,
      challenges: enough ? ranges.filter((c) => c.start <= end && c.end >= prevStart).map((c) => c.ym) : [],
    };
  };
  return { months, three: window(3, 30), six: window(6, 60) };
}
