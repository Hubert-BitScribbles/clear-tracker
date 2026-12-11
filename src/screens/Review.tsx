import { useEffect, useMemo, useState } from 'react';
import { PageHead } from '../components/PageHead';
import { useDevice } from '../components/DeviceFields';
import { platform } from '../lib/install';
import { HelpLinks } from '../components/HelpLink';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DayCell } from '../components/DayCell';
import { LevelLegend } from '../components/LevelLegend';
import { TrendsNav } from '../components/SegmentNav';
import { Data } from '../data/compute';
import { chosenMonthRanges, getBackupData, getChallenges, getSavingsSettings, getSetting, setSetting } from '../data/database';
import { deviceTimeZone, parseRegion } from '../lib/regions';
import type { PdfBlock, PdfLevel, PdfModel } from '../lib/reportPdf';
import { addDays, daysInMonth, isoOf, todayIso, weekdayOf } from '../data/dates';
import { buildReport, defaultPeriod, periodBounds, previousPeriod, reportTrends, type Period, type Report, type ReportTrends } from '../data/report';
import { TrendChart } from '../components/TrendChart';
import { comparisonText, drinksText, wholeDrinks } from '../lib/reportText';
import { challengeNote, drinksChangeText } from '../lib/trendText';
import { describeSavings } from '../lib/savings';
import './Review.css';
import { t, type Key } from '../i18n';
import { dayMonth, dayMonthYear, monthName, monthYear, weekdayLetter, weekdayName } from '../i18n/format';

// Month in review / Year in review. For the user first, and to hand to
// someone: "Save as PDF" (1.8.0) makes a PDF on the device of exactly what's
// shown (reportPdf.ts) and opens the share sheet (iPhone, iPad, Android) or
// saves it (computers). Sections can be left out before sharing.

const fmt = dayMonth;

/** "Met in 3 of 4 weeks." and back on track, if so. */
function weeksSummary(r: Report): string {
  return t('review.metIn', { met: r.weeks.met, weeks: t('review.weeks', { count: r.weeks.counted }) }) + '.'
    + (r.backOnTrack ? t('review.back', { times: r.backOnTrack === 1 ? t('review.once') : r.backOnTrack === 2 ? t('review.twice') : t('review.times', { n: r.backOnTrack }) }) : '');
}

const STATE_WORD = { beyond: 'exceeded', met: 'met', missed: 'partial', unclear: 'unclear' } as const;

/**
 * A month: one line a week. A year: one line a month ("March: met in 3 of 4
 * weeks, aiming for 5"; "2–6" when the intention changed), so a year of
 * different intentions stays as short as a year of one.
 */
function weekLines(r: Report): string[] {
  if (r.period.month) return r.weekList.map(weekRow);
  const months = new Map<number, Report['weekList']>();
  for (const w of r.weekList) {
    const m = Number(addDays(w.from, 3).slice(5, 7)); // a week belongs to its Thursday's month
    months.set(m, [...(months.get(m) ?? []), w]);
  }
  return [...months].map(([m, ws]) => {
    const targets = ws.map((w) => w.target);
    const lo = Math.min(...targets);
    const hi = Math.max(...targets);
    const aim = lo === hi ? String(lo) : `${lo}–${hi}`;
    const counted = ws.filter((w) => w.state !== 'sofar');
    const met = counted.filter((w) => w.state === 'met' || w.state === 'beyond').length;
    return counted.length
      ? t('review.monthRow', { month: monthName(m), met, weeks: t('review.weeks', { count: counted.length }), aim })
      : t('review.monthRowSoFar', { month: monthName(m), aim });
  });
}

/** One week, as Trends words it: "Week of Nov 16: 3 of 5 clear days, partial". */
function weekRow(w: Report['weekList'][number]): string {
  const alignment = w.state === 'sofar' ? t('review.soFar') : t(`week.alignmentLower.${STATE_WORD[w.state]}` as Key);
  return t('week.label', { date: fmt(w.from), count: w.clear, target: w.target, alignment });
}

