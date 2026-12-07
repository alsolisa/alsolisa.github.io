CREATE TABLE IF NOT EXISTS `auth_rate_limits` (
	`bucket_key` text PRIMARY KEY NOT NULL,
	`failures` integer DEFAULT 0 NOT NULL,
	`window_started_at` text NOT NULL,
	`locked_until` text,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_auth_rate_locked` ON `auth_rate_limits` (`locked_until`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `admin_totp_replays` (
	`step_id` text PRIMARY KEY NOT NULL,
	`used_at` text NOT NULL,
	`expires_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_totp_replays_exp` ON `admin_totp_replays` (`expires_at`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `admin_revoked_sessions` (
	`token_jti` text PRIMARY KEY NOT NULL,
	`revoked_at` text NOT NULL,
	`expires_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_revoked_sessions_exp` ON `admin_revoked_sessions` (`expires_at`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `admin_recovery_codes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`code_hash` text NOT NULL,
	`used_at` text,
	`created_at` text NOT NULL
);
