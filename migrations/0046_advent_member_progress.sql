CREATE TABLE `advent_progress` (
	`member_id` text NOT NULL,
	`door` integer NOT NULL,
	`opened` integer NOT NULL,
	PRIMARY KEY(`member_id`, `door`),
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade
);
