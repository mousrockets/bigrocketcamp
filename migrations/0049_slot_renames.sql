CREATE TABLE `slot_renames` (
	`from` text PRIMARY KEY NOT NULL,
	`slot` text NOT NULL,
	`renamed_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL
);
