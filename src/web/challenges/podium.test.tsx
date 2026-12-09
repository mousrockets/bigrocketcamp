import { render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { WeeklyPodium } from './podium';

afterEach(() => vi.restoreAllMocks());

const alice = { name: 'alice', me: true, pushups: 10, rank: 2 };
const bob = { name: 'bob', me: false, pushups: 20, rank: 1 };
const before = [bob, alice];
const after = [
  { ...alice, pushups: 21, rank: 1 },
  { ...bob, rank: 2 },
];
const show = (podium = before, week = '2026-12-07') => (
  <WeeklyPodium podium={podium} week={week} period="week" current onPeriodChange={() => {}} picker={null} />
);

function watchRows() {
  return screen
    .getAllByRole('listitem')
    .slice(0, 2)
    .map((row) => {
      const animate = vi.fn();
      Object.assign(row, { animate });
      Object.defineProperties(row, {
        offsetHeight: { get: () => (row.textContent?.includes('Place 1') ? 132 : 96) },
        offsetLeft: { get: () => (row.classList.contains('col-start-2') ? 120 : 0) },
        offsetTop: { get: () => (row.classList.contains('col-start-2') ? 0 : 36) },
      });
      return { row, animate };
    });
}

test('moves both podium blocks when the member overtakes another player', () => {
  const view = render(show());
  const [runnerUp, leader] = watchRows();
  view.rerender(show([...before]));
  view.rerender(show(after));
  expect(screen.getAllByRole('listitem')[0]).toBe(leader?.row);
  expect(leader?.row).toHaveTextContent('Place 1');
  expect(runnerUp?.row).toHaveTextContent('Place 2');
  expect(leader?.animate).toHaveBeenCalledOnce();
  expect(runnerUp?.animate).toHaveBeenCalledOnce();
});

test('updates the order without movement when switching weeks', () => {
  const view = render(show());
  const rows = watchRows();
  view.rerender(show([...before]));
  view.rerender(show(after, '2026-11-30'));
  expect(screen.getAllByRole('listitem')[0]).toBe(rows[1]?.row);
  for (const { animate } of rows) expect(animate).not.toHaveBeenCalled();
});

test('updates the order without movement when the member reduces motion', () => {
  const match = window.matchMedia.bind(window);
  vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
    Object.defineProperty(match(query), 'matches', { value: true }),
  );
  const view = render(show());
  const rows = watchRows();
  view.rerender(show([...before]));
  view.rerender(show(after));
  expect(screen.getAllByRole('listitem')[0]).toBe(rows[1]?.row);
  for (const { animate } of rows) expect(animate).not.toHaveBeenCalled();
});
