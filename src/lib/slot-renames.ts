import { and, eq } from 'drizzle-orm';
import type { Database } from './db';
import { type Orm, orm } from './orm';
import {
  exercises,
  members,
  mmrEntries,
  playerIdentities,
  playerIdentityAliases,
  playerRanks,
  playSessions,
  seasonStartBests,
  slotRenames,
  soloMmrEntries,
  soloRanks,
  zenRank,
} from './schema';

// A member who changes their pseudo in the game takes their history along: the records the club keeps up to date
// move to the new duo pseudo, those that never change keep the old one and are read under the new one.

export interface SlotRename {
  from: string;
  slot: string;
}

export const readSlotRenames = (db: Database): Promise<SlotRename[]> =>
  orm(db).select({ from: slotRenames.from, slot: slotRenames.slot }).from(slotRenames);

/** The current duo pseudo of a name a record kept. */
export function renamer(renames: readonly SlotRename[]): (name: string) => string {
  const current = new Map(renames.map((rename) => [rename.from, rename.slot]));
  return (name) => current.get(name) ?? name;
}

/** Who left this pseudo for another, if anyone: no one else may take it. */
export async function renamedTo(db: Database, pseudo: string): Promise<string | null> {
  const [found] = await orm(db)
    .select({ slot: slotRenames.slot })
    .from(slotRenames)
    .where(eq(slotRenames.from, pseudo));
  return found?.slot ?? null;
}

/** The writes that move a duo pseudo and its living records to another, to run in one batch. */
export function slotRenameWrites(query: Orm, from: string, slot: string) {
  return [
    query.update(members).set({ duoPseudo: slot }).where(eq(members.duoPseudo, from)),
    query.update(playerIdentities).set({ slot }).where(eq(playerIdentities.slot, from)),
    query.update(playerIdentityAliases).set({ slot }).where(eq(playerIdentityAliases.slot, from)),
    query.update(exercises).set({ player: slot }).where(eq(exercises.player, from)),
    query.update(playerRanks).set({ player: slot }).where(eq(playerRanks.player, from)),
    query.update(soloRanks).set({ player: slot }).where(eq(soloRanks.player, from)),
    query.update(zenRank).set({ player: slot }).where(eq(zenRank.player, from)),
    query.update(mmrEntries).set({ player: slot }).where(eq(mmrEntries.player, from)),
    query.update(soloMmrEntries).set({ player: slot }).where(eq(soloMmrEntries.player, from)),
    query.update(seasonStartBests).set({ player: slot }).where(eq(seasonStartBests.player, from)),
    query.update(playSessions).set({ player: slot }).where(eq(playSessions.player, from)),
    // Back to an old pseudo of theirs: its records are theirs again under their own name.
    query.delete(slotRenames).where(and(eq(slotRenames.from, slot), eq(slotRenames.slot, from))),
    query.update(slotRenames).set({ slot }).where(eq(slotRenames.slot, from)),
    query.insert(slotRenames).values({ from, slot }),
  ] as const;
}
