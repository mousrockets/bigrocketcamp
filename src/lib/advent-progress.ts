import { asc, eq } from 'drizzle-orm';
import type { AdventProgress } from './contract/advent';
import type { Database } from './db';
import { orm } from './orm';
import { adventProgress } from './schema';

export async function readAdventProgress(db: Database, memberId: string): Promise<AdventProgress> {
  const entries = await orm(db)
    .select({ door: adventProgress.door, opened: adventProgress.opened })
    .from(adventProgress)
    .where(eq(adventProgress.memberId, memberId))
    .orderBy(asc(adventProgress.door));
  return {
    opened: entries.filter((entry) => entry.opened).map((entry) => entry.door),
    dismissed: entries.filter((entry) => !entry.opened).map((entry) => entry.door),
  };
}

export async function saveAdventProgress(db: Database, memberId: string, progress: AdventProgress) {
  const skipped = [...new Set(progress.dismissed)].map((door) => ({ memberId, door, opened: false }));
  const collected = [...new Set(progress.opened)].map((door) => ({ memberId, door, opened: true }));
  const query = orm(db);
  if (skipped.length) await query.insert(adventProgress).values(skipped).onConflictDoNothing();
  if (collected.length)
    await query
      .insert(adventProgress)
      .values(collected)
      .onConflictDoUpdate({
        target: [adventProgress.memberId, adventProgress.door],
        set: { opened: true },
      });
  return readAdventProgress(db, memberId);
}
