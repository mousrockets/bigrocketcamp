import { cn } from 'cn';
import { useLayoutEffect, useRef, useState } from 'react';
import { formatNumber } from '../../lib/format';
import { Card } from '../components/ui/card';
import { useMediaQuery } from '../hooks/use-media-query';

export function PeakProgressCard({
  account,
  mmr,
  best,
}: {
  account: 'duo' | 'solo';
  mmr: number;
  best: number | null;
}) {
  const gap = best === null ? null : Math.max(0, best - mmr);
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const card = useRef<HTMLDivElement>(null);
  const previous = useRef(gap);
  const displayed = useRef(gap);
  const [count, setCount] = useState(gap);

  useLayoutEffect(() => {
    const before = previous.current;
    const from = displayed.current;
    previous.current = gap;
    if (still || from === null || gap === null || gap === 0 || from === gap) {
      displayed.current = gap;
      setCount(gap);
      if (!still && gap === 0 && before !== null && before > 0) {
        const flash = card.current?.animate?.(
          [
            {
              outline: '2px solid var(--win)',
              outlineOffset: '-2px',
              backgroundColor: 'color-mix(in srgb, var(--win) 16%, transparent)',
            },
            { outline: '2px solid transparent', outlineOffset: '-2px', backgroundColor: 'transparent' },
          ],
          { duration: 720, easing: 'ease-out' },
        );
        return () => flash?.cancel();
      }
      return;
    }

    let frame: number;
    let start: number | undefined;
    const tick = (now: number) => {
      start ??= now;
      const progress = Math.min(1, (now - start) / 420);
      const value = Math.round(from + (gap - from) * (1 - (1 - progress) ** 3));
      displayed.current = value;
      setCount(value);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [gap, still]);

  const status =
    best === null || gap === null
      ? 'Record encore inconnu.'
      : gap === 0
        ? 'Record égalé !'
        : `À ${formatNumber(gap)} MMR de ton record (${formatNumber(best)}).`;
  return (
    <Card ref={card} variant="glass" className="gap-2 p-4">
      <h3 className="label-caps">Compte {account}</h3>
      <p className="m-0">
        <b className="num text-2xl">{formatNumber(mmr)}</b> <span className="text-sm text-t2">MMR</span>
      </p>
      <p className={cn('m-0 text-sm', gap === 0 ? 'text-win' : 'text-t2')}>
        <span className="sr-only" role="status">
          {status}
        </span>
        <span aria-hidden="true">
          {gap !== null && gap > 0 && best !== null
            ? `À ${formatNumber(still ? gap : (count ?? gap))} MMR de ton record (${formatNumber(best)}).`
            : status}
        </span>
      </p>
    </Card>
  );
}
