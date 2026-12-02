import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { formatNumber, plural } from '../../lib/format';
import { useClub } from '../club';
import { SheetLink } from '../components/sheet-link';
import { Card } from '../components/ui/card';
import { adventProgressQuery } from '../queries';
import { readOpened, useAdventSeason } from './advent-calendar';
import { carolForDoor } from './carols';

const doors = Array.from({ length: 24 }, (_, index) => index + 1);

/**
 * The calendar's place in L'équipe, as a season's event in the home of an Apple app: a card in the feed, never a banner
 * over the title. It keeps the app's dark glass and wears the season in a few lights: fairy lights along its top,
 * Santa's hat on its corner, and the 24 doors of an Advent calendar, today's lit. The whole card opens the calendar,
 * through its link: a link stays one for a screen reader.
 */
export function AdventCard() {
  const { season, storageKey } = useAdventSeason();
  const { me } = useClub();
  const progress = useQuery({ ...adventProgressQuery(me.id), enabled: !!season.availableThrough });
  if (!season.availableThrough) return null;
  const opened = [...new Set([...readOpened(storageKey), ...(progress.data?.opened ?? [])])];
  const today = season.dailyDoor;
  const waiting = today !== null && !opened.includes(today);
  const late = season.availableThrough - opened.length;

  const title = waiting
    ? 'Ta carte du jour'
    : today !== null
      ? (carolForDoor(today)?.title ?? 'Carte grattée')
      : 'Joyeux Noël !';
  const note = waiting
    ? 'Gratte-la pour découvrir ton affiche.'
    : today !== null
      ? 'Carte grattée. Monte le son.'
      : late > 0
        ? `Encore ${formatNumber(late)} ${plural(late, 'carte')} à gratter.`
        : 'Les 24 cartes sont grattées. GG.';

  return (
    <section
      aria-label="Calendrier de l’Avent"
      className="animate-rise px-5 pb-8 [animation-delay:.1s] lg:max-w-[600px] lg:p-0"
    >
      <Card
        variant="glass"
        className="advent-card group/advent relative gap-4 px-4 pt-8 pb-4 transition-transform duration-200 has-[a:active]:scale-[.985]"
      >
        <span aria-hidden="true" className="advent-warmth pointer-events-none absolute inset-0" />
        <Lights />
        <SantaHat />
        <span className="flex flex-col gap-1 pr-20">
          <span className="font-semibold text-[11px] text-t2 uppercase tracking-[.06em]">Calendrier de l’Avent</span>
          <SheetLink
            sheet="avent"
            className="title-display min-h-11 content-center text-[26px] text-t1 [line-height:1.05] after:absolute after:inset-0 after:rounded-[inherit]"
          >
            {title}
          </SheetLink>
          <span className="text-[14px] text-t2">{note}</span>
        </span>
        <span aria-hidden="true" className="grid grid-cols-12 gap-1">
          {doors.map((door) => (
            <i
              key={door}
              className={cn(
                'num grid h-7 place-items-center rounded-[7px] text-[12px] not-italic',
                opened.includes(door)
                  ? 'advent-door-open'
                  : door === today
                    ? 'advent-door-today'
                    : door <= season.availableThrough
                      ? 'advent-door'
                      : 'advent-door advent-door-locked',
              )}
            >
              {opened.includes(door) ? '♪' : formatNumber(door)}
            </i>
          ))}
        </span>
      </Card>
    </section>
  );
}

const bulbs = 18;

/** Fairy lights along the card's top: the wire sags between hooks, a light under each sag. */
function Lights() {
  const sags = Array.from({ length: bulbs }, (_, index) => `Q${index * 10 + 5} 7 ${index * 10 + 10} 1`).join(' ');
  return (
    <span aria-hidden="true" className="advent-lights pointer-events-none absolute inset-x-4 top-2 h-3">
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${bulbs * 10} 10`}
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-0 h-2.5 w-full"
      >
        <path d={`M0 1 ${sags}`} />
      </svg>
      {Array.from({ length: bulbs }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the bulbs are fixed, the index is their identity.
        <i key={index} style={{ left: `${((index + 0.5) / bulbs) * 100}%` }} />
      ))}
    </span>
  );
}

/** Santa's hat, on the card's corner. */
function SantaHat() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      className="advent-hat pointer-events-none absolute top-6 right-3 size-[64px] rotate-[10deg]"
    >
      <path
        className="advent-hat-felt"
        d="M9 47 C10 30 19 15 35 11 C46 8 56 13 59 25 C60 29 59 33 57 35 C55 29 51 26 47 27 C45 33 46 40 48 47 Z"
      />
      <path className="advent-hat-shine" d="M15 44 C16 31 23 20 33 15 C25 22 20 32 20 44 Z" />
      <rect className="advent-hat-fur" x="4" y="43" width="52" height="13" rx="6.5" />
      <circle className="advent-hat-fur" cx="57" cy="37" r="6.5" />
    </svg>
  );
}
