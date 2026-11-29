import { expect, test } from 'vitest';
import { adventSeason, canOpenAdventDoor } from './advent-calendar';

test.each([
  ['2026-11-30T22:59:59Z', false, 0, null, false],
  ['2026-11-30T23:00:00Z', true, 1, 1, false],
  ['2026-12-23T23:00:00Z', true, 24, 24, false],
  ['2026-12-24T23:00:00Z', true, 24, null, false],
  ['2026-12-25T22:59:59Z', true, 24, null, false],
  ['2026-12-25T23:00:00Z', false, 0, null, true],
  ['2027-12-01T08:00:00Z', true, 0, null, true],
])('uses Paris time for the Christmas calendar at %s', (at, visible, availableThrough, dailyDoor, archived) => {
  expect(adventSeason(at)).toEqual({ visible, availableThrough, dailyDoor, archived });
});

test('lets members catch up without opening future or invalid doors', () => {
  const at = '2026-12-12T08:00:00Z';
  expect(canOpenAdventDoor(1, at)).toBe(true);
  expect(canOpenAdventDoor(12, at)).toBe(true);
  expect(canOpenAdventDoor(13, at)).toBe(false);
  expect(canOpenAdventDoor(0, at)).toBe(false);
  expect(canOpenAdventDoor(1.5, at)).toBe(false);
});
