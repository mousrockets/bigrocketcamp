-- A new solo pseudo erased the solo account's row, even when the member had only renamed the same account: its best
-- rating and its best before season 25 started over. The readings of the account were kept: each best comes back from
-- them, never below what the row holds. A best set by hand, above every reading, cannot come back this way.
-- Raw SQL: correlated subqueries over the account's readings, as in 0028 and 0035.
UPDATE `solo_ranks` SET
	`best_mmr` = (
		SELECT `mmr` FROM `solo_mmr_entries`
		WHERE `solo_mmr_entries`.`player` = `solo_ranks`.`player` AND `solo_mmr_entries`.`player_id` = `solo_ranks`.`player_id`
		ORDER BY `mmr` DESC, `recorded_at` DESC LIMIT 1
	),
	`best_tier` = (
		SELECT `tier` FROM `solo_mmr_entries`
		WHERE `solo_mmr_entries`.`player` = `solo_ranks`.`player` AND `solo_mmr_entries`.`player_id` = `solo_ranks`.`player_id`
		ORDER BY `mmr` DESC, `recorded_at` DESC LIMIT 1
	),
	`best_division` = (
		SELECT `division` FROM `solo_mmr_entries`
		WHERE `solo_mmr_entries`.`player` = `solo_ranks`.`player` AND `solo_mmr_entries`.`player_id` = `solo_ranks`.`player_id`
		ORDER BY `mmr` DESC, `recorded_at` DESC LIMIT 1
	)
WHERE `player_id` IS NOT NULL AND (
	SELECT max(`mmr`) FROM `solo_mmr_entries`
	WHERE `solo_mmr_entries`.`player` = `solo_ranks`.`player` AND `solo_mmr_entries`.`player_id` = `solo_ranks`.`player_id`
) > coalesce(`best_mmr`, -1);
--> statement-breakpoint
-- The best before season 25 (launched 2026-12-14T17:00:00Z) is unknown only for an account that started over: one
-- with readings from before the season always had a best then.
UPDATE `solo_ranks` SET
	`season_start_best_mmr` = (
		SELECT `mmr` FROM `solo_mmr_entries`
		WHERE `solo_mmr_entries`.`player` = `solo_ranks`.`player` AND `solo_mmr_entries`.`player_id` = `solo_ranks`.`player_id`
			AND `recorded_at` < '2026-12-14T17:00:00Z'
		ORDER BY `mmr` DESC, `recorded_at` DESC LIMIT 1
	),
	`season_start_best_tier` = (
		SELECT `tier` FROM `solo_mmr_entries`
		WHERE `solo_mmr_entries`.`player` = `solo_ranks`.`player` AND `solo_mmr_entries`.`player_id` = `solo_ranks`.`player_id`
			AND `recorded_at` < '2026-12-14T17:00:00Z'
		ORDER BY `mmr` DESC, `recorded_at` DESC LIMIT 1
	),
	`season_start_best_division` = (
		SELECT `division` FROM `solo_mmr_entries`
		WHERE `solo_mmr_entries`.`player` = `solo_ranks`.`player` AND `solo_mmr_entries`.`player_id` = `solo_ranks`.`player_id`
			AND `recorded_at` < '2026-12-14T17:00:00Z'
		ORDER BY `mmr` DESC, `recorded_at` DESC LIMIT 1
	)
WHERE `season_start_season` = 25 AND `season_start_best_mmr` IS NULL AND `player_id` IS NOT NULL;
--> statement-breakpoint
INSERT OR IGNORE INTO `season_start_bests` (`player`, `account`, `season`, `mmr`, `tier`, `division`)
SELECT `player`, 'solo', 25, `season_start_best_mmr`, `season_start_best_tier`, `season_start_best_division`
FROM `solo_ranks` WHERE `season_start_season` = 25 AND `season_start_best_mmr` IS NOT NULL;
