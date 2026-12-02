CREATE TABLE `advent_poster_chunks` (
	`door` integer NOT NULL,
	`part` integer NOT NULL,
	`png` text NOT NULL,
	PRIMARY KEY(`door`, `part`)
);
