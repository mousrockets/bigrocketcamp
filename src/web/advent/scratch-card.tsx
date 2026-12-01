import { Gift } from 'lucide-react';
import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { formatNumber } from '../../lib/format';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';

const columns = 16;
const rows = 8;
const cells = Array.from({ length: columns * rows }, (_, index) => index);
const revealThreshold = Math.ceil(cells.length * 0.8);
type Point = { x: number; y: number };

export function ScratchCard({
  door,
  revealed,
  revealing,
  onReveal,
  onStored,
  children,
}: {
  door: number;
  revealed: boolean;
  revealing: boolean;
  onReveal: () => void;
  onStored: () => void;
  children: ReactNode;
}) {
  const [scratched, setScratched] = useState<ReadonlySet<number>>(() => new Set());
  const coverage = useRef(new Set<number>());
  const stroke = useRef<{ pointerId: number; point: Point } | null>(null);
  const store = useRef(onStored);
  store.current = onStored;

  useEffect(() => {
    if (!revealing) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => store.current(), reduced ? 0 : 1_250);
    return () => clearTimeout(timer);
  }, [revealing]);

  function scratch(event: PointerEvent<HTMLDivElement>, start: boolean) {
    if (revealed || (start ? event.button !== 0 || stroke.current : stroke.current?.pointerId !== event.pointerId))
      return;
    if (start) event.currentTarget.setPointerCapture(event.pointerId);

    const bounds = event.currentTarget.getBoundingClientRect();
    const point = {
      x: ((event.clientX - bounds.left) / bounds.width) * columns,
      y: ((event.clientY - bounds.top) / bounds.height) * rows,
    };
    const previous = stroke.current?.point ?? point;
    stroke.current = { pointerId: event.pointerId, point };
    const steps = Math.max(1, Math.ceil(Math.hypot(point.x - previous.x, point.y - previous.y)));
    const before = coverage.current.size;
    for (let step = 0; step <= steps; step++) {
      const x = previous.x + ((point.x - previous.x) * step) / steps;
      const y = previous.y + ((point.y - previous.y) * step) / steps;
      for (const cell of cells) {
        if (Math.hypot((cell % columns) + 0.5 - x, Math.floor(cell / columns) + 0.5 - y) <= 1.65) {
          coverage.current.add(cell);
        }
      }
    }
    if (coverage.current.size >= revealThreshold) {
      onReveal();
    } else if (coverage.current.size !== before) {
      setScratched(new Set(coverage.current));
    }
  }

  return (
    <div>
      <Card
        variant="glass"
        className={`advent-festive relative isolate min-h-40 justify-center overflow-hidden p-4 text-center ${revealing ? 'advent-reveal' : ''}`}
      >
        <p className="label-caps">{formatNumber(door)} décembre</p>
        {revealed ? children : <Gift aria-hidden="true" className="mx-auto size-10 text-win" />}
        {!revealed && (
          <div
            className="advent-scratch absolute inset-0 grid touch-none select-none grid-cols-[repeat(16,minmax(0,1fr))] grid-rows-[repeat(8,minmax(0,1fr))]"
            data-testid="scratch-surface"
            aria-hidden="true"
            onPointerDown={(event) => scratch(event, true)}
            onPointerMove={(event) => scratch(event, false)}
            onLostPointerCapture={() => {
              stroke.current = null;
            }}
          >
            {cells.map((cell) => (
              <span key={cell} data-scratched={scratched.has(cell)} />
            ))}
            {scratched.size === 0 && (
              <span className="pointer-events-none absolute inset-0 grid place-items-center font-semibold">
                Gratte la carte
              </span>
            )}
          </div>
        )}
      </Card>
      {!revealed && (
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-t2">{formatNumber(Math.floor((scratched.size / cells.length) * 100))} % grattés</span>
          <Button variant="ghost" onClick={onReveal}>
            Révéler sans gratter
          </Button>
        </div>
      )}
    </div>
  );
}
