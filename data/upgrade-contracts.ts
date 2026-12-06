/**
 * Shared Data Contract — Digital Tools Guide v2
 *
 * Collaboration boundary:
 * - Antigravity (Frontend) consumes these exact TypeScript interfaces in `app/`.
 * - GPT 6.2 Sol Max (Data & Scripts) generates/syncs `data/*.json` matching these types.
 * - Never store credentials, cookies, email content, Telegram sessions, or private URLs here.
 */

export type SyncState = "ok" | "login-gated" | "stale" | "error" | "pending";

export type AccessCondition =
  | "mainland-direct"       // 大陆直连
  | "proxy-likely"          // 可能需要特殊网络
  | "login-required"        // 需要登录查看
  | "region-restricted"     // 存在地区限制
  | "pending-verification"; // 状态待确认

export interface SourceAuditMeta {
  sourceName: string;
  sourceUrl: string;
  upstreamUpdatedAt?: string | null;
  lastSyncedAt: string | null;
  lastSuccessfulAt?: string | null;
  syncState: SyncState;
  failureNote?: string;
}

export interface ProductLinkConfig {
  officialUrl: string;
  pricingSourceUrl?: string | null;
  affiliateUrl?: string | null;
  affiliateEnabled: boolean;
  lastCheckedAt: string | null;
  accessCondition: AccessCondition;
  accessNote?: string;
}

/* ── 1. Airports (Only WestData & Nexitally, flat/unranked) ── */
export interface AirportPlan {
  name: string;
  billingCycle: "月付" | "31天" | "季付" | "半年付" | "年付" | "其他";
  totalPrice: number | null;
  currency: "CNY" | "USD";
  monthlyEquivalent?: number | null; // Auxiliary only; totalPrice is primary
  traffic: string;
  limits: string;
}

export interface AirportProvider {
  id: "westdata" | "nexitally";
  name: string;
  alias: string;
  summary: string;
  bestFor: string;
  supportedDevices: string[];
  paymentMethods: string;
  clientTutorialUrl?: string | null;
  caution?: string;
  links: ProductLinkConfig;
  pricingAudit: SourceAuditMeta;
  plans: AirportPlan[];
}

/* ── 2. Open-Source Clients (Strictly 1 primary per platform) ── */
export type ClientPlatformId = "windows" | "android" | "ios" | "macos";

export interface PlatformClient {
  id: string;
  platformId: ClientPlatformId;
  platformLabel: "Windows" | "Android" | "iPhone / iPad" | "Mac";
  confirmationState: "confirmed" | "candidate-pending-user" | "pending-verification";
  confirmationNote?: string;
  name: string;
  iconSlug?: string;
  repository?: string | null;
  assetPattern?: string | null;
  license?: string | null;
  isFreeAndOpenSource: boolean;
  summary: string;
  systemRequirements: string;
  downloadRegionOrFeeNote: string;
  officialReleaseUrl?: string | null;
  directDownloadUrl?: string | null;
  directAssetName?: string | null;
  directAssetSizeBytes?: number | null;
  directAssetSha256?: string | null;
  localMirrorFile?: string | null;
  version?: string | null;
  lastCheckedAt?: string | null;
  setupSteps: string[];
  faq: { q: string; a: string }[];
}

/* ── 3. Dual AI Leaderboards (Never merged into a single score) ── */
export interface LeaderboardEntry {
  rank: number;
  previousRank?: number | null;
  rankDelta?: number | null; // Positive = moved up, negative = moved down, null = new/unknown
  model: string;             // Keep official model naming
  organization: string;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  primaryNumericScore?: number | null;
  secondaryMetrics?: { label: string; value: string }[];
  reasoningTier?: string | null;
  plainNote: string;
}

export interface LeaderboardChangeNote {
  date: string;
  board: "arena" | "artificial-analysis";
  kind: "new-top10" | "mover" | "methodology" | "release";
  title: string;
  detail: string;
}

export interface DualLeaderboardData {
  checkedAt: string | null;
  arena: {
    boardName: string;
    category: string;
    officialUrl: "https://arena.ai/leaderboard";
    plainExplainer: string;
    audit: SourceAuditMeta;
    entries: LeaderboardEntry[]; // Default Top 5, expandable up to Top 20
  };
  artificialAnalysis: {
    boardName: string;
    category: string;
    officialUrl: string;
    plainExplainer: string;
    audit: SourceAuditMeta;
    entries: LeaderboardEntry[];
  };
  recentChanges: LeaderboardChangeNote[];
}

