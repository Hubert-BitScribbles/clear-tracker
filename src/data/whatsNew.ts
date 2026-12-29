// "New in this update" (1.9.0): what changed, in plain words, for the person
// using the app. Not the CHANGELOG (that's for us): only what they'd notice,
// a line or two each, in every language. A release with nothing worth saying
// (a quiet fix) gets no entry, and then no note appears.
//
// Check-in shows a small note once after an update that has an entry newer
// than the last one seen on this device; the What's new page lists them all.
// A new install starts as having seen everything (Onboarding).

import type { Key } from '../i18n';

export interface Release {
  version: string;
  date: string; // YYYY-MM-DD
  items: Key[];
}

/** Newest first. */
export const RELEASES: Release[] = [
  // 1.12.0's news too, a day apart: Check-in's note leads with that, not with the January question just answered.
  { version: '1.12.1', date: '2026-12-30', items: ['whatsNew.v1_12_0.challenges', 'whatsNew.v1_12_0.month', 'whatsNew.v1_12_0.review', 'whatsNew.v1_12_0.newYear', 'whatsNew.v1_12_1.january'] },
  { version: '1.11.0', date: '2026-12-29', items: ['whatsNew.v1_11_0.share'] },
  { version: '1.10.2', date: '2026-12-29', items: ['whatsNew.v1_10_2.nudgeName'] },
  { version: '1.10.1', date: '2026-12-10', items: ['whatsNew.v1_10_1.thisWeek'] },
  { version: '1.10.0', date: '2026-12-09', items: ['whatsNew.v1_10_0.nudges'] },
  { version: '1.9.0', date: '2026-12-09', items: ['whatsNew.v1_9_0.backup', 'whatsNew.v1_9_0.note'] },
  { version: '1.8.1', date: '2026-12-09', items: ['whatsNew.v1_8_1.record'] },
  { version: '1.8.0', date: '2026-12-09', items: ['whatsNew.v1_8_0.pdf'] },
  { version: '1.7.0', date: '2026-12-08', items: ['whatsNew.v1_7_0.layout', 'whatsNew.v1_7_0.support'] },
];

export const SEEN_KEY = 'whats_new_seen';

/** -1, 0 or 1, comparing "1.10.0" and "1.9.2" as numbers. */
export function compareVersions(a: string, b: string): number {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d) return d < 0 ? -1 : 1;
  }
  return 0;
}

/**
 * The newest release to tell this device about, or null. `seen` is the last
 * version noted here; '' means a device that had the app before 1.9.0 (new
 * installs are marked as having seen everything), which hears about the
 * newest release only. Only releases up to the running version count.
 */
export function unseenRelease(seen: string, running: string, releases = RELEASES): Release | null {
  const shipped = releases.filter((r) => compareVersions(r.version, running) <= 0);
  const newest = shipped[0];
  if (!newest) return null;
  if (!seen) return newest;
  return compareVersions(newest.version, seen) > 0 ? newest : null;
}
