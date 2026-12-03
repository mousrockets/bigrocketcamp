import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { renderInApp, testClub } from '../test-utils';
import { AdventCard } from './advent-card';

const storageKey = `rl-advent-2026-${testClub.me.id}`;

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date', 'setInterval'] });
});

afterEach(() => vi.useRealTimers());

test('invites the member to scratch the day’s card, and opens the calendar', async () => {
  vi.setSystemTime(new Date('2026-12-02T08:00:00Z'));
  renderInApp(<AdventCard />);
  const link = await screen.findByRole('link', { name: 'Ta carte du jour' });
  expect(link.getAttribute('href')).toContain('avent=true');
  expect(screen.getByRole('region', { name: 'Calendrier de l’Avent' })).toContainElement(link);
});

test('shows the carol found once the day’s card is scratched', async () => {
  vi.setSystemTime(new Date('2026-12-02T08:00:00Z'));
  localStorage.setItem(storageKey, JSON.stringify([2]));
  renderInApp(<AdventCard />);
  expect(await screen.findByRole('link', { name: 'Jingle Bells (piano rapide)' })).toBeInTheDocument();
  expect(screen.getByText('Carte grattée. Monte le son.')).toBeInTheDocument();
});

test('wishes a merry Christmas on the 25th, with the cards still to scratch', async () => {
  vi.setSystemTime(new Date('2026-12-25T08:00:00Z'));
  localStorage.setItem(storageKey, JSON.stringify([1, 2]));
  renderInApp(<AdventCard />);
  expect(await screen.findByRole('link', { name: 'Joyeux Noël !' })).toBeInTheDocument();
  expect(screen.getByText('Encore 22 cartes à gratter.')).toBeInTheDocument();
});

test('shows nothing outside the season', async () => {
  vi.setSystemTime(new Date('2026-12-26T08:00:00Z'));
  renderInApp(
    <>
      <p>L’équipe</p>
      <AdventCard />
    </>,
  );
  await screen.findByText('L’équipe');
  expect(screen.queryByRole('region', { name: 'Calendrier de l’Avent' })).toBeNull();
});
