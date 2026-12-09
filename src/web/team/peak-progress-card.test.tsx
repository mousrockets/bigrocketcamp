import { act, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { PeakProgressCard } from './peak-progress-card';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('counts down from the previous gap and celebrates only when the record is reached', () => {
  let frame: FrameRequestCallback | undefined;
  const request = vi.fn((callback: FrameRequestCallback) => {
    frame = callback;
    return 1;
  });
  vi.stubGlobal('requestAnimationFrame', request);
  const show = (mmr: number) => <PeakProgressCard account="duo" mmr={mmr} best={1200} />;
  const view = render(show(1182));
  const card = screen.getByRole('heading', { name: 'Compte duo' }).parentElement;
  if (!card) throw new Error('Missing record card');
  const animate = vi.fn();
  Object.assign(card, { animate });
  const visible = card.querySelector('[aria-hidden="true"]');
  expect(visible).toHaveTextContent('À 18 MMR');
  expect(request).not.toHaveBeenCalled();

  view.rerender(show(1191));
  expect(visible).toHaveTextContent('À 18 MMR');
  expect(screen.getByRole('status')).toHaveTextContent('À 9 MMR');
  act(() => frame?.(0));
  act(() => frame?.(420));
  expect(visible).toHaveTextContent('À 9 MMR');
  expect(animate).not.toHaveBeenCalled();

  view.rerender(show(1200));
  expect(visible).toHaveTextContent('Record égalé !');
  expect(animate).toHaveBeenCalledOnce();
  view.rerender(show(1200));
  expect(animate).toHaveBeenCalledOnce();
});

test('updates the gap immediately when the member reduces motion', () => {
  const match = window.matchMedia.bind(window);
  vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
    Object.defineProperty(match(query), 'matches', { value: true }),
  );
  const request = vi.fn();
  vi.stubGlobal('requestAnimationFrame', request);
  const view = render(<PeakProgressCard account="solo" mmr={1182} best={1200} />);
  view.rerender(<PeakProgressCard account="solo" mmr={1191} best={1200} />);
  expect(view.container.querySelector('[aria-hidden="true"]')).toHaveTextContent('À 9 MMR');
  expect(request).not.toHaveBeenCalled();
});
