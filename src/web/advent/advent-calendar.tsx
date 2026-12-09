import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Gift, Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { adventCampaignYear, adventPosterPath, adventSeason } from '../../lib/advent-calendar';
import type { AdventProgress } from '../../lib/contract/advent';
import { formatNumber } from '../../lib/format';
import { useClub } from '../club';
import { SheetLink } from '../components/sheet-link';
import { Button, buttonVariants } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../components/ui/dialog';
import { useNow } from '../hooks/use-now';
import { useSounds } from '../hooks/use-sounds';
import { adventProgressQuery } from '../queries';
import { saveAdventProgress } from '../writes';
import { useCarolPlayback } from './carol-player';
import { ScratchCard } from './scratch-card';

const doors = Array.from({ length: 24 }, (_, index) => index + 1);

export function readOpened(key: string) {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(stored) ? doors.filter((door) => stored.includes(door)) : [];
  } catch {
    return [];
  }
}

type CalendarProps = {
  open: boolean;
  requestedDoor?: number | undefined;
  archive?: boolean;
  hideInvite?: boolean;
  onClose: () => void;
};

export function useAdventSeason() {
  const { me } = useClub();
  return { season: adventSeason(useNow(1_000)), storageKey: `rl-advent-${adventCampaignYear}-${me.id}` };
}

export function AdventCalendar(props: CalendarProps) {
  const { me } = useClub();
  const season = adventSeason(useNow(1_000));
  const showArchive = Boolean(props.archive && season.archived);
  if (!season.availableThrough && !showArchive) return null;
  return <MemberCalendar key={me.id} {...props} memberId={me.id} season={{ ...season, archived: showArchive }} />;
}

function recordDoors(key: string, value: number[]) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The state remains available in this tab when browser storage is disabled.
  }
}

function combineDoors(left: number[], right: number[]) {
  return [...new Set([...left, ...right])];
}

function useProgress(memberId: string) {
  const openedKey = `rl-advent-${adventCampaignYear}-${memberId}`;
  const dismissedKey = `${openedKey}-dismissed`;
  const [localOpened, setLocalOpened] = useState(() => readOpened(openedKey));
  const [localDismissed, setLocalDismissed] = useState(() => readOpened(dismissedKey));
  const query = adventProgressQuery(memberId);
  const remote = useQuery(query);
  const client = useQueryClient();
  const { mutate } = useMutation({
    mutationFn: saveAdventProgress,
    onSuccess: (saved) =>
      client.setQueryData<AdventProgress>(query.queryKey, (previous) => ({
        opened: combineDoors(previous?.opened ?? [], saved.opened),
        dismissed: combineDoors(previous?.dismissed ?? [], saved.dismissed),
      })),
  });

  useEffect(() => {
    const data = remote.data;
    if (!data || !remote.dataUpdatedAt) return;
    recordDoors(openedKey, combineDoors(combineDoors(readOpened(openedKey), localOpened), data.opened));
    recordDoors(dismissedKey, combineDoors(combineDoors(readOpened(dismissedKey), localDismissed), data.dismissed));

    const opened = localOpened.filter((door) => !data.opened.includes(door));
    const dismissed = localDismissed.filter((door) => !data.dismissed.includes(door) && !data.opened.includes(door));
    if (opened.length || dismissed.length) mutate({ opened, dismissed });
  }, [remote.data, remote.dataUpdatedAt, localOpened, localDismissed, openedKey, dismissedKey, mutate]);

  function update(key: string, current: number[], door: number, set: (doors: number[]) => void) {
    const next = combineDoors(combineDoors(readOpened(key), current), [door]);
    recordDoors(key, next);
    set(next);
  }

  return {
    opened: combineDoors(localOpened, remote.data?.opened ?? []),
    dismissed: combineDoors(localDismissed, remote.data?.dismissed ?? []),
    ready: remote.isFetched || remote.fetchStatus === 'paused',
    reveal: (door: number) => update(openedKey, localOpened, door, setLocalOpened),
    dismiss: (door: number) => update(dismissedKey, localDismissed, door, setLocalDismissed),
  };
}

function MemberCalendar({
  memberId,
  season,
  open,
  requestedDoor,
  hideInvite,
  onClose,
}: CalendarProps & { memberId: string; season: ReturnType<typeof adventSeason> }) {
  const { opened, dismissed, ready, reveal, dismiss } = useProgress(memberId);
  const day = season.dailyDoor;
  const invite = ready && day !== null && !open && !hideInvite && !opened.includes(day) && !dismissed.includes(day);

  return (
    <>
      {invite && (
        <section
          key={day}
          aria-label="Case du jour"
          className="advent-invite advent-festive fixed inset-x-4 bottom-[max(100px,calc(env(safe-area-inset-bottom)+76px))] z-40 mx-auto flex max-w-sm items-center gap-3 rounded-xl border border-line p-3 shadow-xl lg:right-4 lg:bottom-4 lg:left-auto"
        >
          <Gift aria-hidden="true" className="size-8 shrink-0 text-win" />
          <div>
            <p className="m-0 font-semibold">Découvre la case n° {formatNumber(day)} !</p>
            <div className="mt-1 flex flex-wrap gap-1">
              <SheetLink
                sheet="avent"
                className={buttonVariants({ variant: 'secondary' })}
                onClick={() => dismiss(day)}
              >
                Découvrir
              </SheetLink>
              <Button variant="ghost" onClick={() => dismiss(day)}>
                Plus tard
              </Button>
            </div>
          </div>
        </section>
      )}
      <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
        {open && (
          <CalendarContent
            key={requestedDoor}
            season={season}
            opened={opened}
            requestedDoor={requestedDoor}
            onReveal={reveal}
          />
        )}
      </Dialog>
    </>
  );
}

