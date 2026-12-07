CREATE TABLE `deal_feedback_reports` (
	`feedback_id` integer NOT NULL,
	`session_hash` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`feedback_id`, `session_hash`),
	FOREIGN KEY (`feedback_id`) REFERENCES `deal_feedback`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `deal_feedback_votes` (
	`item_id` text NOT NULL,
	`session_hash` text NOT NULL,
	`tag` text NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`item_id`, `session_hash`)
);
--> statement-breakpoint
ALTER TABLE `security_block_events` ADD `enforcement_key` text;--> statement-breakpoint
ALTER TABLE `security_block_events` ADD `blocked_until` text;--> statement-breakpoint
CREATE INDEX `idx_security_enforcement` ON `security_block_events` (`enforcement_key`,`is_active`,`blocked_until`);
--> statement-breakpoint
INSERT INTO deal_feedback_votes (item_id, session_hash, tag, updated_at)
SELECT item_id, session_hash, tag, created_at FROM deal_feedback
WHERE id IN (SELECT MAX(id) FROM deal_feedback WHERE body = '' AND status = 'visible' AND session_hash IS NOT NULL GROUP BY item_id, session_hash);
