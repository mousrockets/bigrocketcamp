import { act, render } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { WinterDecorations } from './winter-decorations';

test.each([
  ['2026-11-30', null, 'snow'],
  ['2026-12-30', 'snow', 'confetti'],
  ['2027-01-04', 'confetti', null],
])('updates the decoration without reloading after %s', (day, before, after) => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date(`${day}T23:59:59+01:00`));
    const { container } = render(<WinterDecorations />);
    const kind = () => container.firstElementChild?.getAttribute('data-kind') ?? null;
    expect(kind()).toBe(before);
    act(() => vi.advanceTimersByTime(1000));
    expect(kind()).toBe(after);
  } finally {
    vi.useRealTimers();
  }
});
