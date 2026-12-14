CREATE TABLE `season_start_bests` (
	`player` text NOT NULL,
	`account` text NOT NULL,
	`season` integer NOT NULL,
	`mmr` integer NOT NULL,
	`tier` integer,
	`division` integer,
	PRIMARY KEY(`player`, `account`, `season`)
);
--> statement-breakpoint
-- Keeps the best each account had when season 24 began, before the first reading of season 25 overwrites it in the
-- rank tables. A best unknown there (reached during the season) stays unknown.
INSERT INTO `season_start_bests` (`player`, `account`, `season`, `mmr`, `tier`, `division`)
SELECT `player`, 'duo', `season_start_season`, `season_start_best_mmr`, `season_start_best_tier`, `season_start_best_division`
FROM `player_ranks` WHERE `season_start_season` IS NOT NULL AND `season_start_best_mmr` IS NOT NULL;
--> statement-breakpoint
INSERT INTO `season_start_bests` (`player`, `account`, `season`, `mmr`, `tier`, `division`)
SELECT `player`, 'solo', `season_start_season`, `season_start_best_mmr`, `season_start_best_tier`, `season_start_best_division`
FROM `solo_ranks` WHERE `season_start_season` IS NOT NULL AND `season_start_best_mmr` IS NOT NULL;
