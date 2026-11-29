import { adventSeason } from '../../lib/advent-calendar';
import { useNow } from '../hooks/use-now';
import { CarolPlayer } from './carol-player';

export function SeasonalCarol() {
  const now = useNow(1_000);
  const { availableThrough } = adventSeason(now);
  if (!availableThrough) return null;

  return (
    <aside aria-label="Musique de Noël" className="flex flex-wrap items-center gap-2 border-line border-b px-5 py-2">
      <span className="label-caps">Musique de Noël</span>
      <CarolPlayer door={availableThrough} />
    </aside>
  );
}
