import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

/**
 * Digital Tools Guide — Production D1 Database Schema (Drizzle ORM)
 *
 * Strictly isolates 4 logical domains:
 * 1. Intel & Deal Short Feedback (public read / rate-limited plain-text write)
 * 2. Admin-Only Anonymous Analytics (zero raw IP, daily rotating anonymous hash)
 * 3. Security & Admin Audit Logs (reversible blocks, immutable audit trail)
 * 4. Muse Shop Phase 2/3 Transaction Ledger (isolated; activated ONLY after authorization)
 */

/* ── 1. Today's Intel & Deal Short Feedback ── */
export const intelFeedVersions = sqliteTable("intel_feed_versions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  feedVersion: text("feed_version").notNull().unique(),
  payloadJson: text("payload_json").notNull(),
  itemCount: integer("item_count").notNull().default(0),
  publishedBy: text("published_by").notNull(),
  publishedAt: text("published_at").notNull(),
});

export const dealFeedback = sqliteTable(
  "deal_feedback",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    itemId: text("item_id").notNull(),
    tag: text("tag").notNull(), // '还能用' | '已失效' | '已领到'
    body: text("body").notNull().default(""), // 4-140 plain-text chars, no links/HTML/Markdown
    status: text("status").notNull().default("visible"), // 'visible' | 'hidden' | 'reported'
    sessionHash: text("session_hash"), // daily rotating anonymized hash for anti-spam rate limit
    reportCount: integer("report_count").notNull().default(0),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("idx_deal_feedback_item_status").on(table.itemId, table.status, table.id),
  ],
);

export const dealFeedbackVotes = sqliteTable("deal_feedback_votes", {
  itemId: text("item_id").notNull(),
  sessionHash: text("session_hash").notNull(),
  tag: text("tag").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [primaryKey({ columns: [table.itemId, table.sessionHash] })]);

export const dealFeedbackReports = sqliteTable("deal_feedback_reports", {
  feedbackId: integer("feedback_id").notNull().references(() => dealFeedback.id),
  sessionHash: text("session_hash").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [primaryKey({ columns: [table.feedbackId, table.sessionHash] })]);

/* ── 2. Admin-Only Anonymous Analytics (Zero PII, Zero Raw IP) ── */
export const analyticsEvents = sqliteTable(
  "analytics_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    eventDate: text("event_date").notNull(), // YYYY-MM-DD (Asia/Shanghai)
    dailyVisitorHash: text("daily_visitor_hash").notNull(), // SHA-256(dailySalt + subnet + uaFamily)
    sessionId: text("session_id").notNull(), // ephemeral client tab session UUID
    eventType: text("event_type").notNull(), // whitelisted event name only
    path: text("path").notNull(), // sanitized pathname without sensitive query params
    channel: text("channel").notNull().default("other"), // nodes|speedtest|benchmarks|subscriptions|resources|oracle|muse|intel|apps|downloads|home
    sectionId: text("section_id"),
    targetRef: text("target_ref"), // sanitized outbound host / client id / package id / masked keyword
    activeSeconds: integer("active_seconds"), // foreground active reading seconds only
    referrerDomain: text("referrer_domain"), // direct | domain only
    sourceChannel: text("source_channel"), // direct | search | social | referral | campaign
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    deviceType: text("device_type"), // desktop | mobile | tablet
    osFamily: text("os_family"),
    browserFamily: text("browser_family"),
    coarseRegion: text("coarse_region"), // country or province estimate only, never precise location
    isReturnEstimate: integer("is_return_estimate").notNull().default(0),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("idx_analytics_date_type").on(table.eventDate, table.eventType),
    index("idx_analytics_path_date").on(table.path, table.eventDate),
    index("idx_analytics_visitor_date").on(table.eventDate, table.dailyVisitorHash),
  ],
);

/* ── 3. Security Events & Admin Audit Logs ── */
export const securityBlockEvents = sqliteTable(
  "security_block_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    ruleId: text("rule_id").notNull(),
    confidence: text("confidence").notNull(), // 'high' | 'low'
    action: text("action").notNull(), // 'block' | 'challenge' | 'rate_limit'
    path: text("path").notNull(),
    anonymizedSource: text("anonymized_source").notNull(), // salted hash of IP/fingerprint
    reasonSummary: text("reason_summary").notNull(), // sanitized evidence, never raw secrets
    isActive: integer("is_active").notNull().default(1),
    enforcementKey: text("enforcement_key"), // Server-side HMAC, never shown in the dashboard
    blockedUntil: text("blocked_until"),
    appealStatus: text("appeal_status").notNull().default("none"), // 'none' | 'pending' | 'unblocked' | 'rejected'
    reviewedBy: text("reviewed_by"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_security_active_rule").on(table.isActive, table.ruleId),
    index("idx_security_enforcement").on(table.enforcementKey, table.isActive, table.blockedUntil),
  ],
);

export const adminAuditLogs = sqliteTable(
  "admin_audit_logs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    actor: text("actor").notNull(),
    action: text("action").notNull(), // login_ok|login_fail|publish_intel|hide_feedback|unblock_security|update_price|manual_fulfill|refund|export_stats
    targetType: text("target_type").notNull(),
    targetId: text("target_id"),
    beforeJson: text("before_json"),
    afterJson: text("after_json"),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("idx_audit_created").on(table.createdAt),
  ],
);

