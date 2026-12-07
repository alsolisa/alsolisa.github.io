CREATE TABLE `muse_preview_interests` (
	`preview_id` text NOT NULL,
	`browser_hash` text NOT NULL,
	`choice` text NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`preview_id`, `browser_hash`)
);
