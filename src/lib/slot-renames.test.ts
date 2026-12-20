import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, test } from 'vitest';
import { prepareBoard } from './board';
import { joinTestClub, players } from './club-fixture';
import { normalizeParticipant } from './domain';
import { saveOwnProfile } from './members';
import { readMonthlyMmr, settleDrink } from './monthly-mmr';
import { observationWrites, readMerged } from './reconcile';

const db = env.DB;
const bobId = 'Epic|bob-test|0';
const renamedRoster = ['alice', 'bobby', 'carla'];
const renamedPlayers = players.map((player) => (player.slot === 'bob' ? { ...player, slot: 'bobby' } : player));

const closedMonth = {
  month: '2026-10',
  lastDay: '2026-10-31',
  cutoffAt: '2026-10-31T23:00:00.000Z',
  rows: ['alice', 'carla', 'bob'].map((player, index) => ({
    player,
    mmr: 1300 - index * 50,
    recordedAt: '2026-10-31T20:00:00.000Z',
    confirmedForClose: true,
    account: 'duo',
    duo: 1300 - index * 50,
    solo: null,
  })),
  status: 'final',
  missing: [],
  losers: ['bob'],
  debts: [{ id: '2026-10:bob:alice', month: '2026-10', payer: 'bob', recipient: 'alice' }],
};

const rename = (duoPseudo: string, memberId = 'member-bob') =>
  saveOwnProfile(db, memberId, { duoPseudo, soloPseudo: null, platform: 'pc' });

const count = async (sql: string, ...values: unknown[]) =>
  Number(
    await db
      .prepare(sql)
      .bind(...values)
      .first('n'),
  );

beforeEach(async () => {
  await db.batch(
    [
      'members',
      'exercises',
      'player_identities',
      'player_identity_aliases',
      'mmr_entries',
      'result_observations',
      'source_reports',
      'match_builds',
      'match_results',
      'monthly_mmr_results',
      'drink_debts',
      'slot_renames',
      'solo_ranks',
      'season_start_bests',
    ].map((table) => db.prepare(`DELETE FROM ${table}`)),
  );
  await joinTestClub(db);
  await db.batch([
    db.prepare(
      "INSERT INTO exercises (id, player, count, day, created, author, type) VALUES ('exercise-of-bob-0001', 'bob', 10, '2026-11-01', '2026-11-01T10:00:00.000Z', 'member-bob', 'pushups')",
    ),
    db.prepare("INSERT INTO player_identities (slot, owner, player_id) VALUES ('bob', 'member-bob', ?)").bind(bobId),
    db
      .prepare(
        "INSERT INTO player_identity_aliases (player_id, slot, confirmed_by, confirmed_at) VALUES (?, 'bob', 'member-bob', '2026-10-01T10:00:00.000Z')",
      )
      .bind(bobId),
    db.prepare(
      "INSERT INTO mmr_entries (id, player, mmr, recorded_at) VALUES ('duo-of-bob', 'bob', 1200, '2026-11-01T10:00:00.000Z')",
    ),
    db
      .prepare(
        "INSERT INTO monthly_mmr_results (month, cutoff_at, closed_at, status, snapshot) VALUES ('2026-10', '2026-10-31T23:00:00.000Z', '2026-10-31T23:05:00.000Z', 'final', ?)",
      )
      .bind(JSON.stringify(closedMonth)),
    db.prepare(
      "INSERT INTO drink_debts (id, month, payer, recipient) VALUES ('2026-10:bob:alice', '2026-10', 'bob', 'alice')",
    ),
  ]);
  const match = {
    MatchGuid: 'match-of-bob',
    PlayerId: bobId,
    Name: 'bob',
    Day: '2026-11-04',
    Kind: 'match',
    Team: 0,
    Winner: 1,
    Score: 300,
    Goals: 2,
    Assists: 0,
    Saves: 1,
  };
  const rows = [normalizeParticipant(['alice', 'bob', 'carla'], match)].filter((row) => row !== null);
  const writes = await observationWrites(
    db,
    { rows, rosters: [], sourceId: 'rename-test', sourceType: 'collector' },
    '2026-11-04T21:00:00.000Z',
  );
  await db.batch(writes as D1PreparedStatement[]);
});