function CalendarContent({
  season: { dailyDoor, availableThrough, archived },
  opened,
  requestedDoor,
  onReveal,
}: {
  season: ReturnType<typeof adventSeason>;
  opened: number[];
  requestedDoor: number | undefined;
  onReveal: (door: number) => void;
}) {
  const [selected, setSelected] = useState(() =>
    requestedDoor && requestedDoor <= availableThrough
      ? requestedDoor
      : dailyDoor && !opened.includes(dailyDoor)
        ? dailyDoor
        : null,
  );
  const door = selected && (archived ? opened.includes(selected) : selected <= availableThrough) ? selected : null;
  const isOpened = door !== null && opened.includes(door);

  return (
    <DialogContent className="inset-x-0 top-auto bottom-0 max-h-[90dvh] max-w-none translate-x-0 sm:max-w-none translate-y-0 overflow-y-auto rounded-b-none p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:inset-x-auto lg:top-1/2 lg:bottom-auto lg:left-1/2 lg:max-w-md lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-xl">
      <DialogTitle>{archived ? 'Archives · Noël 2026' : 'Calendrier de l’Avent'}</DialogTitle>
      <DialogDescription>
        {archived ? 'Les affiches que tu as découvertes.' : 'Une affiche à gratter par jour, du 1er au 24 décembre.'}
      </DialogDescription>
      {door !== null && <PosterCard key={door} door={door} opened={isOpened} onReveal={() => onReveal(door)} />}
      <section aria-label="Calendrier" className="grid grid-cols-6 gap-2">
        {doors.map((day) => {
          const collected = opened.includes(day);
          const locked = archived ? !collected : day > availableThrough;
          const state = locked ? (archived ? 'non découverte' : 'à venir') : collected ? 'découverte' : 'à gratter';
          return (
            <Button
              key={day}
              variant={collected ? 'secondary' : 'outline'}
              className={collected ? 'text-win' : undefined}
              disabled={locked}
              aria-pressed={day === door}
              aria-label={`${formatNumber(day)} décembre · ${state}`}
              onClick={() => setSelected(day)}
            >
              {formatNumber(day)}
              {locked && <Lock aria-hidden="true" className="size-3!" />}
            </Button>
          );
        })}
      </section>
      <p role="status" className="text-t2">
        {formatNumber(opened.length)} / 24 cartes découvertes
      </p>
    </DialogContent>
  );
}

function PosterCard({ door, opened, onReveal }: { door: number; opened: boolean; onReveal: () => void }) {
  const [imageReady, setImageReady] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const { playing, failed, toggle } = useCarolPlayback(door);
  const [sounds] = useSounds();

  return (
    <Card variant="glass" className="advent-festive p-4 text-center">
      <p className="label-caps">{formatNumber(door)} décembre</p>
      {imageFailed ? (
        <>
          <p role="status">L’affiche est indisponible pour le moment.</p>
          <Button variant="outline" onClick={() => setImageFailed(false)}>
            Recharger l’affiche
          </Button>
        </>
      ) : (
        <ScratchCard
          revealed={opened}
          ready={imageReady}
          onReveal={() => {
            onReveal();
            if (sounds) void toggle();
          }}
        >
          <img
            src={adventPosterPath(door)}
            alt={`Affiche Rocket League du ${formatNumber(door)} décembre`}
            className="advent-poster-image"
            width={1365}
            height={2048}
            aria-hidden={!opened}
            draggable={false}
            onLoad={() => setImageReady(true)}
            onError={() => {
              setImageReady(false);
              setImageFailed(true);
            }}
          />
        </ScratchCard>
      )}
      {opened && (
        <>
          <Button type="button" variant="outline" onClick={() => void toggle()}>
            {playing ? 'Arrêter la musique' : 'Écouter la musique'}
          </Button>
          <p className="text-xs text-t3">
            Musique de Kevin MacLeod ·{' '}
            <a href="https://incompetech.com/" target="_blank" rel="noreferrer">
              Incompetech
            </a>{' '}
            ·{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
              CC BY 4.0
            </a>{' '}
            · extrait adapté
          </p>
          {failed && <p role="status">Le son est indisponible. Réessaie.</p>}
        </>
      )}
    </Card>
  );
}
