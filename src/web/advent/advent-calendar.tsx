import { Gift, Lock, Snowflake } from 'lucide-react';
import { useState } from 'react';
import { adventCampaignYear, adventSeason } from '../../lib/advent-calendar';
import { formatNumber } from '../../lib/format';
import { useClub } from '../club';
import { SheetLink } from '../components/sheet-link';
import { Button, buttonVariants } from '../components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../components/ui/dialog';
import { useNow } from '../hooks/use-now';
import { CarolPlayer } from './carol-player';
import { carolForDoor } from './carols';
import { ScratchCard } from './scratch-card';

const doors = Array.from({ length: 24 }, (_, index) => index + 1);

function readOpened(key: string) {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(stored) ? doors.filter((door) => stored.includes(door)) : [];
  } catch {
    return [];
  }
}

export function AdventCalendar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { me } = useClub();
  const season = adventSeason(useNow(1_000));
  const storageKey = `rl-advent-${adventCampaignYear}-${me.id}`;
  if (!season.availableThrough) return null;

  return (
    <aside className="flex justify-center px-4 py-3 lg:justify-end">
      <SheetLink
        sheet="avent"
        className={`${buttonVariants({ variant: 'outline' })} advent-festive gap-3 font-semibold`}
      >
        <Gift aria-hidden="true" />
        Calendrier de l’Avent
        <Snowflake aria-hidden="true" />
      </SheetLink>
      <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
        {open && <CalendarContent key={storageKey} season={season} storageKey={storageKey} />}
      </Dialog>
    </aside>
  );
}

function CalendarContent({
  season: { dailyDoor, availableThrough },
  storageKey,
}: {
  season: ReturnType<typeof adventSeason>;
  storageKey: string;
}) {
  const [opened, setOpened] = useState(() => readOpened(storageKey));
  const [selected, setSelected] = useState(() => (dailyDoor && !opened.includes(dailyDoor) ? dailyDoor : null));
  const [revealing, setRevealing] = useState(false);
  const door = selected && selected <= availableThrough ? selected : null;
  const isOpened = door !== null && opened.includes(door);
  const showSong = isOpened || revealing;

  function reveal(door: number) {
    setRevealing(true);
    const next = [...new Set([...readOpened(storageKey), ...opened, door])];
    setOpened(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // The card stays open for this visit when the browser refuses storage.
    }
  }

  return (
    <DialogContent className="inset-x-0 top-auto bottom-0 max-h-[90dvh] max-w-none translate-x-0 sm:max-w-none translate-y-0 overflow-y-auto rounded-b-none p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:inset-x-auto lg:top-1/2 lg:bottom-auto lg:left-1/2 lg:max-w-md lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-xl">
      <DialogTitle>Calendrier de l’Avent</DialogTitle>
      <DialogDescription>Une carte musicale par jour, du 1er au 24 décembre.</DialogDescription>
      {door !== null && (
        <ScratchCard
          key={door}
          door={door}
          revealed={showSong}
          revealing={revealing}
          onReveal={() => reveal(door)}
          onStored={() => {
            setRevealing(false);
            setSelected(null);
          }}
        >
          {revealing && <p className="font-display text-xl">{carolForDoor(door)?.title}</p>}
          {!revealing && <CarolPlayer door={door} />}
        </ScratchCard>
      )}
      <section aria-label="Calendrier" className="grid grid-cols-6 gap-2">
        {doors.map((day) => {
          const locked = day > availableThrough;
          const collected = opened.includes(day) && !(revealing && day === door);
          const state = locked ? 'à venir' : collected ? 'découverte' : 'à gratter';
          return (
            <Button
              key={day}
              variant={collected ? 'secondary' : 'outline'}
              className={collected ? 'text-win' : undefined}
              disabled={locked || revealing}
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
        {formatNumber(opened.length - Number(revealing))} / 24 cartes découvertes
      </p>
    </DialogContent>
  );
}
