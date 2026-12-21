-- Collectors up to 0.8.4 took about a goal in three for the scorer's own goal: online, the live GoalScored often
-- carries the previous goal's location (mousrockets/bigrocketcamp-collector#29). No own goal received so far can be
-- trusted: each one goes, the stat becoming unknown for those matches. The stored payloads lose it too, or a rebuild
-- would bring it back; their update asks for one, which finds the rows already right.
-- Raw SQL: JSON functions over stored payloads, which Drizzle does not express.
UPDATE `result_observations` SET `payload` = json_remove(`payload`, '$.game_stats.ownGoals')
WHERE json_extract(`payload`, '$.game_stats.ownGoals') IS NOT NULL;
--> statement-breakpoint
UPDATE `match_departures` SET `payload` = json_remove(`payload`, '$.game_stats.ownGoals')
WHERE json_extract(`payload`, '$.game_stats.ownGoals') IS NOT NULL;
--> statement-breakpoint
UPDATE `source_reports` SET `players` = (
	SELECT json_group_array(json(json_remove(`value`, '$.game_stats.ownGoals'))) FROM json_each(`source_reports`.`players`)
)
WHERE EXISTS (
	SELECT 1 FROM json_each(`source_reports`.`players`) WHERE json_extract(`value`, '$.game_stats.ownGoals') IS NOT NULL
);
--> statement-breakpoint
-- `match_results_update` does not follow `game_stats`: the rows move to a new version themselves, so that the
-- browsers keeping the board offline receive them.
UPDATE `sync_state` SET `version` = `version` + 1 WHERE `id` = 1;
--> statement-breakpoint
UPDATE `match_results` SET
	`game_stats` = json_remove(`game_stats`, '$.ownGoals'),
	`seq` = (SELECT `version` FROM `sync_state` WHERE `id` = 1)
WHERE json_extract(`game_stats`, '$.ownGoals') IS NOT NULL;
