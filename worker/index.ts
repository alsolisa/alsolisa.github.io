/**
 * Cloudflare Worker Entry Point — Digital Tools Guide (Atlas 3.0)
 *
 * Implements strict 4-zone isolation:
 * 1. Public Zone: read-only static site + rate-limited plain-text `/api/deal-feedback` + anonymous `/api/t`.
 * 2. Publish Zone: `/api/publish/intel-feed` gated by `X-DTG-Publish-Token` (constant-time check).
 * 3. Admin Zone: `/admin` & `/api/admin/*` strictly gated by server-verified HMAC-SHA256 HttpOnly cookie
 *    (+ optional 2FA TOTP), returning 401/403 with zero data leak when unauthenticated.
 * 4. Threat Edge Layer: single-strike 403 block ONLY for high-confidence exploit/scanner traps,
 *    with zero false positives on normal browsing, price checking, downloads, speedtests, or shared NAT.
 */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import {
  clearAdminSessionCookie,
  computeDailyAnonymousHash,
  computePercentile,
  createAdminSessionCookie,
  detectHighConfidenceThreat,
  getShanghaiDateString,
  isKnownBot,
  logAdminAudit,
  logSecurityBlock,
  timingSafeEqual,
  verifyAdminPassword,
  verifyAdminSession,
  verifySameOriginCsrf,
  verifyTotpIfConfigured,
  withSecurityHeaders,
  type WorkerEnv,
} from "./security";
import { renderAdminDashboardHtml, renderAdminLoginHtml } from "./admin-console";

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

const ALLOWED_DEAL_TAGS = new Set(["还能用", "已失效", "已领到"]);
const FORBIDDEN_FEEDBACK_PATTERN = /(https?:\/\/|www\.|<[^>]+>|!\[[^\]]*\]|\[[^\]]+\]\([^)]+\)|[\u0000-\u001F\u007F])/i;
const ALLOWED_TELEMETRY_EVENTS = new Set([
  "page_view",
  "section_view",
  "active_time",
  "outbound_click",
  "download_click",
  "package_view",
  "ranking_expand",
  "intel_search",
  "speedtest_start",
  "speedtest_complete",
  "feedback_submit",
]);

const SENSITIVE_TEXT_PATTERN = /(?:sk-(?:proj-)?[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9_]{20,}|BEGIN (?:RSA |EC )?PRIVATE KEY|javascript:|data:text\/html|<\s*script\b)/i;

// Lightweight isolate-local sliding window rate limiter (supplements Cloudflare WAF edge limits)
const rateWindows = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(bucketKey: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const current = rateWindows.get(bucketKey);
  if (!current || current.resetAt <= now) {
    rateWindows.set(bucketKey, { count: 1, resetAt: now + windowMs });
    if (rateWindows.size > 4000) {
      for (const [k, v] of rateWindows) {
        if (v.resetAt <= now) rateWindows.delete(k);
      }
    }
    return true;
  }
  if (current.count >= maxRequests) return false;
  current.count += 1;
  return true;
}

const ALLOWED_PUBLIC_CORS_ORIGINS = new Set([
  "https://alsolisa.github.io",
  "http://localhost:3000",
  "http://localhost:3030",
]);

function getPublicCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin");
  if (!origin || !ALLOWED_PUBLIC_CORS_ORIGINS.has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function classifyChannel(pathname: string): string {
  const clean = pathname.replace(/^\/digital-tools-guide/, "") || "/";
  if (clean === "/") return "home";
  const seg = clean.split("/").filter(Boolean)[0] || "other";
  if (["nodes", "speedtest", "benchmarks", "subscriptions", "resources", "oracle", "muse", "intel", "apps", "downloads"].includes(seg)) {
    return seg;
  }
  return "other";
}

function sanitizeTelemetryPath(raw: string): string {
  const trimmed = raw.trim().slice(0, 120);
  const pathOnly = trimmed.split("?")[0]?.split("#")[0] || "/";
  const clean = pathOnly.replace(/^\/digital-tools-guide/, "") || "/";
  return clean.startsWith("/") ? clean : "/";
}

function parseDeviceAndOs(ua: string): { deviceType: string; osFamily: string; browserFamily: string } {
  const deviceType = /ipad|tablet/i.test(ua) ? "tablet" : /mobile|android|iphone/i.test(ua) ? "mobile" : "desktop";
  const osFamily = /windows/i.test(ua)
    ? "Windows"
    : /mac os x|macintosh/i.test(ua) && !/iphone|ipad/i.test(ua)
      ? "macOS"
      : /iphone|ipad|ios/i.test(ua)
        ? "iOS"
        : /android/i.test(ua)
          ? "Android"
          : /linux/i.test(ua)
            ? "Linux"
            : "Other";
  const browserFamily = /edg\//i.test(ua)
    ? "Edge"
    : /chrome\//i.test(ua) && !/edg\//i.test(ua)
      ? "Chrome"
      : /safari\//i.test(ua) && !/chrome\//i.test(ua)
        ? "Safari"
        : /firefox\//i.test(ua)
          ? "Firefox"
          : "Other";
  return { deviceType, osFamily, browserFamily };
}

function classifySourceChannel(referrerDomain: string, utmSource: string): string {
  if (utmSource) return "campaign";
  if (!referrerDomain || referrerDomain === "direct") return "direct";
  if (/(google\.|bing\.|baidu\.|duckduckgo\.|sogou\.|so\.com|yandex\.)/i.test(referrerDomain)) return "search";
  if (/(x\.com|twitter\.com|t\.co|youtube\.com|youtu\.be|bilibili\.com|zhihu\.com|xiaohongshu\.com|reddit\.com|t\.me|github\.com)/i.test(referrerDomain)) {
    return "social";
  }
  return "referral";
}

/* ── 1. Public Deal Short-Feedback Endpoint ── */
async function handleDealFeedback(request: Request, env: WorkerEnv): Promise<Response> {
  if (request.method === "GET") {
    const itemId = new URL(request.url).searchParams.get("itemId")?.trim() || "";
    if (!itemId || !/^[a-z0-9_-]{3,80}$/i.test(itemId)) {
      return Response.json({ error: "invalid itemId" }, { status: 400 });
    }
    if (!env.DB) {
      return Response.json({ mode: "static-fallback", itemId, votes: { stillWorks: 0, expired: 0, claimed: 0 }, notes: [] });
    }
    const { results } = await env.DB
      .prepare("SELECT id, tag, body, created_at FROM deal_feedback WHERE item_id = ?1 AND status = 'visible' ORDER BY id DESC LIMIT 20")
      .bind(itemId)
      .all();
    return Response.json({ mode: "d1", itemId, notes: results || [] });
  }

  if (request.method === "POST") {
    const contentLength = Number(request.headers.get("content-length") || "0");
    if (contentLength > 2048) {
      return Response.json({ error: "请求体过大" }, { status: 413 });
    }
    const sessionHash = await computeDailyAnonymousHash(request, env, "feedback");
    if (!checkRateLimit(`fb:${sessionHash}`, 6, 60_000)) {
      return Response.json({ error: "提交过于频繁，请稍后再试" }, { status: 429 });
    }

    let payload: { itemId?: string; tag?: string; text?: string };
    try {
      payload = (await request.json()) as { itemId?: string; tag?: string; text?: string };
    } catch {
      return Response.json({ error: "JSON 格式无效" }, { status: 400 });
    }

    const itemId = (payload.itemId || "").trim();
    const tag = (payload.tag || "").trim();
    const text = (payload.text || "").trim().replace(/\s+/g, " ");

    if (!/^[a-z0-9_-]{3,80}$/i.test(itemId)) {
      return Response.json({ error: "无效条目 ID" }, { status: 400 });
    }
    if (!ALLOWED_DEAL_TAGS.has(tag)) {
      return Response.json({ error: "不支持的状态标签" }, { status: 400 });
    }
    if (text && (text.length < 4 || text.length > 140)) {
      return Response.json({ error: "短反馈需在 4 到 140 字之间" }, { status: 400 });
    }
    if (text && FORBIDDEN_FEEDBACK_PATTERN.test(text)) {
      return Response.json({ error: "短反馈只允许纯文字，不能放网址、图片、控制字符、HTML 或 Markdown" }, { status: 400 });
    }

    if (!env.DB) {
      return Response.json({ ok: true, mode: "static-preview", note: "绑定 D1 数据库后将写入全站反馈库" }, { status: 202 });
    }

    // Prevent identical spam floods from same daily session hash
    if (text) {
      const dup = await env.DB.prepare(
        "SELECT id FROM deal_feedback WHERE item_id = ?1 AND session_hash = ?2 AND body = ?3 LIMIT 1",
      )
        .bind(itemId, sessionHash, text)
        .first();
      if (dup) {
        return Response.json({ error: "相同内容无需重复提交" }, { status: 409 });
      }
    }

    await env.DB.prepare(
      "INSERT INTO deal_feedback (item_id, tag, body, status, session_hash, report_count, created_at) VALUES (?1, ?2, ?3, 'visible', ?4, 0, ?5)",
    )
      .bind(itemId, tag, text, sessionHash, new Date().toISOString())
      .run();
    return Response.json({ ok: true, mode: "d1" }, { status: 201 });
  }

  return Response.json({ error: "Method Not Allowed" }, { status: 405 });
}

/* ── 2. Public Anonymous Telemetry Collector (`POST /api/t`) ── */
async function handleTelemetryCollect(request: Request, env: WorkerEnv): Promise<Response> {
  if (request.method !== "POST") {
    return Response.json({ error: "Method Not Allowed" }, { status: 405 });
  }
  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > 2048) {
    return Response.json({ error: "payload too large" }, { status: 413 });
  }
  const ua = request.headers.get("user-agent") || "";
  if (isKnownBot(ua)) {
    return new Response(null, { status: 204 });
  }

  let body: {
    event?: string;
    path?: string;
    sessionId?: string;
    sectionId?: string;
    targetRef?: string;
    activeSeconds?: number;
    referrerDomain?: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    isReturnEstimate?: boolean;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }

  const eventType = (body.event || "").trim();
  if (!ALLOWED_TELEMETRY_EVENTS.has(eventType)) {
    return Response.json({ error: "unsupported event" }, { status: 400 });
  }

  const path = sanitizeTelemetryPath(body.path || "/");
  // Never track internal admin paths in public telemetry
  if (path.startsWith("/admin") || path.startsWith("/api")) {
    return new Response(null, { status: 204 });
  }

  const dailyVisitorHash = await computeDailyAnonymousHash(request, env, "analytics");
  if (!checkRateLimit(`t:${dailyVisitorHash}`, 90, 60_000)) {
    return new Response(null, { status: 204 });
  }

  const sessionId = (body.sessionId || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || dailyVisitorHash.slice(0, 16);
  const sectionId = body.sectionId ? body.sectionId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) : null;
  // Strip sensitive patterns from optional targetRef (e.g., search keywords or outbound hosts)
  const rawTarget = (body.targetRef || "").trim().slice(0, 80);
  const targetRef = rawTarget && !SENSITIVE_TEXT_PATTERN.test(rawTarget) ? rawTarget : null;
  const activeSeconds =
    typeof body.activeSeconds === "number" && Number.isFinite(body.activeSeconds)
      ? Math.max(0, Math.min(3600, Math.round(body.activeSeconds)))
      : null;
  const referrerDomain = (body.referrerDomain || "direct").replace(/[^a-zA-Z0-9.-]/g, "").slice(0, 80) || "direct";
  const utmSource = (body.utmSource || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40) || null;
  const utmMedium = (body.utmMedium || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40) || null;
  const utmCampaign = (body.utmCampaign || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 60) || null;
  const sourceChannel = classifySourceChannel(referrerDomain, utmSource || "");
  const { deviceType, osFamily, browserFamily } = parseDeviceAndOs(ua);
  const cf = (request as Request & { cf?: { country?: string; region?: string } }).cf;
  const coarseRegion = cf?.country ? (cf.region ? `${cf.country}-${cf.region}`.slice(0, 40) : cf.country.slice(0, 16)) : "unknown";

  if (env.DB) {
    try {
      await env.DB.prepare(
        `INSERT INTO analytics_events
          (event_date, daily_visitor_hash, session_id, event_type, path, channel, section_id, target_ref,
           active_seconds, referrer_domain, source_channel, utm_source, utm_medium, utm_campaign,
           device_type, os_family, browser_family, coarse_region, is_return_estimate, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20)`,
      )
        .bind(
          getShanghaiDateString(),
          dailyVisitorHash,
          sessionId,
          eventType,
          path,
          classifyChannel(path),
          sectionId,
          targetRef,
          activeSeconds,
          referrerDomain,
          sourceChannel,
          utmSource,
          utmMedium,
          utmCampaign,
          deviceType,
          osFamily,
          browserFamily,
          coarseRegion,
          body.isReturnEstimate ? 1 : 0,
          new Date().toISOString(),
        )
        .run();
    } catch {
      // Telemetry failures MUST NEVER break public site browsing
    }
  }

  return new Response(null, { status: 204 });
}

