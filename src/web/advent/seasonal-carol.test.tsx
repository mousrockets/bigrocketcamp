import { act, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { SeasonalCarol } from './seasonal-carol';

test('shows the music at the start of the campaign and switches to the next song at Paris midnight', () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date('2026-11-30T22:59:59Z'));
    render(<SeasonalCarol />);
    expect(screen.queryByRole('button', { name: /Écouter/ })).toBeNull();

    act(() => vi.advanceTimersByTime(1_000));
    expect(screen.getByRole('button', { name: 'Écouter · Jingle Bells' })).toBeInTheDocument();

    vi.setSystemTime(new Date('2026-12-01T22:59:59Z'));
    act(() => vi.advanceTimersByTime(1_000));
    expect(screen.getByRole('button', { name: 'Écouter · Douce nuit' })).toBeInTheDocument();

    vi.setSystemTime(new Date('2026-12-25T22:59:59Z'));
    act(() => vi.advanceTimersByTime(1_000));
    expect(screen.queryByRole('button', { name: /Écouter/ })).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});
