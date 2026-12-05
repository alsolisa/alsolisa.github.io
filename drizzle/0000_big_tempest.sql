CREATE TABLE `admin_audit_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`actor` text NOT NULL,
	`action` text NOT NULL,
	`target_type` text NOT NULL,
	`target_id` text,
	`before_json` text,
	`after_json` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_audit_created` ON `admin_audit_logs` (`created_at`);--> statement-breakpoint
CREATE TABLE `analytics_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`event_date` text NOT NULL,
	`daily_visitor_hash` text NOT NULL,
	`session_id` text NOT NULL,
	`event_type` text NOT NULL,
	`path` text NOT NULL,
	`channel` text DEFAULT 'other' NOT NULL,
	`section_id` text,
	`target_ref` text,
	`active_seconds` integer,
	`referrer_domain` text,
	`source_channel` text,
	`utm_source` text,
	`utm_medium` text,
	`utm_campaign` text,
	`device_type` text,
	`os_family` text,
	`browser_family` text,
	`coarse_region` text,
	`is_return_estimate` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_analytics_date_type` ON `analytics_events` (`event_date`,`event_type`);--> statement-breakpoint
CREATE INDEX `idx_analytics_path_date` ON `analytics_events` (`path`,`event_date`);--> statement-breakpoint
CREATE INDEX `idx_analytics_visitor_date` ON `analytics_events` (`event_date`,`daily_visitor_hash`);--> statement-breakpoint
CREATE TABLE `deal_feedback` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`item_id` text NOT NULL,
	`tag` text NOT NULL,
	`body` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'visible' NOT NULL,
	`session_hash` text,
	`report_count` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_deal_feedback_item_status` ON `deal_feedback` (`item_id`,`status`,`id`);--> statement-breakpoint
CREATE TABLE `intel_feed_versions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`feed_version` text NOT NULL,
	`payload_json` text NOT NULL,
	`item_count` integer DEFAULT 0 NOT NULL,
	`published_by` text NOT NULL,
	`published_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `intel_feed_versions_feed_version_unique` ON `intel_feed_versions` (`feed_version`);--> statement-breakpoint
CREATE TABLE `muse_fulfillments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`order_id` text NOT NULL,
	`deliverable_type` text NOT NULL,
	`encrypted_delivery_payload` text,
	`verification_status` text DEFAULT 'pending' NOT NULL,
	`redelivery_count` integer DEFAULT 0 NOT NULL,
	`delivered_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `muse_orders` (
	`order_id` text PRIMARY KEY NOT NULL,
	`public_lookup_token` text NOT NULL,
	`product_id` text NOT NULL,
	`product_snapshot_json` text NOT NULL,
	`expected_amount_cents` integer NOT NULL,
	`paid_amount_cents` integer,
	`currency` text DEFAULT 'CNY' NOT NULL,
	`payment_status` text DEFAULT 'unpaid' NOT NULL,
	`payment_gateway_ref` text,
	`webhook_event_id` text,
	`order_status` text DEFAULT 'awaiting_payment' NOT NULL,
	`after_sales_status` text DEFAULT 'none' NOT NULL,
	`encrypted_customer_input` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_muse_orders_lookup_token` ON `muse_orders` (`public_lookup_token`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_muse_orders_webhook_event` ON `muse_orders` (`webhook_event_id`);--> statement-breakpoint
CREATE TABLE `muse_procurements` (
	`procurement_id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`supplier_id` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`upstream_order_id` text,
	`cost_cents` integer NOT NULL,
	`payment_fee_cents` integer DEFAULT 0 NOT NULL,
	`status` text NOT NULL,
	`failure_reason` text,
	`requested_at` text NOT NULL,
	`completed_at` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_muse_procurements_idempotency` ON `muse_procurements` (`idempotency_key`);--> statement-breakpoint
CREATE TABLE `muse_products` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`deliverable_type` text NOT NULL,
	`deliverable_quantity` text NOT NULL,
	`account_restrictions` text NOT NULL,
	`retail_price_cents` integer NOT NULL,
	`currency` text DEFAULT 'CNY' NOT NULL,
	`status` text DEFAULT 'disabled' NOT NULL,
	`last_price_checked_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `muse_suppliers` (
	`id` text PRIMARY KEY NOT NULL,
	`legal_entity_name` text NOT NULL,
	`supplier_item_id` text NOT NULL,
	`has_official_api` integer DEFAULT 0 NOT NULL,
	`resale_auth_ref` text,
	`unit_cost_cents` integer NOT NULL,
	`currency` text DEFAULT 'CNY' NOT NULL,
	`stock_available` integer DEFAULT 0 NOT NULL,
	`deliverable_spec` text NOT NULL,
	`support_contact` text,
	`enabled` integer DEFAULT 0 NOT NULL,
	`last_verified_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `security_block_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`rule_id` text NOT NULL,
	`confidence` text NOT NULL,
	`action` text NOT NULL,
	`path` text NOT NULL,
	`anonymized_source` text NOT NULL,
	`reason_summary` text NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`appeal_status` text DEFAULT 'none' NOT NULL,
	`reviewed_by` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_security_active_rule` ON `security_block_events` (`is_active`,`rule_id`);