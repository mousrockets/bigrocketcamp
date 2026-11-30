import { Snowflake } from 'lucide-react';
import { type CSSProperties, useEffect, useState } from 'react';
import { parisDay } from '../../lib/days';

export function winterDecoration(at: number) {
  const day = parisDay(at);
  if (day >= '2026-12-01' && day <= '2026-12-30') return 'snow';
  if (day >= '2026-12-31' && day <= '2027-01-04') return 'confetti';
  return null;
}

const particles = Array.from(
  { length: 20 },
  (_, i) =>
    ({
      left: `${1 + ((i * 37) % 98)}%`,
      '--size': `${6 + ((i * 7) % 9)}px`,
      '--drift': `${((i * 13) % 57) - 28}px`,
      '--duration': `${12 + (i % 7)}s`,
      '--delay': `-${(i * 3.71) % (12 + (i % 7))}s`,
      '--rest': `${(i * 23) % 97}%`,
    }) satisfies CSSProperties & Record<string, string>,
);

export function WinterDecorations() {
  const [kind, setKind] = useState(() => winterDecoration(Date.now()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function sync() {
      clearTimeout(timer);
      const now = Date.now();
      setKind(winterDecoration(now));
      // All three switches fall in Paris winter time (UTC+1).
      const next = ['2026-12-01', '2026-12-31', '2027-01-05']
        .map((day) => Date.parse(`${day}T00:00:00+01:00`))
        .find((time) => time > now);
      if (next) timer = setTimeout(sync, Math.min(next - now, 2_147_483_647));
    }
    sync();
    window.addEventListener('pageshow', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pageshow', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  if (!kind) return null;
  return (
    <div aria-hidden="true" className="winter-decoration" data-kind={kind}>
      {particles.map((style) => (
        <i key={style.left} style={style}>
          {kind === 'snow' && <Snowflake size="100%" />}
        </i>
      ))}
    </div>
  );
}
