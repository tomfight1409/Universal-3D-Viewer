CREATE TABLE `models` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`folder` text NOT NULL,
	`created` integer NOT NULL,
	`state` text NOT NULL,
	`triangles` integer NOT NULL,
	`sizes` text NOT NULL,
	`dimensions` text NOT NULL,
	`access` text NOT NULL,
	`token` text NOT NULL,
	`verifier` text,
	`expiry` integer DEFAULT 0 NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`window` integer DEFAULT 0 NOT NULL,
	`tries` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `models_token_unique` ON `models` (`token`);--> statement-breakpoint
CREATE INDEX `gallery` ON `models` (`state`,`access`,`created`);