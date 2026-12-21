import { expect, test } from 'vitest';
import { joinTestClub, roster } from '../lib/club-fixture';
import { buildMatches } from '../lib/match-builds';
import { observationWrites } from '../lib/reconcile';
import { databaseBefore, runMigration } from './migration-history';

// Replays migration 0051 on a match as collector 0.8.4 sent it: its own goals go from the board, the stored payloads
// and the scoreboard, every other value stays, the board moves to a new version, and a rebuild brings nothing back.

const version = async (db: D1Database) =>
  (await db.prepare('SELECT version FROM sync_state WHERE id = 1').first<{ version: number }>())?.version ?? 0;

const counted = { statfeed: { Goal: 2, Shot: 3 }, kickoffTouches: 1, fastestGoal: 87.3, longestGoal: 3162 };

test('the own goals collectors up to 0.8.4 sent go, and nothing else changes', async () => {
  const db = await databaseBefore('0051_');
  await joinTestClub(db);
  const game = { matchGuid: 'own-goals-match', day: '2026-12-12', kind: 'match', winner: 0, assists: 0, saves: 1 };
  const rows = [
    { ...game, playerId: 'Epic|alice-test|0', name: 'alice', team: 0, score: 420, goals: 2 },
    { ...game, playerId: 'Steam|opponent|0', name: 'Opponent', team: 1, score: 200, goals: 1 },
  ].map((row) => ({ ...row, gameStats: { ...counted, ownGoals: row.goals - 1 } }));
  const departure = {
    ...game,
    playerId: 'Epic|bob-test|0',
    name: 'bob',
    team: 0,
    score: 90,
    goals: 1,
    gameStats: { kickoffTouches: 0, ownGoals: 1 },
  };
  const writes = await observationWrites(
    db,
    {
      rows,
      rosters: [{ matchGuid: game.matchGuid, playerCount: 2, blueGoals: 3, orangeGoals: 1 }],
      departures: [departure],
      sourceId: 'live-alice',
      sourceType: 'collector',
    },
    '2026-12-12T21:00:00.000Z',
  );
  await db.batch(writes as D1PreparedStatement[]);
  await buildMatches(db, roster, [], [game.matchGuid]);
  const before = (await db.prepare('SELECT * FROM match_results ORDER BY player_id').all()).results;
  expect(before.map((row) => [row.name, JSON.parse(String(row.game_stats)).ownGoals])).toEqual([
    ['alice', 1],
    ['bob', 1],
    ['Opponent', 0],
  ]);
  const held = await version(db);

  await runMigration(db, '0051_');

  const after = (await db.prepare('SELECT * FROM match_results ORDER BY player_id').all()).results;
  const withoutOwnGoals = (json: unknown) => {
    const { ownGoals: _wrong, ...kept } = JSON.parse(String(json));
    return JSON.stringify(kept);
  };
  expect(after).toEqual(before.map((row) => ({ ...row, game_stats: withoutOwnGoals(row.game_stats), seq: held + 1 })));
  expect(await version(db)).toBe(held + 1);
  const stored = await db
    .prepare(
      `SELECT payload FROM result_observations UNION ALL SELECT payload FROM match_departures
      UNION ALL SELECT players FROM source_reports`,
    )
    .all<{ payload: string }>();
  expect(stored.results).toHaveLength(4);
  for (const { payload } of stored.results) expect(payload).not.toContain('ownGoals');
  const scoreboard = await db.prepare('SELECT players FROM source_reports').first<{ players: string }>();
  expect(JSON.parse(scoreboard?.players ?? '[]')).toEqual([
    expect.objectContaining({ player_id: 'Epic|alice-test|0', score: 420, game_stats: counted }),
    expect.objectContaining({ player_id: 'Steam|opponent|0', score: 200, game_stats: counted }),
  ]);
  const left = await db.prepare('SELECT payload FROM match_departures').first<{ payload: string }>();
  expect(JSON.parse(left?.payload ?? '{}')).toMatchObject({ score: 90, game_stats: { kickoffTouches: 0 } });

  await buildMatches(db, roster, [], [game.matchGuid]);
  expect((await db.prepare('SELECT * FROM match_results ORDER BY player_id').all()).results).toEqual(after);
});
