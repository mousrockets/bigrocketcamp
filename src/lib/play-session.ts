import { and, eq, gte, isNull, lte, max, or } from 'drizzle-orm';
import type { PlaySession } from './contract';
import type { Database } from './db';
import { orm } from './orm';
import { members, mmrEntries, playerRanks, playSessions, soloMmrEntries, soloRanks } from './schema';

// A member's play session (see src/lib/contract/play-session.ts): started by the member, their accounts read every
// two minutes by the rank source while it lasts. Left open, it ends on its own: half an hour after a rating of theirs
// last moved, as a player who stopped playing no longer moves one, and four hours after its start at most.

const minute = 60_000;
/** Without a move of the player's ratings for this long, they stopped playing. */
export const sessionQuiet = 30 * minute;
/** No session lasts longer: the rank source reads less often after it. */
export const sessionLongest = 4 * 60 * minute;
/** A second « match ended » this soon after the last one is a double tap: no match lasts less. */
export const matchEndedBounce = minute;

const later = (a: string, b: string | null | undefined) => (b && b > a ? b : a);

/** When a session ends: when stopped, else half an hour after a rating last moved since it started. */
export function sessionEnd(session: { startedAt: string; stoppedAt: string | null }, lastMove: string | null): string {
  if (session.stoppedAt) return session.stoppedAt;
  const quiet = Date.parse(later(session.startedAt, lastMove)) + sessionQuiet;
  return new Date(Math.min(quiet, Date.parse(session.startedAt) + sessionLongest)).toISOString();
}

/** A session under way, with when its player last said a match of theirs ended: for the rank source only. */
type RunningSession = PlaySession & { matchEndedAt: string | null };

/** The sessions under way, at `now`. */
export async function readPlaySessions(db: Database, now: number = Date.now()): Promise<PlaySession[]> {
  return (await readRunningSessions(db, now)).map(({ matchEndedAt: _matchEndedAt, ...session }) => session);
}

async function readRunningSessions(db: Database, now: number): Promise<RunningSession[]> {
  const query = orm(db);
  const rows = await query.select().from(playSessions);
  // Only an open session needs its ratings' last move: one row per account, through the (player, recorded_at) indexes.
  const open = rows.filter((row) => row.stoppedAt === null);
  const lookups = open.flatMap((row) => [
    query
      .select({ last: max(mmrEntries.recordedAt) })
      .from(mmrEntries)
      .where(and(eq(mmrEntries.player, row.player), gte(mmrEntries.recordedAt, row.startedAt))),
    query
      .select({ last: max(soloMmrEntries.recordedAt) })
      .from(soloMmrEntries)
      .where(and(eq(soloMmrEntries.player, row.player), gte(soloMmrEntries.recordedAt, row.startedAt))),
  ]);
  const [first, ...rest] = lookups;
  const moves = first ? await query.batch([first, ...rest]) : [];
  const lastMoves = new Map(
    open.map((row, index) => {
      const [duo, solo] = [moves[2 * index]?.[0]?.last ?? null, moves[2 * index + 1]?.[0]?.last ?? null];
      return [row.player, solo !== null && (duo === null || solo > duo) ? solo : duo];
    }),
  );
  return rows
    .map(({ player, startedAt, stoppedAt, startDuoMmr, startSoloMmr, matchEndedAt }) => ({
      player,
      startedAt,
      endsAt: sessionEnd({ startedAt, stoppedAt }, lastMoves.get(player) ?? null),
      startDuoMmr,
      startSoloMmr,
      matchEndedAt,
    }))
    .filter((session) => Date.parse(session.endsAt) > now);
}

const latestOf = (times: (string | null)[]) =>
  times
    .filter((time) => time !== null)
    .sort()
    .at(-1) ?? null;

/**
 * What the rank source reads every two minutes: the players in session, all their accounts, until the latest end of
 * their sessions. And at once when one of them says a match of theirs just ended.
 */
export async function readSessionReading(
  db: Database,
  now: number = Date.now(),
): Promise<{ sessionUntil: string | null; sessionPlayers: string[]; sessionMatchAt: string | null }> {
  const sessions = await readRunningSessions(db, now);
  return {
    sessionUntil: latestOf(sessions.map((session) => session.endsAt)),
    sessionPlayers: sessions.map((session) => session.player).sort(),
    sessionMatchAt: latestOf(sessions.map((session) => session.matchEndedAt)),
  };
}

class SessionRefused extends Error {
  status = 409;
}

/** Starts the member's session, or keeps the one under way. */
export async function startPlaySession(db: Database, memberId: string, now: number = Date.now()) {
  const query = orm(db);
  const member = await query.select({ player: members.duoPseudo }).from(members).where(eq(members.id, memberId)).get();
  if (!member?.player) throw new SessionRefused('Choisis d’abord ton pseudo duo dans Réglages.');
  const player = member.player;
  const running = (await readPlaySessions(db, now)).find((session) => session.player === player);
  if (running) return running;
  const [duo, solo] = await query.batch([
    query.select({ mmr: playerRanks.mmr }).from(playerRanks).where(eq(playerRanks.player, player)),
    query.select({ mmr: soloRanks.mmr }).from(soloRanks).where(eq(soloRanks.player, player)),
  ]);
  const started = {
    memberId,
    startedAt: new Date(now).toISOString(),
    stoppedAt: null,
    matchEndedAt: null,
    startDuoMmr: duo[0]?.mmr ?? null,
    startSoloMmr: solo[0]?.mmr ?? null,
  };
  await query
    .insert(playSessions)
    .values({ player, ...started })
    .onConflictDoUpdate({ target: playSessions.player, set: started });
  return (await readPlaySessions(db, now)).find((session) => session.player === player) ?? null;
}

/** Stops the member's session under way, if any. */
export async function stopPlaySession(db: Database, memberId: string, now: number = Date.now()): Promise<void> {
  await orm(db)
    .update(playSessions)
    .set({ stoppedAt: new Date(now).toISOString() })
    .where(and(eq(playSessions.memberId, memberId), isNull(playSessions.stoppedAt)));
}

/**
 * Notes that a match of the member's just ended, for the rank source to read their accounts within seconds. Only
 * during their session; a second tap within a minute changes nothing.
 */
export async function endSessionMatch(db: Database, memberId: string, now: number = Date.now()): Promise<PlaySession> {
  const query = orm(db);
  const member = await query.select({ player: members.duoPseudo }).from(members).where(eq(members.id, memberId)).get();
  const running = (await readPlaySessions(db, now)).find((session) => session.player === member?.player);
  if (!running) throw new SessionRefused('Lance d’abord ta session.');
  const at = new Date(now).toISOString();
  await query
    .update(playSessions)
    .set({ matchEndedAt: at })
    .where(
      and(
        eq(playSessions.memberId, memberId),
        or(
          isNull(playSessions.matchEndedAt),
          lte(playSessions.matchEndedAt, new Date(now - matchEndedBounce).toISOString()),
        ),
      ),
    );
  return running;
}
