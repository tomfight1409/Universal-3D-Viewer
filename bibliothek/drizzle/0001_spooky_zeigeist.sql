CREATE TABLE `attempts` (
	`bucket` text PRIMARY KEY NOT NULL,
	`slot` integer NOT NULL,
	`n` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `timeslot` ON `attempts` (`slot`);