describe('a member who changes their duo pseudo', () => {
  test('takes their pushups, ranks and game identities to the new pseudo', async () => {
    expect(await rename('bobby')).toMatchObject({ duoPseudo: 'bobby', duoPseudoLocked: true });
    expect(await count("SELECT COUNT(*) AS n FROM exercises WHERE player = 'bobby'")).toBe(1);
    expect(await count("SELECT COUNT(*) AS n FROM mmr_entries WHERE player = 'bobby'")).toBe(1);
    expect(await count("SELECT COUNT(*) AS n FROM player_identities WHERE slot = 'bobby'")).toBe(1);
    expect(await count("SELECT COUNT(*) AS n FROM player_identity_aliases WHERE slot = 'bobby'")).toBe(1);
  });

  test('finds their matches under the new pseudo, without any source rewritten', async () => {
    await rename('bobby');
    expect((await readMerged(db, renamedRoster)).rows.map((row) => row.name)).toEqual(['bobby']);
    await prepareBoard(db);
    expect(await db.prepare('SELECT name FROM match_results').all()).toMatchObject({ results: [{ name: 'bobby' }] });
    expect(
      await count("SELECT COUNT(*) AS n FROM result_observations WHERE json_extract(payload, '$.name') = 'bob'"),
    ).toBe(1);
  });

  test('sees the closed months and their debts under the new pseudo, frozen as they were', async () => {
    await rename('bobby');
    const monthly = await readMonthlyMmr(db, renamedPlayers, 'member-bob', Date.parse('2026-11-10T12:00:00Z'));
    expect(monthly.closed[0]).toMatchObject({ losers: ['bobby'], debts: [{ payer: 'bobby', recipient: 'alice' }] });
    expect(monthly.closed[0].rows.map((row: { player: string }) => row.player)).toEqual(['alice', 'carla', 'bobby']);
    expect(monthly.debts).toMatchObject([{ payer: 'bobby', recipient: 'alice', canSettle: true }]);
    expect(await db.prepare('SELECT payer FROM drink_debts').first('payer')).toBe('bob');
    expect(JSON.parse(String(await db.prepare('SELECT snapshot FROM monthly_mmr_results').first('snapshot')))).toEqual(
      closedMonth,
    );
  });

  test('still settles their debts', async () => {
    await rename('bobby');
    await settleDrink(db, renamedRoster, 'member-bob', '2026-10:bob:alice');
    expect(await db.prepare('SELECT paid_by FROM drink_debts').first('paid_by')).toBe('member-bob');
  });

  test('leaves their old pseudo to no one else', async () => {
    await rename('bobby');
    await db.prepare("INSERT INTO members (id, email) VALUES ('member-dave', 'dave@example.com')").run();
    await expect(rename('bob', 'member-dave')).rejects.toMatchObject({ status: 409 });
  });

  test('cannot take a pseudo that has its own history', async () => {
    await db
      .prepare(
        "INSERT INTO exercises (id, player, count, day, created, author, type) VALUES ('exercise-of-gone-01', 'gone', 10, '2026-11-01', '2026-11-01T10:00:00.000Z', 'member-gone', 'pushups')",
      )
      .run();
    await expect(rename('gone')).rejects.toMatchObject({ status: 409 });
    expect(await count("SELECT COUNT(*) AS n FROM exercises WHERE player = 'bob'")).toBe(1);
  });

  test('who renames their solo account at the same time keeps its peaks all time', async () => {
    await db.batch([
      db.prepare(
        "INSERT INTO solo_ranks (player, player_id, mmr, status, best_mmr, season_start_season, season_start_best_mmr) VALUES ('bob', 'Epic|bob-solo|0', 1300, 'ready', 1560, 25, 1500)",
      ),
      db.prepare("INSERT INTO season_start_bests (player, account, season, mmr) VALUES ('bob', 'solo', 25, 1500)"),
    ]);
    await saveOwnProfile(db, 'member-bob', { duoPseudo: 'bobby', soloPseudo: 'Bobby Solo', platform: 'pc' });
    expect(await db.prepare('SELECT player, best_mmr, season_start_best_mmr FROM solo_ranks').all()).toMatchObject({
      results: [{ player: 'bobby', best_mmr: 1560, season_start_best_mmr: 1500 }],
    });
    expect(await count("SELECT COUNT(*) AS n FROM season_start_bests WHERE player = 'bobby'")).toBe(1);
  });

  test('can come back to their old pseudo, and the old records are theirs again', async () => {
    await rename('bobby');
    await rename('bobbo');
    expect(await rename('bob')).toMatchObject({ duoPseudo: 'bob' });
    expect(await db.prepare('SELECT "from", slot FROM slot_renames ORDER BY "from"').all()).toMatchObject({
      results: [
        { from: 'bobbo', slot: 'bob' },
        { from: 'bobby', slot: 'bob' },
      ],
    });
    expect(await count("SELECT COUNT(*) AS n FROM exercises WHERE player = 'bob'")).toBe(1);
    const monthly = await readMonthlyMmr(db, players, 'member-bob', Date.parse('2026-11-10T12:00:00Z'));
    expect(monthly.debts).toMatchObject([{ payer: 'bob' }]);
  });
});