// In the order they appear (Hugh, 18 October 2026): the days, by day of week,
// clear days month by month, then drinks.
const SECTIONS = [
  ['days', 'review.sec.days'],
  ['patterns', 'review.sec.patterns'],
  ['clearTrend', 'review.sec.clearTrend'],
  ['drinks', 'review.sec.drinks'],
  ['drinksTrend', 'review.sec.drinksTrend'],
  ['intention', 'review.sec.intention'],
  ['savings', 'review.sec.savings'],
  ['challenges', 'review.sec.challenges'],
  ['milestones', 'review.sec.milestones'],
] as const satisfies readonly (readonly [string, Key])[];
type Section = (typeof SECTIONS)[number][0];
// For you more than for a reader: left out until ticked (rc.7). The longer
// month-by-month trends are an option too, for a fuller picture.
const OFF_BY_DEFAULT: Section[] = ['clearTrend', 'drinksTrend', 'savings', 'milestones', 'challenges'];

export const periodLabel = (p: Period) => (p.month ? monthYear(p.month, p.year) : String(p.year));

export function Review() {
  const P = platform(useDevice());
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const today = todayIso();
  const period: Period = params.get('year')
    ? { year: Number(params.get('year')), month: params.get('month') ? Number(params.get('month')) : null }
    : defaultPeriod(today);
  const [report, setReport] = useState<Report | null>(null);
  const [trends, setTrends] = useState<ReportTrends | null>(null);
  const [hidden, setHidden] = useState<Set<Section>>(new Set());
  const [savingsSet, setSavingsSet] = useState(false);
  const [paper, setPaper] = useState<'letter' | 'a4'>('letter');
  const [pdf, setPdf] = useState<File | null>(null);
  const [pdfFailed, setPdfFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [all, sv, h, ch, region] = await Promise.all([getBackupData(), getSavingsSettings(), getSetting('report_hidden_sections', ''), getChallenges(), getSetting('region', '')]);
      if (cancelled) return;
      // Letter in Canada and the US, A4 everywhere else.
      setPaper(['ca', 'us'].includes(parseRegion(region, deviceTimeZone()).country) ? 'letter' : 'a4');
      const savings = sv.effective;
      setSavingsSet(!!savings);
      // '' = never chosen (use the defaults); 'none' = everything included.
      setHidden(new Set(h === '' ? OFF_BY_DEFAULT : h === 'none' ? [] : (h.split(',') as Section[])));
      const d = new Data({ entries: all.dayEntries, intentions: all.intentions });
      setReport(buildReport(d, period, today, savings, ch));
      setTrends(reportTrends(d, period, today, chosenMonthRanges(ch)));
      // Opening a month's review counts as seeing it (for the Check-in note).
      if (period.month) setSetting(`report_seen_${period.year}-${String(period.month).padStart(2, '0')}`, 'true');
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period.year, period.month, today]);

  const go = (p: Period) => navigate(`/trends/review?year=${p.year}${p.month ? `&month=${p.month}` : ''}`, { replace: true });
  const next: Period = period.month
    ? period.month === 12 ? { year: period.year + 1, month: 1 } : { year: period.year, month: period.month + 1 }
    : { year: period.year + 1, month: null };
  const canNext = periodBounds(next).start <= today;

  const toggle = (s: Section) => {
    const h = new Set(hidden);
    if (h.has(s)) h.delete(s);
    else h.add(s);
    setHidden(h);
    setSetting('report_hidden_sections', h.size ? [...h].join(',') : 'none');
  };
  const show = (s: Section) => !hidden.has(s);

  const cal = useMemo(() => {
    if (!report || !period.month) return [];
    const first = isoOf(period.year, period.month, 1);
    const pad = (weekdayOf(first) + 6) % 7;
    const cells: (string | null)[] = Array(pad).fill(null);
    for (let i = 0; i < daysInMonth(period.year, period.month); i++) cells.push(addDays(first, i));
    return cells;
  }, [report, period.year, period.month]);

  // The PDF is made ahead, whenever what's shown changes, so "Save as PDF"
  // can hand it to the share sheet at once (iPhone needs that within the tap).
  useEffect(() => {
    if (!report) return;
    let cancelled = false;
    setPdf(null);
    const timer = setTimeout(async () => {
      try {
        const { reportPdf, appFonts } = await import('../lib/reportPdf');
        const fonts = await appFonts();
        const bytes = await reportPdf({ ...pdfModel(report, trends, period, today, hidden, savingsSet, paper), fonts });
        if (!cancelled) setPdf(new File([bytes as Uint8Array<ArrayBuffer>], pdfName(period), { type: 'application/pdf' }));
      } catch {
        if (!cancelled) setPdfFailed(true);
      }
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report, trends, hidden, savingsSet, paper]);

  const savePdf = async () => {
    if (!pdf) return window.print(); // if the PDF couldn't be made, the browser's own print
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (P !== 'other' && nav.canShare?.({ files: [pdf] })) {
      try {
        await nav.share({ files: [pdf], title: pdf.name });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return; // closed the share sheet
      }
    }
    const url = URL.createObjectURL(pdf);
    Object.assign(document.createElement('a'), { href: url, download: pdf.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  if (!report) return <main className="review" />;
  const r = report;
  const prev = previousPeriod(period);
  // "August" within the same year, "December 2025" or "2025" across years.
  const prevLabel = prev.month
    ? t('report.vsMonth', { month: prev.year === period.year ? monthName(prev.month) : monthYear(prev.month, prev.year) })
    : t('report.vsYear', { year: prev.year });
  const label = periodLabel(period);
  // "September 2025 – August 2026": the months the trends cover.
  const tm = trends?.months ?? [];
  const trendSpan = tm.length ? `${monthYear(tm[0].month, tm[0].year)} – ${monthYear(tm[tm.length - 1].month, tm[tm.length - 1].year)}` : '';
  const trendPoint = (m: ReportTrends['months'][number]) => ({ label: monthName(m.month, 'short'), year: m.year, month: m.month, full: monthYear(m.month, m.year), soFar: m.soFar });

  return (
    <main className="review">
      <PageHead>
        <h1 className="rv-page-title rv-noprint">{t('review.title')}</h1>
        <TrendsNav active="reports" />
        <div className="rv-header rv-noprint">
          <div className="rv-kind" role="radiogroup" aria-label={t('review.periodLabel')}>
            <button type="button" role="radio" aria-checked={!!period.month} className="rv-kind-pill"
              onClick={() => go(period.month ? period : { year: period.year, month: period.year === Number(today.slice(0, 4)) ? Number(today.slice(5, 7)) : 12 })}>
              {t('review.month')}
            </button>
            <button type="button" role="radio" aria-checked={!period.month} className="rv-kind-pill" onClick={() => go({ year: period.year, month: null })}>
              {t('review.year')}
            </button>
          </div>
        </div>

        <div className="rv-title-row">
          <button type="button" className="rv-arrow rv-noprint" onClick={() => go(previousPeriod(period))} aria-label={t('review.previous')}>‹</button>
          <h2 className="rv-title">{t('review.inReview', { period: label })}</h2>
          <button type="button" className="rv-arrow rv-noprint" onClick={() => go(next)} disabled={!canNext} aria-label={t('review.next')}>›</button>
        </div>
      </PageHead>
      <p className="rv-sub">
        {t('review.range', {
          start: fmt(r.start), end: fmt(r.end),
          year: r.end.slice(0, 4) !== r.start.slice(0, 4) ? '' : t('review.yearSuffix', { year: period.year }),
          soFar: r.complete ? '' : t('chart.soFar'), logged: r.logged, days: t('review.days', { count: r.daysInPeriod }),
        })}
      </p>

      {r.logged === 0 ? (
        <div className="card rv-card"><p className="rv-muted">{t('review.noneLogged', { period: label })}</p></div>
      ) : (
        <>
          <section className="card rv-card">
            <div className="rv-stats">
              <div><p className="rv-stat-value">{r.levels.clear}</p><p className="rv-stat-label">{t('review.clearDays')}</p></div>
              <div><p className="rv-stat-value">{r.logged}<span className="rv-of"> / {r.daysInPeriod}</span></p><p className="rv-stat-label">{t('review.daysLogged')}</p></div>
              {/* Follows the sections chosen: no intention figures if Intention is left out. */}
              {show('intention') && (
                <div><p className="rv-stat-value">{r.weeks.met}<span className="rv-of"> / {r.weeks.counted}</span></p><p className="rv-stat-label">{t('review.weeksMet')}</p></div>
              )}
            </div>
            {r.previous && <p className="rv-muted rv-compare">{comparisonText(r.levels.clear, r.previous.clear, prevLabel)}</p>}
            {/* The period at a glance: clear days and intention first, the level totals once (rc.13: drinks moved to its own closing section). */}
            <div className="rv-glance-levels"><LevelLegend levels={r.levels} /></div>
          </section>

          {show('days') && (
            <section className="rv-section">
              <h2 className="sub-head rv-sec">{t('review.sec.days')}</h2>
              <div className="card rv-card">
                <LevelLegend />
                {period.month ? (
                  <div className="rv-cal" aria-label={t('review.calendarFor', { period: label })}>
                    {[1, 2, 3, 4, 5, 6, 0].map((d) => <span key={d} className="rv-wd" aria-hidden="true">{weekdayLetter(d)}</span>)}
                    {cal.map((iso, i) => iso
                      ? <DayCell key={iso} day={Number(iso.slice(8, 10))} level={r.calendar[iso] ?? null} future={iso > today} />
                      : <div key={`p${i}`} />)}
                  </div>
                ) : (
                  <ul className="rv-months">
                    {r.months.map((m) => (
                      <li key={m.month} aria-label={t('review.levelsLabel', { name: monthName(m.month), clear: m.clear, few: m.aFew, moderate: m.more - m.aLot, lot: m.aLot })}>
                        <span className="rv-m-name" aria-hidden="true">{monthName(m.month, 'short')}</span>
                        <span className="rv-m-bar" aria-hidden="true">
                          {m.clear > 0 && <span className="rv-seg rv-seg-clear" style={{ flex: m.clear }} />}
                          {m.aFew > 0 && <span className="rv-seg rv-seg-few" style={{ flex: m.aFew }} />}
                          {m.more - m.aLot > 0 && <span className="rv-seg rv-seg-more" style={{ flex: m.more - m.aLot }} />}
                          {m.aLot > 0 && <span className="rv-seg rv-seg-lot" style={{ flex: m.aLot }} />}
                          {m.available > m.logged && <span className="rv-seg rv-seg-none" style={{ flex: m.available - m.logged }} />}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}

          {show('patterns') && (
            <section className="rv-section">
              <h2 className="sub-head rv-sec">{t('review.sec.patterns')}</h2>
              <div className="card rv-card">
                <LevelLegend />
                <ul className="rv-dow">
                  {r.dayOfWeek.map((w) => {
                    const n = w.clear + w.aFew + w.more;
                    return (
                      <li key={w.weekday} aria-label={t('review.levelsLabel', { name: weekdayName(w.weekday, 'short'), clear: w.clear, few: w.aFew, moderate: w.more - w.aLot, lot: w.aLot }) + (n ? t('review.pctClear', { pct: Math.round((w.clear / n) * 100) }) : '')}>
                        <span className="rv-m-name" aria-hidden="true">{weekdayName(w.weekday, 'short')}</span>
                        <span className="rv-m-bar" aria-hidden="true">
                          {w.clear > 0 && <span className="rv-seg rv-seg-clear" style={{ flex: w.clear }} />}
                          {w.aFew > 0 && <span className="rv-seg rv-seg-few" style={{ flex: w.aFew }} />}
                          {w.more - w.aLot > 0 && <span className="rv-seg rv-seg-more" style={{ flex: w.more - w.aLot }} />}
                          {w.aLot > 0 && <span className="rv-seg rv-seg-lot" style={{ flex: w.aLot }} />}
                          {n === 0 && <span className="rv-seg rv-seg-none" style={{ flex: 1 }} />}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>
          )}

          {show('clearTrend') && trends && (
            <section className="rv-section">
              <h2 className="sub-head rv-sec">{t('review.sec.clearTrend')}</h2>
              <div className="card rv-card rv-text">
                {trends.months.filter((m) => m.logged > 0).length < 2 ? (
                  <p className="rv-muted">{t('review.trendTooFew')}</p>
                ) : (
                  <>
                    <p className="rv-muted">{trendSpan}</p>
                    <TrendChart
                      kind="bars"
                      name={t('review.clearChartName', { span: trendSpan })}
                      format={(v) => String(v)}
                      points={trends.months.map((m) => ({ ...trendPoint(m), value: m.logged ? m.clear : null, note: t('trends.loggedCount', { count: m.logged }) }))}
                    />
                    {([['three', 3, 'savings.last3'], ['six', 6, 'savings.last6']] as const).map(([w, n, lead]) => {
                      const c = trends[w].clear;
                      return c && <p key={w}>{t('review.clearShare', { lead: t(lead), pct: c.pct, before: c.before, n })}{challengeNote(trends[w].challenges)}</p>;
                    })}
                    <p className="rv-foot">{t('review.clearTrendFoot')}</p>
                  </>
                )}
              </div>
            </section>
          )}

          {show('drinks') && (
            <section className="rv-section">
              <h2 className="sub-head rv-sec">{t('review.sec.drinks')}</h2>
              <div className="card rv-card rv-text">
                <p className="rv-big">{r.drinksPerWeek ? drinksText(r.drinksPerWeek) : t('review.notEnough')}</p>
                {r.drinksChange && <p className="rv-muted">{drinksChangeText(null, r.drinksChange.diff, prevLabel)}</p>}
                <p className="rv-foot">{t('review.drinksFoot')}</p>
              </div>
            </section>
          )}

          {show('drinksTrend') && trends && (
            <section className="rv-section">
              <h2 className="sub-head rv-sec">{t('review.sec.drinksTrend')}</h2>
              <div className="card rv-card rv-text">
                {trends.months.filter((m) => m.perWeek !== null).length < 2 ? (
                  <p className="rv-muted">{t('review.trendTooFew')}</p>
                ) : (
                  <>
                    <p className="rv-muted">{trendSpan}</p>
                    <TrendChart
                      kind="line"
                      name={t('review.drinksChartName', { span: trendSpan })}
                      format={(v) => String(wholeDrinks(v))}
                      points={trends.months.map((m) => ({ ...trendPoint(m), value: m.perWeek, note: t('trends.loggedCount', { count: m.logged }) }))}
                    />
                    {([['three', 'savings.last3', 'savings.the3Before'], ['six', 'savings.last6', 'savings.the6Before']] as const).map(([w, lead, vs]) => {
                      const diff = trends[w].drinksDiff;
                      return diff !== null && <p key={w}>{drinksChangeText(t(lead), diff, t(vs))}{challengeNote(trends[w].challenges)}</p>;
                    })}
                    <p className="rv-foot">{t('review.drinksTrendFoot')}</p>
                  </>
                )}
              </div>
            </section>
          )}

          {show('intention') && (
            <section className="rv-section">
              <h2 className="sub-head rv-sec">{t('review.sec.intention')}</h2>
              <div className="card rv-card rv-text">
                {r.weekList.length === 0 ? (
                  <p>{r.weeks.before > 0 ? t('review.weeksBefore') : t('review.weeksNone')}.</p>
                ) : (
                  <>
                    {r.weeks.counted > 0 && <p>{weeksSummary(r)}</p>}
                    <ul className="rv-weeks">
                      {weekLines(r).map((line) => <li key={line}>{line}</li>)}
                    </ul>
                    {r.weeks.before > 0 && <p className="rv-muted">{t('review.beforeNotCounted').trim()}</p>}
                  </>
                )}
              </div>
            </section>
          )}

          {show('savings') && savingsSet && r.savings && (
            <section className="rv-section">
              <h2 className="sub-head rv-sec">{t('review.sec.savings')}</h2>
              <div className="card rv-card rv-text">
                <p className="rv-big">{describeSavings(r.savings.most, r.savings.least)}</p>
                <p className="rv-foot">{t('review.savingsFoot')}</p>
              </div>
            </section>
          )}

          {show('challenges') && r.challenges.length > 0 && (
            <section className="rv-section">
              <h2 className="sub-head rv-sec">{t('review.sec.challenges')}</h2>
              <div className="card rv-card">
                <ul className="rv-ms">
                  {r.challenges.map((c) => (
                    <li key={c.title + (c.date ?? '')}><span>{c.title}</span><span className="rv-muted">{c.date ? fmt(c.date) : c.note}</span></li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {show('milestones') && (
            <section className="rv-section">
              <h2 className="sub-head rv-sec">{t('review.sec.milestones')}</h2>
              <div className="card rv-card">
                {r.milestones.length === 0 ? (
                  <p className="rv-muted">{t('review.noMilestones', { period: label })}</p>
                ) : (
                  <ul className="rv-ms">
                    {r.milestones.map((m) => <li key={m.title + m.date}><span>{m.title}</span><span className="rv-muted">{fmt(m.date)}</span></li>)}
                  </ul>
                )}
              </div>
            </section>
          )}
        </>
      )}

      <p className="rv-generated">
        {t('review.generated', { date: dayMonthYear(today) })}
      </p>

      <div className="rv-noprint rv-share">
        <button type="button" className="btn btn-primary rv-share-btn" onClick={savePdf} disabled={!pdf && !pdfFailed} aria-busy={!pdf && !pdfFailed}>
          {t('review.savePdf')}
        </button>
        <p className="rv-foot">{t(P === 'other' ? 'review.savePdfComputer' : 'review.savePdfPhone')}</p>
        <details className="rv-include">
          <summary>{t('review.include')}</summary>
          <div className="rv-checks">
            {SECTIONS.filter(([k]) => (k !== 'savings' || savingsSet) && (k !== 'challenges' || !!report?.challenges.length)).map(([k, l]) => (
              <label key={k}><input type="checkbox" checked={show(k)} onChange={() => toggle(k)} /> {t(l)}</label>
            ))}
          </div>
        </details>
        <HelpLinks topic="trends">{t('review.about')}</HelpLinks>
      </div>
    </main>
  );
}

/** A discreet file name: the period only (review-2026-11.pdf, review-2026.pdf). */
export const pdfName = (p: Period) => `review-${p.year}${p.month ? `-${String(p.month).padStart(2, '0')}` : ''}.pdf`;

const LEVELS: [PdfLevel, Key][] = [['clear', 'level.clear'], ['a-few', 'level.aFew'], ['moderate', 'level.moderate'], ['a-lot', 'level.aLot']];

/** What the screen shows, as plain blocks for the PDF: the same wording, the same sections. */
export function pdfModel(r: Report, trends: ReportTrends | null, period: Period, today: string, hidden: Set<string>, savingsSet: boolean, paper: 'letter' | 'a4'): PdfModel {
  const show = (s: Section) => !hidden.has(s);
  const label = periodLabel(period);
  const prev = previousPeriod(period);
  const prevLabel = prev.month
    ? t('report.vsMonth', { month: prev.year === period.year ? monthName(prev.month) : monthYear(prev.month, prev.year) })
    : t('report.vsYear', { year: prev.year });
  const sub = t('review.range', {
    start: fmt(r.start), end: fmt(r.end),
    year: r.end.slice(0, 4) !== r.start.slice(0, 4) ? '' : t('review.yearSuffix', { year: period.year }),
    soFar: r.complete ? '' : t('chart.soFar'), logged: r.logged, days: t('review.days', { count: r.daysInPeriod }),
  });
  const legend = (counts?: Report['levels']) => ({ kind: 'legend' as const, items: LEVELS.map(([l, k]) => ({ level: l, label: counts ? `${t(k)} ${counts[l]}` : t(k) })) });
  const segs = (x: { clear: number; aFew: number; more: number; aLot: number }, none: number) => [
    { level: 'clear' as const, n: x.clear }, { level: 'a-few' as const, n: x.aFew }, { level: 'moderate' as const, n: x.more - x.aLot },
    { level: 'a-lot' as const, n: x.aLot }, { level: 'none' as const, n: none },
  ];
  const sections: PdfModel['sections'] = [];
  if (r.logged === 0) {
    sections.push({ blocks: [{ kind: 'text', text: t('review.noneLogged', { period: label }), style: 'muted' }] });
  } else {
    const stats = [
      { value: String(r.levels.clear), label: t('review.clearDays') },
      { value: String(r.logged), of: `/ ${r.daysInPeriod}`, label: t('review.daysLogged') },
      ...(show('intention') ? [{ value: String(r.weeks.met), of: `/ ${r.weeks.counted}`, label: t('review.weeksMet') }] : []),
    ];
    sections.push({ blocks: [{ kind: 'stats', items: stats }, ...(r.previous ? [{ kind: 'text' as const, text: comparisonText(r.levels.clear, r.previous.clear, prevLabel), style: 'muted' as const }] : []), legend(r.levels)] });
    if (show('days')) {
      if (period.month) {
        const first = isoOf(period.year, period.month, 1);
        const cells: ({ day: number; level: PdfLevel | null; future: boolean } | null)[] = Array((weekdayOf(first) + 6) % 7).fill(null);
        for (let i = 0; i < daysInMonth(period.year, period.month); i++) {
          const iso = addDays(first, i);
          cells.push({ day: i + 1, level: (r.calendar[iso] as PdfLevel) ?? null, future: iso > today });
        }
        sections.push({ heading: t('review.sec.days'), blocks: [{ kind: 'calendar', weekdays: [1, 2, 3, 4, 5, 6, 0].map((d) => weekdayLetter(d)), cells }] });
      } else {
        sections.push({ heading: t('review.sec.days'), blocks: [{ kind: 'bars', rows: r.months.map((m) => ({ label: monthName(m.month, 'short'), segs: segs(m, m.available - m.logged) })) }] });
      }
    }
    if (show('patterns')) {
      sections.push({ heading: t('review.sec.patterns'), blocks: [{ kind: 'bars', rows: r.dayOfWeek.map((w) => ({ label: weekdayName(w.weekday, 'short'), segs: segs(w, w.clear + w.aFew + w.more ? 0 : 1) })) }] });
    }
    const tm = trends?.months ?? [];
    const span = tm.length ? `${monthYear(tm[0].month, tm[0].year)} – ${monthYear(tm[tm.length - 1].month, tm[tm.length - 1].year)}` : '';
    if (show('clearTrend') && trends) {
      const blocks: PdfBlock[] = trends.months.filter((m) => m.logged > 0).length < 2
        ? [{ kind: 'text', text: t('review.trendTooFew'), style: 'muted' }]
        : [
            { kind: 'text', text: span, style: 'muted' },
            { kind: 'chart', type: 'bars', points: trends.months.map((m) => ({ label: monthName(m.month, 'short'), value: m.logged ? m.clear : null })) },
            ...([['three', 3, 'savings.last3'], ['six', 6, 'savings.last6']] as const).flatMap(([w, n, lead]) => {
              const c = trends[w].clear;
              return c ? [{ kind: 'text' as const, text: t('review.clearShare', { lead: t(lead), pct: c.pct, before: c.before, n }) + challengeNote(trends[w].challenges) }] : [];
            }),
            { kind: 'text', text: t('review.clearTrendFoot'), style: 'foot' },
          ];
      sections.push({ heading: t('review.sec.clearTrend'), blocks });
    }
    if (show('drinks')) {
      sections.push({ heading: t('review.sec.drinks'), blocks: [
        { kind: 'text', text: r.drinksPerWeek ? drinksText(r.drinksPerWeek) : t('review.notEnough'), style: 'big' },
        ...(r.drinksChange ? [{ kind: 'text' as const, text: drinksChangeText(null, r.drinksChange.diff, prevLabel), style: 'muted' as const }] : []),
        { kind: 'text', text: t('review.drinksFoot'), style: 'foot' },
      ] });
    }
    if (show('drinksTrend') && trends) {
      const blocks: PdfBlock[] = trends.months.filter((m) => m.perWeek !== null).length < 2
        ? [{ kind: 'text', text: t('review.trendTooFew'), style: 'muted' }]
        : [
            { kind: 'text', text: span, style: 'muted' },
            { kind: 'chart', type: 'line', points: trends.months.map((m) => ({ label: monthName(m.month, 'short'), value: m.perWeek === null ? null : wholeDrinks(m.perWeek) })) },
            ...([['three', 'savings.last3', 'savings.the3Before'], ['six', 'savings.last6', 'savings.the6Before']] as const).flatMap(([w, lead, vs]) => {
              const diff = trends[w].drinksDiff;
              return diff !== null ? [{ kind: 'text' as const, text: drinksChangeText(t(lead), diff, t(vs)) + challengeNote(trends[w].challenges) }] : [];
            }),
            { kind: 'text', text: t('review.drinksTrendFoot'), style: 'foot' },
          ];
      sections.push({ heading: t('review.sec.drinksTrend'), blocks });
    }
    if (show('intention')) {
      const blocks: PdfBlock[] = r.weekList.length === 0
        ? [{ kind: 'text', text: (r.weeks.before > 0 ? t('review.weeksBefore') : t('review.weeksNone')) + '.' }]
        : [
            ...(r.weeks.counted > 0 ? [{ kind: 'text' as const, text: weeksSummary(r) }] : []),
            ...weekLines(r).map((text) => ({ kind: 'text' as const, text })),
            ...(r.weeks.before > 0 ? [{ kind: 'text' as const, text: t('review.beforeNotCounted').trim(), style: 'muted' as const }] : []),
          ];
      sections.push({ heading: t('review.sec.intention'), blocks });
    }
    if (show('savings') && savingsSet && r.savings) {
      sections.push({ heading: t('review.sec.savings'), blocks: [{ kind: 'text', text: describeSavings(r.savings.most, r.savings.least), style: 'big' }, { kind: 'text', text: t('review.savingsFoot'), style: 'foot' }] });
    }
    if (show('challenges') && r.challenges.length > 0) {
      sections.push({ heading: t('review.sec.challenges'), blocks: [{ kind: 'list', rows: r.challenges.map((c) => [c.title, c.date ? fmt(c.date) : c.note]) }] });
    }
    if (show('milestones')) {
      sections.push({ heading: t('review.sec.milestones'), blocks: r.milestones.length === 0
        ? [{ kind: 'text', text: t('review.noMilestones', { period: label }), style: 'muted' }]
        : [{ kind: 'list', rows: r.milestones.map((m) => [m.title, fmt(m.date)]) }] });
    }
  }
  return { app: 'Clear Tracker', title: t('review.inReview', { period: label }), sub, sections, generated: t('review.generated', { date: dayMonthYear(today) }), paper };
}
