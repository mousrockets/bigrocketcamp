import { act, fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { renderInApp } from '../test-utils';
import { AdventCalendar } from './advent-calendar';

beforeEach(() => {
  localStorage.clear();
  const progress = { opened: [] as number[], dismissed: [] as number[] };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === 'PUT') {
        const sent = JSON.parse(String(init.body)) as typeof progress;
        progress.opened.push(...sent.opened);
        progress.dismissed.push(...sent.dismissed);
      }
      return Response.json(progress);
    }),
  );
  vi.useFakeTimers({ toFake: ['Date', 'setInterval'] });
  vi.setSystemTime(new Date('2026-12-01T08:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('reveals a card at 80% and files it in the calendar, including after reload', async () => {
  const view = renderInApp(<AdventCalendar open onClose={() => {}} />);
  const scratch = await screen.findByTestId('scratch-surface');
  vi.spyOn(scratch, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 160, 200));
  const poster = screen.getByAltText('Affiche Rocket League du 1 décembre');
  expect(poster).toHaveAttribute('src', '/api/advent/posters/1');
  expect(scratch.parentElement).toContainElement(poster);
  expect(screen.getByRole('button', { name: 'Révéler sans gratter' })).toBeDisabled();
  fireEvent.load(poster);
  expect(screen.getByRole('button', { name: /1 décembre · à gratter/ })).toBeEnabled();
  expect(screen.getByRole('button', { name: /^2 décembre · à venir$/ })).toBeDisabled();

  fireEvent.pointerDown(scratch, { pointerId: 1, button: 0, clientX: 5, clientY: 20 });
  fireEvent.pointerMove(scratch, { pointerId: 1, clientX: 155, clientY: 20 });
  fireEvent.pointerMove(scratch, { pointerId: 1, clientX: 155, clientY: 60 });
  fireEvent.pointerMove(scratch, { pointerId: 1, clientX: 5, clientY: 60 });
  expect(scratch.querySelector('[data-scratched="true"]')).toBeInTheDocument();
  expect(scratch.querySelector('[data-scratched="false"]')).toBeInTheDocument();
  expect(screen.queryByRole('img', { name: /Affiche Rocket League/ })).toBeNull();

  fireEvent.pointerMove(scratch, { pointerId: 1, clientX: 5, clientY: 100 });
  fireEvent.pointerMove(scratch, { pointerId: 1, clientX: 155, clientY: 100 });
  fireEvent.pointerMove(scratch, { pointerId: 1, clientX: 155, clientY: 140 });
  fireEvent.pointerMove(scratch, { pointerId: 1, clientX: 5, clientY: 140 });
  fireEvent.pointerMove(scratch, { pointerId: 1, clientX: 5, clientY: 180 });
  fireEvent.pointerMove(scratch, { pointerId: 1, clientX: 155, clientY: 180 });
  fireEvent.pointerUp(scratch, { pointerId: 1, clientX: 155, clientY: 180 });
  expect(screen.getByRole('img', { name: 'Affiche Rocket League du 1 décembre' })).toBe(poster);
  expect(await screen.findByRole('button', { name: /1 décembre · découverte/ })).toBeEnabled();

  view.unmount();
  renderInApp(<AdventCalendar open onClose={() => {}} />);
  fireEvent.click(await screen.findByRole('button', { name: /1 décembre · découverte/ }));
  expect(screen.getByRole('button', { name: /Écouter la musique/ })).toBeInTheDocument();
});

test('lets the member reload an unavailable poster without marking it as discovered', async () => {
  renderInApp(<AdventCalendar open onClose={() => {}} />);
  await screen.findByTestId('scratch-surface');
  const alt = 'Affiche Rocket League du 1 décembre';
  fireEvent.error(screen.getByAltText(alt));
  fireEvent.click(screen.getByRole('button', { name: 'Recharger l’affiche' }));
  fireEvent.load(screen.getByAltText(alt));
  expect(screen.getByRole('button', { name: /1 décembre · à gratter/ })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Révéler sans gratter' }));
  expect(await screen.findByRole('button', { name: /1 décembre · découverte/ })).toBeEnabled();
});

test('keeps the calendar on December 25 and removes it at Paris midnight', async () => {
  vi.setSystemTime(new Date('2026-12-25T22:59:59Z'));
  renderInApp(<AdventCalendar open onClose={() => {}} />);
  expect(await screen.findByRole('button', { name: /24 décembre · à gratter/ })).toBeEnabled();
  expect(screen.queryByTestId('scratch-surface')).toBeNull();

  act(() => vi.advanceTimersByTime(1_000));
  expect(screen.queryByRole('link', { name: 'Calendrier de l’Avent' })).toBeNull();
  expect(screen.queryByText('Archives · Noël 2026')).toBeNull();
});

test('opens the requested day from a direct link and leaves future days locked', async () => {
  vi.setSystemTime(new Date('2026-12-03T08:00:00Z'));
  renderInApp(<AdventCalendar open requestedDoor={2} onClose={() => {}} />);
  expect(await screen.findByRole('button', { name: /2 décembre · à gratter/ })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: /^4 décembre · à venir$/ })).toBeDisabled();
});

test('offers the daily card without blocking the calendar, and remembers “Plus tard” across reloads', async () => {
  const view = renderInApp(<AdventCalendar open={false} onClose={() => {}} />);
  expect(await screen.findByText('Découvre la case n° 1 !')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Découvrir' })).toHaveAttribute('href', '/?avent=true');
  fireEvent.click(screen.getByRole('button', { name: 'Plus tard' }));
  expect(screen.queryByRole('region', { name: 'Case du jour' })).toBeNull();

  view.unmount();
  renderInApp(<AdventCalendar open={false} onClose={() => {}} />);
  expect(screen.queryByRole('region', { name: 'Case du jour' })).toBeNull();
  vi.setSystemTime(new Date('2026-12-02T08:00:00Z'));
  act(() => vi.advanceTimersByTime(1_000));
  expect(await screen.findByText('Découvre la case n° 2 !')).toBeVisible();
});

function CalendarOnSecondDevice() {
  const [open, setOpen] = useState(true);
  return <AdventCalendar open={open} onClose={() => setOpen(false)} />;
}

test('suppresses the invitation for a card opened on another device', async () => {
  const progress = { opened: [1], dismissed: [] };
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(progress)),
  );
  renderInApp(<CalendarOnSecondDevice />);
  expect(await screen.findByRole('button', { name: /^1 décembre · découverte$/ })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByRole('region', { name: 'Case du jour' })).toBeNull();
});
