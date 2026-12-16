import { TriangleAlert } from 'lucide-react';
import { formatSince } from '../../lib/format';
import { rankSourceSilentSince } from '../../lib/rank-source';
import { useBoardState } from '../board';
import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert';
import { useNow } from '../hooks/use-now';

/**
 * The ranks stopped moving: the whole club sees it, so that the person who runs the app hears of it within hours.
 * Gone as soon as a reading arrives.
 */
export function RankSourceAlert() {
  const { board } = useBoardState();
  const now = useNow(60_000);
  const since = rankSourceSilentSince(board?.rankSource?.lastReadAt ?? null, now);
  if (since === null) return null;
  return (
    <Alert variant="glass" className="mx-5 mt-6 w-auto animate-rise lg:m-0 lg:max-w-[600px]">
      <TriangleAlert />
      <AlertTitle>Rangs non mis à jour {formatSince(since, now)}</AlertTitle>
      <AlertDescription>Le MMR affiché n’avance plus. Préviens la personne qui gère l’app.</AlertDescription>
    </Alert>
  );
}