/* ── 4. Muse Shop Isolated Transaction Ledger (Phase 2/3 — Disabled until authorized) ── */
export const museSuppliers = sqliteTable("muse_suppliers", {
  id: text("id").primaryKey(),
  legalEntityName: text("legal_entity_name").notNull(), // prevents treating 3 links on 1 shop as 3 suppliers
  supplierItemId: text("supplier_item_id").notNull(),
  hasOfficialApi: integer("has_official_api").notNull().default(0),
  resaleAuthRef: text("resale_auth_ref"), // explicit authorization evidence reference
  unitCostCents: integer("unit_cost_cents").notNull(),
  currency: text("currency").notNull().default("CNY"),
  stockAvailable: integer("stock_available").notNull().default(0),
  deliverableSpec: text("deliverable_spec").notNull(), // exact deliverable — never mixed
  supportContact: text("support_contact"),
  enabled: integer("enabled").notNull().default(0), // strictly 0 until verified & authorized
  lastVerifiedAt: text("last_verified_at").notNull(),
});

export const museProducts = sqliteTable("muse_products", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  deliverableType: text("deliverable_type").notNull(), // 'invite_count' | 'token_quota' | 'official_credit'
  deliverableQuantity: text("deliverable_quantity").notNull(),
  accountRestrictions: text("account_restrictions").notNull(),
  deliveryTerms: text("delivery_terms"),
  afterSalesTerms: text("after_sales_terms"),
  retailPriceCents: integer("retail_price_cents").notNull(),
  currency: text("currency").notNull().default("CNY"),
  status: text("status").notNull().default("disabled"), // 'disabled' | 'manual_pilot' | 'active'
  lastPriceCheckedAt: text("last_price_checked_at").notNull(),
});

export const musePreviewInterests = sqliteTable("muse_preview_interests", {
  previewId: text("preview_id").notNull(),
  browserHash: text("browser_hash").notNull(),
  choice: text("choice").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [primaryKey({ columns: [table.previewId, table.browserHash] })]);

export const museProductSuppliers = sqliteTable("muse_product_suppliers", {
  productId: text("product_id").notNull().references(() => museProducts.id),
  supplierId: text("supplier_id").notNull().references(() => museSuppliers.id),
}, (table) => [primaryKey({ columns: [table.productId, table.supplierId] })]);

export const museOrders = sqliteTable(
  "muse_orders",
  {
    orderId: text("order_id").primaryKey(),
    publicLookupToken: text("public_lookup_token").notNull(), // 128-bit random token, never sequential ID
    productId: text("product_id").notNull(),
    productSnapshotJson: text("product_snapshot_json").notNull(),
    expectedAmountCents: integer("expected_amount_cents").notNull(),
    paidAmountCents: integer("paid_amount_cents"),
    currency: text("currency").notNull().default("CNY"),
    paymentStatus: text("payment_status").notNull().default("unpaid"), // 'unpaid'|'pending_verify'|'paid'|'failed'|'refunding'|'refunded'
    paymentGatewayRef: text("payment_gateway_ref"),
    webhookEventId: text("webhook_event_id"),
    orderStatus: text("order_status").notNull().default("awaiting_payment"),
    // awaiting_payment|paid_pending_procure|procuring|procured_pending_delivery|delivered_pending_confirm|completed|partial_delivery|manual_review|refunding|refunded|closed
    afterSalesStatus: text("after_sales_status").notNull().default("none"),
    encryptedCustomerInput: text("encrypted_customer_input"), // encrypted invite code only; NEVER Muse password
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("uq_muse_orders_lookup_token").on(table.publicLookupToken),
    uniqueIndex("uq_muse_orders_webhook_event").on(table.webhookEventId),
  ],
);

export const museProcurements = sqliteTable(
  "muse_procurements",
  {
    procurementId: text("procurement_id").primaryKey(),
    orderId: text("order_id").notNull(),
    supplierId: text("supplier_id").notNull(),
    idempotencyKey: text("idempotency_key").notNull(), // prevents duplicate upstream purchases
    upstreamOrderId: text("upstream_order_id"),
    costCents: integer("cost_cents").notNull(),
    paymentFeeCents: integer("payment_fee_cents").notNull().default(0),
    status: text("status").notNull(), // 'requested'|'succeeded'|'failed'|'price_changed'|'out_of_stock'
    failureReason: text("failure_reason"),
    requestedAt: text("requested_at").notNull(),
    completedAt: text("completed_at"),
  },
  (table) => [
    uniqueIndex("uq_muse_procurements_idempotency").on(table.idempotencyKey),
  ],
);

export const museFulfillments = sqliteTable("muse_fulfillments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderId: text("order_id").notNull(),
  deliverableType: text("deliverable_type").notNull(),
  encryptedDeliveryPayload: text("encrypted_delivery_payload"), // encrypted; never logged in plain text
  verificationStatus: text("verification_status").notNull().default("pending"), // 'pending'|'verified'|'partial'|'failed'
  redeliveryCount: integer("redelivery_count").notNull().default(0),
  deliveredAt: text("delivered_at").notNull(),
});
