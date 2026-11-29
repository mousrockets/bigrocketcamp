import { expect, test } from 'vitest';
import { carolForDoor, renderCarol } from './carols';

test('gives all 24 doors a distinct arrangement and rejects invalid days', () => {
  const excerpts = Array.from({ length: 24 }, (_, index) => carolForDoor(index + 1));
  expect(excerpts.every(Boolean)).toBe(true);
  expect(new Set(excerpts.map((excerpt) => `${excerpt?.title}/${excerpt?.transpose}`)).size).toBe(24);
  expect(carolForDoor(0)).toBeUndefined();
  expect(carolForDoor(25)).toBeUndefined();
  expect(carolForDoor(1.5)).toBeUndefined();
});

test('synthesizes a short, audible and unclipped excerpt for each door', () => {
  const sampleRate = 8_000;
  let samples = new Float32Array(0);
  const buffer = { getChannelData: () => samples } as unknown as AudioBuffer;
  const context = {
    sampleRate,
    createBuffer: (_channels: number, length: number) => {
      samples = new Float32Array(length);
      return buffer;
    },
  } satisfies Pick<BaseAudioContext, 'sampleRate' | 'createBuffer'>;
  for (let door = 1; door <= 24; door++) {
    expect(renderCarol(door, context)).toBe(buffer);
    expect(samples.length / sampleRate).toBeGreaterThan(2);
    expect(samples.length / sampleRate).toBeLessThan(9);
    expect(samples.some((sample) => Math.abs(sample) > 0.1)).toBe(true);
    expect(samples.every((sample) => Math.abs(sample) < 1)).toBe(true);
  }
});
