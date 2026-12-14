export interface SeasonStart {
  number: number;
  start: string;
}

/**
 * When each competitive season began, the oldest first: Psyonix launches them at 9 AM Pacific. Checked on 2026-11-26
 * against the launch announcements (S22: v2.66 patch notes, S23: rocketleague.com news, S24: v2.76 on Steam). S25:
 * Psyonix announced December 14 without an hour (checked on 2026-12-14); 9 AM Pacific as every season before, which
 * is 17:00 UTC in winter. The season under way follows from this list: a new season adds its line as soon as its
 * date is announced, and takes over at that moment.
 */
export const seasonStarts: readonly [SeasonStart, ...SeasonStart[]] = [
  { number: 22, start: '2026-03-11T16:00:00Z' },
  { number: 23, start: '2026-06-10T16:00:00Z' },
  { number: 24, start: '2026-09-23T16:00:00Z' },
  { number: 25, start: '2026-12-14T17:00:00Z' },
];

/** The season a moment belongs to, or null before the first one listed. */
export const seasonAt = (instant: string): number | null =>
  seasonStarts.findLast((season) => Date.parse(season.start) <= Date.parse(instant))?.number ?? null;

/** The season under way: the last one launched. */
export const currentSeason = (now: number = Date.now()): number =>
  seasonAt(new Date(now).toISOString()) ?? seasonStarts[0].number;
