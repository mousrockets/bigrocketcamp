import { expect, test } from 'vitest';
import { currentSeason, seasonAt, seasonStarts } from './season';

test('a moment belongs to the season launched last before it, at 9 AM Pacific', () => {
  expect(seasonAt('2026-09-23T15:59:59Z')).toBe(23);
  expect(seasonAt('2026-09-23T16:00:00Z')).toBe(24);
  expect(seasonAt('2026-09-23T18:30:00+02:00')).toBe(24);
  expect(seasonAt('2026-03-01T20:00:00Z')).toBe(null);
});

test('the season under way changes at the launch of the next one, in winter time too', () => {
  expect(currentSeason(Date.parse('2026-12-14T16:59:59Z'))).toBe(24);
  expect(currentSeason(Date.parse('2026-12-14T18:00:00+01:00'))).toBe(25);
  expect(currentSeason(Date.parse('2026-03-01T20:00:00Z'))).toBe(22);
});

test('the seasons follow each other, one number after the other, each later than the last', () => {
  for (const [index, season] of seasonStarts.entries()) {
    const previous = seasonStarts[index - 1];
    if (!previous) continue;
    expect(season.number).toBe(previous.number + 1);
    expect(Date.parse(season.start)).toBeGreaterThan(Date.parse(previous.start));
  }
});
