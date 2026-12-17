CREATE TABLE `gate` (
	`id` integer PRIMARY KEY NOT NULL,
	`generation` text NOT NULL,
	`salt` text NOT NULL,
	`verifier` text NOT NULL,
	`window` integer DEFAULT 0 NOT NULL,
	`tries` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`digest` text PRIMARY KEY NOT NULL,
	`generation` text NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `expires_at` ON `sessions` (`expires`);