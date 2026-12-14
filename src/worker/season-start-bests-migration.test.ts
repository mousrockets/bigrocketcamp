import { expect, test } from 'vitest';
import { databaseBefore, runMigration } from './migration-history';

// Replays migration 0048 on accounts read during season 24, before season 25 overwrites the rank tables: the best each
// one had when season 24 began is kept apart, and an unknown one stays unknown.

test('keeps the best before season 24 of every duo and solo account that has one', async () => {
  const db = await databaseBefore('0048_');
  await db
    .prepare(
      `INSERT INTO player_ranks
      (player, player_id, mmr, tier, division, fetched_at, last_attempt, status, season, peak_mmr, best_mmr,
        season_start_season, season_start_best_mmr, season_start_best_tier, season_start_best_division)
    VALUES
      ('alice', 'Epic|alice-duo|0', 1300, 17, 2, '2026-12-14T10:00:00.000Z', '2026-12-14T10:00:00.000Z', 'ready', 24,
        1330, 1400, 24, 1400, 18, 1),
      ('bob', 'Epic|bob-duo|0', 1350, 18, 1, '2026-12-14T10:00:00.000Z', '2026-12-14T10:00:00.000Z', 'ready', 24,
        1360, 1360, 24, NULL, NULL, NULL)`,
    )
    .run();
  await db
    .prepare(
      `INSERT INTO solo_ranks
      (player, player_id, mmr, tier, division, fetched_at, status, season, peak_mmr, best_mmr,
        season_start_season, season_start_best_mmr, season_start_best_tier, season_start_best_division)
    VALUES
      ('alice', 'Epic|alice-solo|0', 1509, 19, 1, '2026-12-14T10:00:00.000Z', 'ready', 24, 1520, 1650, 24, 1650, NULL, NULL),
      ('dan', NULL, NULL, NULL, NULL, NULL, 'not_found', NULL, NULL, NULL, NULL, NULL, NULL, NULL)`,
    )
    .run();
  await runMigration(db, '0048_');
  const kept = await db
    .prepare('SELECT player, account, season, mmr, tier, division FROM season_start_bests ORDER BY player, account')
    .all();
  expect(kept.results).toEqual([
    { player: 'alice', account: 'duo', season: 24, mmr: 1400, tier: 18, division: 1 },
    // Set by hand: no rank of its own.
    { player: 'alice', account: 'solo', season: 24, mmr: 1650, tier: null, division: null },
  ]);
});