/* ── 4. GamsGo AI Subscriptions (Live Multi-Duration SKU Sync) ── */
export interface GamsGoSkuOption {
  id: string;
  channel: "official" | "marketplace"; // GamsGo 自营 vs 第三方商城
  channelLabel: string;                // e.g. "自营套餐" | "第三方商城"
  durationLabel: string;               // e.g. "1个月" | "3个月" | "6个月" | "12个月" | "18个月"
  months: number;
  variantLabel: string;                // e.g. "Plus (共享)" | "Plus (独享)" | "本人账号代充"
  billingLabel: string;                // e.g. "自动续费价" | "单次购买" | "一次性"
  totalUsd: number;
  monthlyUsd: number;
  totalCny: number | null;
  inStock: boolean;
  buyUrl: string;                      // MUST carry partner code BTzCM
}

export interface GamsGoCuratedOffer {
  slug:
    | "chatgpt"
    | "codex"
    | "claude"
    | "perplexity"
    | "google-antigravity"
    | "gemini"
    | "gemini-recharge"
    | "cursor"
    | "grok"
    | "grok-bot";
  typeId?: number | null;
  name: string;
  category: "chat" | "coding" | "search-and-market";
  badge?: string | null;               // e.g. "GPT-6.2 Astra & Sol" | "第三方商城"
  tagline: string;                     // Crisp 1-sentence positioning
  highlights: string[];                // Strictly 2 short scannable bullets
  deliveryMode: string;
  inStock: boolean;
  hasMarketplaceFallback?: boolean;
  marketplaceCount?: number;
  minMonthlyUsd: number | null;
  minMonthlyCny: number | null;
  skus: GamsGoSkuOption[];
  cautionNote: string;                 // Compact expandable note (not wall of text)
  links: ProductLinkConfig;
  audit: SourceAuditMeta;
}

/* ── 5. AI Models & Generation Resources ── */
export type AiResourceCategory = "model-api" | "privacy-chat" | "cloud-deploy" | "image-gen";

export interface AiResourceItem {
  id: "unlid" | "experiential" | "venice" | "modal" | "imagefree";
  name: string;
  category: AiResourceCategory;
  categoryLabel: "API 按量计费" | "多模型网关 · 验卡/会员" | "隐私会员 · 对话+生图" | "云端 GPU 算力" | "免注册在线生图";
  billingBadge: string;
  oneLiner: string;
  companyAndStrength: string;
  billingAndQuota: string;
  modelsAndUseCases: string;
  communityReviews: string;
  whatItDoes: string;
  pricingAndLimits: string;
  bestFor: string;
  caution: string;
  links: ProductLinkConfig;
}

/* ── 6. Today's Intel Feed (Deals + AI Frontier ONLY, no global news) ── */
export type IntelCategory = "deal" | "ai-frontier";
export type IntelStatus = "待核实" | "进行中" | "即将结束" | "已过期" | "已纠正";
export type IntelCredibility = "官方确认" | "多来源印证" | "用户实测" | "单一来源待核实";

export interface IntelSourceRef {
  name: string;
  url: string;
}

export type IntelOriginType = "官方源" | "核验聚合" | "社区线索" | "榜单异动" | "站内精选";

export interface IntelSourceHealth {
  id: string;
  name: string;
  scope: "deal" | "ai-frontier" | "both";
  state: "ok" | "partial" | "blocked" | "error";
  fetchedCount: number;
  keptCount: number;
  note?: string;
}

export interface IntelItem {
  id: string;
  version: number;
  category: IntelCategory;
  title: string;
  summary: string; // Max ~2 lines plain text; never HTML
  publishedDate: string; // YYYY-MM-DD (Asia/Shanghai)
  upstreamPublishedAt: string;
  firstSeenAt: string;
  lastVerifiedAt: string;
  expiresAt?: string | null;
  status: IntelStatus;
  credibility: IntelCredibility;
  originType?: IntelOriginType;
  vendor?: string | null;
  primaryActionUrl?: string | null;
  primaryActionLabel?: string | null;
  benchmarkHref?: string | null;
  sources: IntelSourceRef[];
  riskNote?: string;
  affiliateUrl?: string | null;
  // Optional deal-specific fields
  dealMeta?: {
    productName: string;
    benefitSummary: string;
    priceOrQuota: string;
    requirements: string;
    needsInviteOrNewAccount: string;
    noCardRequired?: boolean;
    couponCode?: string | null;
    windowText: string;
    affiliateDisclosure?: string;
  };
  // Optional AI frontier sub-tag
  frontierTag?: "新模型" | "版本更新" | "价格变化" | "能力上线" | "额度调整" | "官方研究与开源";
  // Initial read-only deal short feedbacks (plain text only, 100-140 chars max)
  initialQuickCounts?: {
    stillWorks: number;
    expired: number;
    claimed: number;
  };
  initialShortNotes?: {
    id: string;
    tag: "还能用" | "已失效" | "已领到";
    text: string;
    createdAt: string;
  }[];
}

export interface IntelFeedDocument {
  schemaVersion: "2.0";
  feedVersion: string;
  lastSyncedAt: string | null;
  syncState: SyncState;
  sourceHealth?: IntelSourceHealth[];
  syncNote?: string;
  items: IntelItem[];
}