/* ── 3. Controlled Publish Zone (`POST /api/publish/intel-feed`) ── */
async function handleControlledIntelPublish(request: Request, env: WorkerEnv): Promise<Response> {
  if (request.method !== "POST") {
    return Response.json({ error: "Method Not Allowed" }, { status: 405 });
  }
  const providedToken = request.headers.get("x-dtg-publish-token") || "";
  if (!env.PUBLISH_API_TOKEN || !providedToken || !timingSafeEqual(providedToken, env.PUBLISH_API_TOKEN)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > 256 * 1024) {
    return Response.json({ error: "Payload too large" }, { status: 413 });
  }
  const raw = await request.text();
  if (SENSITIVE_TEXT_PATTERN.test(raw)) {
    return Response.json({ error: "检测到危险脚本或疑似敏感凭据，已拒绝发布" }, { status: 400 });
  }
  let doc: { schemaVersion?: string; feedVersion?: string; items?: { id?: string; category?: string; title?: string; sources?: { url?: string }[] }[] };
  try {
    doc = JSON.parse(raw) as typeof doc;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (doc.schemaVersion !== "2.0" || !doc.feedVersion || !Array.isArray(doc.items)) {
    return Response.json({ error: "feed.json 结构不符合 schemaVersion 2.0" }, { status: 400 });
  }
  for (const item of doc.items) {
    if (!item.id || !item.title || !["deal", "ai-frontier"].includes(item.category || "")) {
      return Response.json({ error: `条目 ${item.id || "(missing)"} 分类或字段不合法` }, { status: 400 });
    }
    for (const src of item.sources || []) {
      if (src.url && !/^https?:\/\//i.test(src.url)) {
        return Response.json({ error: `外链协议不合法：${src.url}` }, { status: 400 });
      }
    }
  }
  if (env.DB) {
    await env.DB.prepare(
      "INSERT OR REPLACE INTO intel_feed_versions (feed_version, payload_json, item_count, published_by, published_at) VALUES (?1, ?2, ?3, 'muse-publish-api', ?4)",
    )
      .bind(doc.feedVersion, raw, doc.items.length, new Date().toISOString())
      .run();
    await logAdminAudit(env, {
      actor: "muse-publish-api",
      action: "publish_intel",
      targetType: "intel_feed",
      targetId: doc.feedVersion,
      afterJson: JSON.stringify({ itemCount: doc.items.length }),
    });
  }
  return Response.json({ ok: true, feedVersion: doc.feedVersion, itemCount: doc.items.length }, { status: 201 });
}

/* ── 4. Admin-Only Zone (`/admin` & `/api/admin/*`) ── */
async function handleAdminRoutes(request: Request, env: WorkerEnv, url: URL): Promise<Response> {
  const noStoreHeaders = {
    "Cache-Control": "no-store, no-cache, must-revalidate",
    "X-Robots-Tag": "noindex, nofollow",
  };
  const isSecure = url.protocol === "https:";

  // Login endpoint
  if (url.pathname === "/api/admin/login") {
    if (request.method !== "POST") return withSecurityHeaders(Response.json({ error: "Method Not Allowed" }, { status: 405 }), noStoreHeaders);
    if (!verifySameOriginCsrf(request)) return withSecurityHeaders(Response.json({ error: "CSRF 校验失败" }, { status: 403 }), noStoreHeaders);

    const loginBucket = await computeDailyAnonymousHash(request, env, "admin-login");
    if (!checkRateLimit(`admin-login:${loginBucket}`, 5, 15 * 60_000)) {
      return withSecurityHeaders(Response.json({ error: "尝试次数过多，请 15 分钟后再试" }, { status: 429 }), noStoreHeaders);
    }

    if (!env.ADMIN_USERNAME || !env.ADMIN_PASSWORD_HASH || !env.ADMIN_SESSION_SECRET) {
      return withSecurityHeaders(Response.json({ error: "服务端尚未配置管理员认证密钥" }, { status: 503 }), noStoreHeaders);
    }

    let body: { username?: string; password?: string; totp?: string };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return withSecurityHeaders(Response.json({ error: "请求格式错误" }, { status: 400 }), noStoreHeaders);
    }

    const userOk = timingSafeEqual((body.username || "").trim(), env.ADMIN_USERNAME);
    const passOk = await verifyAdminPassword(body.password || "", env.ADMIN_PASSWORD_HASH);
    const totpOk = await verifyTotpIfConfigured(body.totp || "", env);

    if (!userOk || !passOk || !totpOk) {
      await logAdminAudit(env, { actor: (body.username || "unknown").slice(0, 32), action: "login_fail", targetType: "admin_session" });
      return withSecurityHeaders(Response.json({ error: "账号、密码或动态口令不正确" }, { status: 401 }), noStoreHeaders);
    }

    const setCookie = await createAdminSessionCookie(env.ADMIN_USERNAME, env, isSecure);
    await logAdminAudit(env, { actor: env.ADMIN_USERNAME, action: "login_ok", targetType: "admin_session" });
    return withSecurityHeaders(
      Response.json({ ok: true }, { status: 200, headers: { "Set-Cookie": setCookie } }),
      noStoreHeaders,
    );
  }

  // Logout endpoint
  if (url.pathname === "/api/admin/logout") {
    if (request.method !== "POST") return withSecurityHeaders(Response.json({ error: "Method Not Allowed" }, { status: 405 }), noStoreHeaders);
    if (!verifySameOriginCsrf(request)) return withSecurityHeaders(Response.json({ error: "CSRF 校验失败" }, { status: 403 }), noStoreHeaders);
    return withSecurityHeaders(
      Response.json({ ok: true }, { status: 200, headers: { "Set-Cookie": clearAdminSessionCookie(isSecure) } }),
      noStoreHeaders,
    );
  }

  // Verify admin session for `/admin` page and ALL `/api/admin/*` endpoints
  const session = await verifyAdminSession(request, env);

  if (url.pathname === "/admin" || url.pathname === "/admin/") {
    if (!session.ok || !session.actor) {
      return withSecurityHeaders(
        new Response(renderAdminLoginHtml(Boolean(env.ADMIN_TOTP_SECRET)), {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }),
        noStoreHeaders,
      );
    }
    return withSecurityHeaders(
      new Response(renderAdminDashboardHtml(session.actor), {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
      noStoreHeaders,
    );
  }

  // All remaining `/api/admin/*` endpoints STRICTLY require verified admin session (401 otherwise)
  if (!session.ok || !session.actor) {
    return withSecurityHeaders(Response.json({ error: "Unauthorized" }, { status: 401 }), noStoreHeaders);
  }

  if (request.method !== "GET" && !verifySameOriginCsrf(request)) {
    return withSecurityHeaders(Response.json({ error: "CSRF 校验失败" }, { status: 403 }), noStoreHeaders);
  }

  // Admin Stats API (Median P50 / P75 active time, daily rotating UV estimate)
  if (url.pathname === "/api/admin/stats") {
    const days = Math.max(1, Math.min(90, Number(url.searchParams.get("days") || "7") || 7));
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - (days - 1));
    const sinceDate = getShanghaiDateString(startDate);

    if (!env.DB) {
      return withSecurityHeaders(
        Response.json({
          mode: "d1-unbound",
          sinceDate,
          overview: { uniqueVisitorsEstimate: 0, sessionsEstimate: 0, pageViews: 0, medianActiveSeconds: 0, p75ActiveSeconds: 0 },
          pages: [],
          sources: [],
          devices: [],
          regions: [],
        }),
        noStoreHeaders,
      );
    }

    const { results } = await env.DB.prepare(
      `SELECT daily_visitor_hash, session_id, event_type, path, active_seconds, source_channel, device_type, coarse_region
       FROM analytics_events
       WHERE event_date >= ?1
       LIMIT 50000`,
    )
      .bind(sinceDate)
      .all<{
        daily_visitor_hash: string;
        session_id: string;
        event_type: string;
        path: string;
        active_seconds: number | null;
        source_channel: string | null;
        device_type: string | null;
        coarse_region: string | null;
      }>();

    const rows = results || [];
    const uvSet = new Set<string>();
    const sessionSet = new Set<string>();
    const allActive: number[] = [];
    const pageMap = new Map<string, { uv: Set<string>; pv: number; clicks: number; active: number[] }>();
    const sourceCounts = new Map<string, number>();
    const deviceCounts = new Map<string, number>();
    const regionCounts = new Map<string, number>();

    let pageViews = 0;
    for (const r of rows) {
      uvSet.add(r.daily_visitor_hash);
      sessionSet.add(r.session_id);
      let entry = pageMap.get(r.path);
      if (!entry) {
        entry = { uv: new Set(), pv: 0, clicks: 0, active: [] };
        pageMap.set(r.path, entry);
      }
      entry.uv.add(r.daily_visitor_hash);
      if (r.event_type === "page_view") {
        pageViews += 1;
        entry.pv += 1;
        const src = r.source_channel || "direct";
        sourceCounts.set(src, (sourceCounts.get(src) || 0) + 1);
        const dev = r.device_type || "desktop";
        deviceCounts.set(dev, (deviceCounts.get(dev) || 0) + 1);
        const reg = r.coarse_region || "unknown";
        regionCounts.set(reg, (regionCounts.get(reg) || 0) + 1);
      } else if (r.event_type === "active_time" && typeof r.active_seconds === "number" && r.active_seconds > 0) {
        allActive.push(r.active_seconds);
        entry.active.push(r.active_seconds);
      } else if (r.event_type === "outbound_click" || r.event_type === "download_click") {
        entry.clicks += 1;
      }
    }

    allActive.sort((a, b) => a - b);
    const pages = Array.from(pageMap.entries())
      .map(([path, data]) => {
        data.active.sort((a, b) => a - b);
        return {
          path,
          uv: data.uv.size,
          pv: data.pv,
          medianSeconds: computePercentile(data.active, 50),
          clicks: data.clicks,
        };
      })
      .sort((a, b) => b.pv - a.pv)
      .slice(0, 30);

    const toSortedList = (m: Map<string, number>) =>
      Array.from(m.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 12);

    return withSecurityHeaders(
      Response.json({
        mode: "d1",
        sinceDate,
        overview: {
          uniqueVisitorsEstimate: uvSet.size,
          sessionsEstimate: sessionSet.size,
          pageViews,
          medianActiveSeconds: computePercentile(allActive, 50),
          p75ActiveSeconds: computePercentile(allActive, 75),
        },
        pages,
        sources: toSortedList(sourceCounts),
        devices: toSortedList(deviceCounts),
        regions: toSortedList(regionCounts),
      }),
      noStoreHeaders,
    );
  }

  // Admin Security Blocks List & One-Click Unblock
  if (url.pathname === "/api/admin/security") {
    if (request.method === "GET") {
      if (!env.DB) return withSecurityHeaders(Response.json({ mode: "d1-unbound", blocks: [] }), noStoreHeaders);
      const { results } = await env.DB.prepare(
        "SELECT id, rule_id, confidence, action, path, anonymized_source, reason_summary, is_active, appeal_status, created_at FROM security_block_events ORDER BY id DESC LIMIT 50",
      ).all();
      return withSecurityHeaders(Response.json({ mode: "d1", blocks: results || [] }), noStoreHeaders);
    }
    if (request.method === "POST") {
      let body: { action?: string; id?: number };
      try {
        body = (await request.json()) as typeof body;
      } catch {
        return withSecurityHeaders(Response.json({ error: "Invalid JSON" }, { status: 400 }), noStoreHeaders);
      }
      if (body.action === "unblock" && typeof body.id === "number" && env.DB) {
        await env.DB.prepare(
          "UPDATE security_block_events SET is_active = 0, appeal_status = 'unblocked', reviewed_by = ?1, updated_at = ?2 WHERE id = ?3",
        )
          .bind(session.actor, new Date().toISOString(), body.id)
          .run();
        await logAdminAudit(env, {
          actor: session.actor,
          action: "unblock_security",
          targetType: "security_block_event",
          targetId: String(body.id),
        });
      }
      return withSecurityHeaders(Response.json({ ok: true }), noStoreHeaders);
    }
    return withSecurityHeaders(Response.json({ error: "Method Not Allowed" }, { status: 405 }), noStoreHeaders);
  }

  // Admin Deal Feedback Moderation
  if (url.pathname === "/api/admin/feedback") {
    if (request.method === "POST") {
      let body: { id?: number; status?: "visible" | "hidden" };
      try {
        body = (await request.json()) as typeof body;
      } catch {
        return withSecurityHeaders(Response.json({ error: "Invalid JSON" }, { status: 400 }), noStoreHeaders);
      }
      if (typeof body.id === "number" && (body.status === "visible" || body.status === "hidden") && env.DB) {
        await env.DB.prepare("UPDATE deal_feedback SET status = ?1 WHERE id = ?2").bind(body.status, body.id).run();
        await logAdminAudit(env, {
          actor: session.actor,
          action: body.status === "hidden" ? "hide_feedback" : "restore_feedback",
          targetType: "deal_feedback",
          targetId: String(body.id),
        });
      }
      return withSecurityHeaders(Response.json({ ok: true }), noStoreHeaders);
    }
    return withSecurityHeaders(Response.json({ error: "Method Not Allowed" }, { status: 405 }), noStoreHeaders);
  }

  // Admin Audit Logs
  if (url.pathname === "/api/admin/audit") {
    if (!env.DB) return withSecurityHeaders(Response.json({ mode: "d1-unbound", logs: [] }), noStoreHeaders);
    const { results } = await env.DB.prepare(
      "SELECT id, actor, action, target_type, target_id, created_at FROM admin_audit_logs ORDER BY id DESC LIMIT 50",
    ).all();
    return withSecurityHeaders(Response.json({ mode: "d1", logs: results || [] }), noStoreHeaders);
  }

  return withSecurityHeaders(Response.json({ error: "Not Found" }, { status: 404 }), noStoreHeaders);
}

export async function handleBackendApiOrAdmin(
  request: Request,
  env: WorkerEnv,
  ctx: ExecutionContext,
): Promise<Response | null> {
  const url = new URL(request.url);

  // 1. Authorized internal sync / health check bypass (constant-time token check)
  const syncHeader = request.headers.get("x-dtg-sync-token") || "";
  const isAuthorizedInternal = Boolean(
    env.INTERNAL_SYNC_TOKEN && syncHeader && timingSafeEqual(syncHeader, env.INTERNAL_SYNC_TOKEN),
  );

  // 2. High-confidence single-strike threat blocking (NEVER blocks normal browsing/refreshes/NAT)
  if (!isAuthorizedInternal) {
    const threat = detectHighConfidenceThreat(url);
    if (threat.blocked) {
      const anonSource = await computeDailyAnonymousHash(request, env, "security");
      ctx.waitUntil(
        logSecurityBlock(env, {
          ruleId: threat.ruleId || "high-confidence-threat",
          confidence: "high",
          action: "block",
          path: url.pathname,
          anonymizedSource: anonSource,
          reasonSummary: threat.reason || "高置信度恶意请求",
        }),
      );
      return withSecurityHeaders(
        new Response(
          `请求已拦截（规则：${threat.ruleId || "high-confidence-threat"}，时间：${new Date().toISOString()}）。如确属误判，请记录时间与规则编号并通过站点公开反馈页申诉解封。`,
          {
            status: 403,
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "X-DTG-Block-Rule": threat.ruleId || "high-confidence-threat",
            },
          },
        ),
      );
    }
  }

  // 3. Admin Zone (`/admin` & `/api/admin/*`) — isolated & strictly server-authenticated
  if (url.pathname === "/admin" || url.pathname === "/admin/" || url.pathname.startsWith("/api/admin/")) {
    return handleAdminRoutes(request, env, url);
  }

  // 4. Controlled Publish Zone (`/api/publish/intel-feed`)
  if (url.pathname === "/api/publish/intel-feed") {
    return withSecurityHeaders(await handleControlledIntelPublish(request, env), { "Cache-Control": "no-store" });
  }

  // 5. Public Anonymous Telemetry Collector (`/api/t`) with strict Origin CORS
  if (url.pathname === "/api/t") {
    const cors = getPublicCorsHeaders(request);
    if (request.method === "OPTIONS") {
      return withSecurityHeaders(new Response(null, { status: 204 }), { ...cors, "Cache-Control": "no-store" });
    }
    return withSecurityHeaders(await handleTelemetryCollect(request, env), { ...cors, "Cache-Control": "no-store" });
  }

  // 6. Public Deal Short-Feedback API (`/api/deal-feedback`) with strict Origin CORS
  if (url.pathname === "/api/deal-feedback") {
    const cors = getPublicCorsHeaders(request);
    if (request.method === "OPTIONS") {
      return withSecurityHeaders(new Response(null, { status: 204 }), { ...cors, "Cache-Control": "no-store" });
    }
    return withSecurityHeaders(await handleDealFeedback(request, env), { ...cors, "Cache-Control": "no-store" });
  }

  // 7. Health endpoint
  if (url.pathname === "/healthz") {
    return withSecurityHeaders(Response.json({ ok: true, service: "dtg-admin-backend" }), { "Cache-Control": "no-store" });
  }

  return null;
}

const worker = {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionContext): Promise<Response> {
    const handled = await handleBackendApiOrAdmin(request, env, ctx);
    if (handled) return handled;

    const url = new URL(request.url);

    // 8. Image optimization
    if (url.pathname === "/_vinext/image" && env.IMAGES) {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      const imgRes = await handleImageOptimization(
        request,
        {
          fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
          transformImage: async (body, { width, format, quality }) => {
            const result = await env.IMAGES!.input(body)
              .transform(width > 0 ? { width } : {})
              .output({ format, quality });
            return result.response();
          },
        },
        allowedWidths,
      );
      return withSecurityHeaders(imgRes);
    }

    // 9. Public site rendering via Vinext / Next.js App Router
    const appResponse = await handler.fetch(request);
    return withSecurityHeaders(appResponse);
  },
};

export default worker;
