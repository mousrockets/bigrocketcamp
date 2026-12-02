CREATE TABLE `advent_poster_chunks` (
	`door` integer NOT NULL,
	`part` integer NOT NULL,
	`png` text NOT NULL,
	PRIMARY KEY(`door`, `part`)
);
--> statement-breakpoint
ALTER TABLE `push_subscriptions` ADD `last_advent_day` text;