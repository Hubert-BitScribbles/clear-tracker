import { daysBetween, localDateOf, type Iso } from '../data/dates';
import { t } from '../i18n';

// Every two weeks (Hubert, 8 December 2026; 30 days before 1.9.0).
export const NUDGE_AFTER_DAYS = 14;
export const SNOOZE_DAYS = 7;

/** "today", "yesterday", "23 days ago". */
export function daysAgoText(days: number): string {
  return days <= 0 ? t('time.today') : days === 1 ? t('time.yesterday') : t('time.daysAgo', { n: days });
}

/**
 * Whether Check-in should suggest a backup: two weeks after the last one, or,
 * if there's never been one, once there are two weeks of records to lose.
 * "Later" snoozes it for a week.
 */
export function backupNudge(
  today: Iso,
  lastBackupAt: string | null,
  firstEntry: Iso | null,
  snoozeUntil: Iso | null,
): { kind: 'since-backup' | 'never'; days: number } | null {
  if (!firstEntry) return null;
  if (snoozeUntil && today < snoozeUntil) return null;
  if (lastBackupAt) {
    const days = daysBetween(localDateOf(lastBackupAt), today);
    return days >= NUDGE_AFTER_DAYS ? { kind: 'since-backup', days } : null;
  }
  const days = daysBetween(firstEntry, today) + 1;
  return days >= NUDGE_AFTER_DAYS ? { kind: 'never', days } : null;
}
