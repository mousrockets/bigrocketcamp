import { expect, test } from 'vitest';
import { carolForDoor } from './carols';

test('gives each door a different recording and rejects invalid days', () => {
  const recordings = Array.from({ length: 24 }, (_, index) => carolForDoor(index + 1));
  expect(recordings.map((recording) => recording?.src)).toEqual(
    Array.from({ length: 24 }, (_, index) => `/advent-carols/noel-${index + 1}.mp3`),
  );
  expect(new Set(recordings.map((recording) => recording?.title)).size).toBe(24);
  expect(carolForDoor(0)).toBeUndefined();
  expect(carolForDoor(25)).toBeUndefined();
  expect(carolForDoor(1.5)).toBeUndefined();
});
