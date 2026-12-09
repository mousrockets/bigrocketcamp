import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { cn } from 'cn';
import { parisDay, parisMonth, shiftDay, weekStart } from '../../lib/days';
import { formatLongDay, formatWeek } from '../../lib/format';
import { seasonAt } from '../../lib/season';
import { useBoardState } from '../board';
import { useClub } from '../club';
import { BoardPending, TitleSkeleton } from '../components/board-pending';
import { NowDot, PeriodPicker, periodLabelClass } from '../components/period-picker';
import { SheetLink } from '../components/sheet-link';
import { TabPage } from '../components/tab-page';
import { buttonVariants } from '../components/ui/button';
import { cardVariants } from '../components/ui/card';
import { Skeleton } from '../components/ui/skeleton';
import { useNow } from '../hooks/use-now';
import { WhistleIcon } from '../shell/icons';
import { weeklyJournal, weeklyTotals } from './journal';
import { ExerciseJournal } from './journal-section';
import { MonthlyChallenge } from './monthly-challenge';
import { type PodiumPeriod, WeeklyPodium } from './podium';
import { recapMonths } from './recap';
import { RecapList } from './recap-list';
import { SeasonChallenge } from './season-challenge';
import { allTimePodium, firstWeek, weeklyPodium } from './standings';

// On a phone, the two challenges follow each other on the page; on a computer, each sits in its card, side by side.
const challenge = cn(
  cardVariants({ variant: 'glass' }),
  'max-lg:animate-rise max-lg:rounded-none max-lg:bg-none max-lg:px-5 max-lg:shadow-none lg:flex-[1_1_420px] lg:p-7',
);

export function ChallengesPage() {
  const club = useClub();
  const { board, error } = useBoardState();
  const { semaine, mois, podium: period = 'week' } = useSearch({ strict: false });
  const navigate = useNavigate();
  const now = useNow(30_000);
  const me = club.me.duoPseudo;
  const today = parisDay(now);
  const thisWeek = weekStart(today);
  const week = semaine && semaine < thisWeek ? weekStart(semaine) : thisWeek;
  const podium = !board
    ? []
    : period === 'all-time'
      ? allTimePodium(board.exercises, club.roster, me)
      : weeklyPodium(board.exercises, club.roster, me, week);
  // The podium since the first exercise leaves the week chosen: the journal goes back to this one.
  const showPeriod = (next: PodiumPeriod) =>
    void navigate({
      to: '.',
      search: (previous: Record<string, unknown>) => ({
        ...previous,
        podium: next === 'all-time' ? next : undefined,
        semaine: undefined,
      }),
      resetScroll: false,
    });
  // A week nobody sweated shows only the podium, which already says so.
  const totals = board ? weeklyTotals(board.exercises, club.roster, me, week) : [];
  const recaps = board ? recapMonths(board, club.roster, parisMonth(now)) : [];
  const season = seasonAt(new Date(now).toISOString());

  return (
    <TabPage
      kicker={formatLongDay(now)}
      title="Défis"
      aside={
        <SheetLink sheet="regles" className={buttonVariants({ variant: 'bubble', size: 'hint' })}>
          <WhistleIcon />
          Les règles
        </SheetLink>
      }
    >
      {!board && (
        <BoardPending error={error} className="flex flex-col lg:flex-row lg:flex-wrap lg:items-start lg:gap-6">
          {['podium', 'month'].map((block) => (
            <div key={block} className="flex flex-col gap-[18px] px-5 pt-8 lg:flex-[1_1_420px] lg:p-0">
              <TitleSkeleton />
              <Skeleton className="h-[260px] rounded-[22px]" />
            </div>
          ))}
        </BoardPending>
      )}
      {board && (
        <div className="flex flex-col lg:animate-rise lg:flex-row lg:flex-wrap lg:items-start lg:gap-6 lg:[animation-delay:.06s]">
          {/* The season's challenge leads: the club's most important, the width of the page on a computer. */}
          {season !== null && (
            <section
              aria-label="Défi de la saison"
              className={cn(challenge, 'max-lg:pt-8 max-lg:[animation-delay:.03s] lg:basis-full')}
            >
              <SeasonChallenge board={board} current={season} />
            </section>
          )}
          <section
            aria-label="Podium de la semaine"
            className={cn(challenge, 'max-lg:pt-12 max-lg:[animation-delay:.06s]')}
          >
            <WeeklyPodium
              podium={podium}
              period={period}
              onPeriodChange={showPeriod}
              current={week === thisWeek}
              week={week}
              picker={<WeekPicker week={week} thisWeek={thisWeek} first={firstWeek(board.exercises) ?? thisWeek} />}
            />
          </section>
          {board.monthly && (
            <section aria-label="Défi du mois" className={cn(challenge, 'max-lg:pt-12 max-lg:[animation-delay:.12s]')}>
              <MonthlyChallenge monthly={board.monthly} me={me} now={now} month={mois} />
            </section>
          )}
          {recaps.length > 0 && (
            <section aria-label="Récap du mois" className={cn(challenge, 'max-lg:pt-12 max-lg:[animation-delay:.15s]')}>
              <RecapList months={recaps} />
            </section>
          )}
          {totals.length > 0 && (
            <section
              aria-label="Journal des exercices"
              className="px-5 pt-12 max-lg:animate-rise max-lg:[animation-delay:.18s] lg:basis-full lg:px-0 lg:pt-6"
            >
              <ExerciseJournal
                totals={totals}
                days={weeklyJournal(board.exercises, club.roster, me, week, today)}
                week={week}
                current={week === thisWeek}
              />
            </section>
          )}
        </div>
      )}
    </TabPage>
  );
}

/** « Cette semaine », or the days of an earlier one, back to the week of the first exercise. */
function WeekPicker({ week, thisWeek, first }: { week: string; thisWeek: string; first: string }) {
  const after = shiftDay(week, 7);
  return (
    <PeriodPicker
      label="Semaine affichée"
      previous={week > first ? { search: { semaine: shiftDay(week, -7) }, label: 'Semaine précédente' } : null}
      next={
        week < thisWeek
          ? { search: { semaine: after === thisWeek ? undefined : after }, label: 'Semaine suivante' }
          : null
      }
    >
      {week === thisWeek ? (
        <span className={periodLabelClass}>
          <NowDot />
          Cette semaine
        </span>
      ) : (
        <Link
          to="."
          search={(search: Record<string, unknown>) => ({ ...search, semaine: undefined })}
          resetScroll={false}
          aria-label={`${formatWeek(week)}, revenir à cette semaine`}
          className={periodLabelClass}
        >
          {formatWeek(week)}
        </Link>
      )}
    </PeriodPicker>
  );
}
