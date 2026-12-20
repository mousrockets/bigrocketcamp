import { expect, test } from 'vitest';
import { databaseBefore, runMigration } from './migration-history';

// Replays migration 0050 on solo accounts a new pseudo had started over: each best comes back from the readings of
// the same account, and an account read only this season, or another account, stays as it is.

const kohebi = 'Epic|kohebi-test|0';

test('a solo account renamed in the game gets back its peak all time and its best before season 25', async () => {
  const db = await databaseBefore('0050_');
  await db.batch([
    db.prepare(
      `INSERT INTO solo_mmr_entries (id, player, player_id, mmr, tier, division, recorded_at) VALUES
        ('alice-old', 'alice', 'Epic|alice-old|0', 1900, 21, 1, '2026-09-01T10:00:00.000Z'),
        ('alice-1', 'alice', '${kohebi}', 1620, 20, 2, '2026-10-02T10:00:00.000Z'),
        ('alice-2', 'alice', '${kohebi}', 1580, 19, 4, '2026-12-10T10:00:00.000Z'),
        ('alice-3', 'alice', '${kohebi}', 1500, 19, 2, '2026-12-19T10:00:00.000Z'),
        ('bob-1', 'bob', 'Epic|bob-test|0', 1100, 16, 3, '2026-12-16T10:00:00.000Z'),
        ('carla-1', 'carla', 'Epic|carla-test|0', 1300, 17, 1, '2026-11-01T10:00:00.000Z')`,
    ),
    db.prepare(
      `INSERT INTO solo_ranks (player, player_id, mmr, tier, division, status, season, peak_mmr, best_mmr, best_tier,
        best_division, season_start_season, season_start_best_mmr) VALUES
        ('alice', '${kohebi}', 1500, 19, 2, 'ready', 25, 1500, 1500, 19, 2, 25, NULL),
        ('bob', 'Epic|bob-test|0', 1100, 16, 3, 'ready', 25, 1100, 1100, 16, 3, 25, NULL),
        ('carla', 'Epic|carla-test|0', 1280, 17, 1, 'ready', 25, 1280, 1450, NULL, NULL, 25, 1450)`,
    ),
    db.prepare("INSERT INTO season_start_bests (player, account, season, mmr) VALUES ('carla', 'solo', 25, 1450)"),
  ]);
  await runMigration(db, '0050_');

  const rows = await db
    .prepare(
      'SELECT player, best_mmr, best_tier, best_division, season_start_best_mmr, season_start_best_tier FROM solo_ranks ORDER BY player',
    )
    .all();
  expect(rows.results).toEqual([
    {
      player: 'alice',
      best_mmr: 1620,
      best_tier: 20,
      best_division: 2,
      season_start_best_mmr: 1620,
      season_start_best_tier: 20,
    },
    {
      player: 'bob',
      best_mmr: 1100,
      best_tier: 16,
      best_division: 3,
      season_start_best_mmr: null,
      season_start_best_tier: null,
    },
    {
      player: 'carla',
      best_mmr: 1450,
      best_tier: null,
      best_division: null,
      season_start_best_mmr: 1450,
      season_start_best_tier: null,
    },
  ]);
  const kept = await db.prepare('SELECT player, mmr, tier FROM season_start_bests ORDER BY player').all();
  expect(kept.results).toEqual([
    { player: 'alice', mmr: 1620, tier: 20 },
    { player: 'carla', mmr: 1450, tier: null },
  ]);
});
