import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { renderInApp } from '../test-utils';
import { AdventCalendar } from './advent-calendar';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date', 'setInterval'] });
  vi.setSystemTime(new Date('2026-12-01T08:00:00Z'));
});

afterEach(() => vi.useRealTimers());

test('reveals a card at 80% and files it in the calendar, including after reload', async () => {
  const view = renderInApp(<AdventCalendar open onClose={() => {}} />);
  const scratch = await screen.findByTestId('scratch-surface');
  vi.spyOn(scratch, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 160, 80));
  expect(screen.getByRole('button', { name: /^2 décembre · à venir$/ })).toBeDisabled();

  fireEvent.pointerDown(scratch, { pointerId: 1, button: 0, clientX: 5, clientY: 15 });
  fireEvent.pointerMove(scratch, { pointerId: 1, clientX: 155, clientY: 15 });
  fireEvent.pointerMove(scratch, { pointerId: 1, clientX: 155, clientY: 45 });
  fireEvent.pointerMove(scratch, { pointerId: 1, clientX: 5, clientY: 45 });
  expect(screen.queryByText('Jingle Bells')).toBeNull();

  fireEvent.pointerMove(scratch, { pointerId: 1, clientX: 5, clientY: 75 });
  fireEvent.pointerMove(scratch, { pointerId: 1, clientX: 155, clientY: 75 });
  expect(screen.getByText('Jingle Bells')).toBeInTheDocument();
  expect(await screen.findByRole('button', { name: /1 décembre · découverte/ }, { timeout: 2_500 })).toBeEnabled();

  view.unmount();
  renderInApp(<AdventCalendar open onClose={() => {}} />);
  fireEvent.click(await screen.findByRole('button', { name: /1 décembre · découverte/ }));
  expect(screen.getByRole('button', { name: /Écouter · Jingle Bells/ })).toBeInTheDocument();
});

test('keeps the calendar on December 25 and removes it at Paris midnight', async () => {
  vi.setSystemTime(new Date('2026-12-25T22:59:59Z'));
  renderInApp(<AdventCalendar open onClose={() => {}} />);
  expect(await screen.findByRole('button', { name: /24 décembre · à gratter/ })).toBeEnabled();
  expect(screen.queryByTestId('scratch-surface')).toBeNull();

  act(() => vi.advanceTimersByTime(1_000));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByText('Calendrier de l’Avent')).toBeNull();
});
