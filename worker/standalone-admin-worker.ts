/**
 * Standalone Lightweight Cloudflare Worker — Private Admin Console & Backend APIs
 *
 * Deployed independently to Cloudflare Workers Free Tier + D1 (`wrangler.admin.jsonc`)
 * without bundling the full Next.js/Vinext SSR runtime (~18 KB bundle).
 *
 * Routes:
 * - `/admin` & `/api/admin/*`: Server-authenticated admin-only analytics, security & audit console
 *   with PBKDF2-SHA256 password verification, RFC 6238 TOTP 2FA (+ anti-replay & recovery codes),
 *   D1 global brute-force lockout, __Host- cookie prefix, server-side session revocation, and per-request CSP nonces.
 * - `/api/t`: CORS-enabled anonymous telemetry collector for `https://alsolisa.github.io/`
 * - `/healthz`: Health probe
 * - Any other path (e.g. `/`): redirects cleanly to the public short site `https://alsolisa.github.io/`
 */
import {
  API_STRICT_CSP,
  buildAdminHtmlCsp,
  checkGlobalLoginLockout,
  clearAllAdminSessionCookies,
  clearGlobalLoginFailures,
  computeDailyAnonymousHash,
  consumeSecondFactor,
  createAdminSessionCookie,
  enforceSecurityBlock,
  generateCspNonce,
  getShanghaiDateString,
  isKnownBot,
  jsonBodyErrorResponse,
  logAdminAudit,
  readJsonObject,
  recordGlobalLoginFailure,
  revokeAdminSession,
  revokeAllAdminSessions,
  sha256Hex,
  timingSafeEqual,
  verifyAdminPassword,
  verifyAdminSession,
  verifyJsonContentType,
  verifySameOriginCsrf,
  verifySecondFactor,
  withSecurityHeaders,
  type WorkerEnv,
} from "./security";
import { renderAdminDashboardHtml, renderAdminLoginHtml } from "./admin-console";
import mirrors from "../data/local-mirrors.json";
import { readAnalytics, summarizeAnalytics } from "./analytics";

const PUBLIC_SITE_URL = "https://alsolisa.github.io/";
const ALLOWED_HTTP_METHODS = new Set(["GET", "HEAD", "POST", "OPTIONS"]);
const ALLOWED_PUBLIC_CORS_ORIGINS = new Set([
  "https://alsolisa.github.io",
  "http://localhost:3000",
  "http://localhost:3030",
]);
const ALLOWED_TELEMETRY_EVENTS = new Set([
  "page_view",
  "section_view",
  "active_time",
  "outbound_click",
  "download_click",
  "package_view",
  "ranking_expand",
  "speedtest_start",
  "speedtest_complete",
]);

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

function getPublicCorsHeaders(request: Request, env: WorkerEnv): Record<string, string> {
  const origin = request.headers.get("origin");
  if (!origin || (!ALLOWED_PUBLIC_CORS_ORIGINS.has(origin) && origin !== env.PUBLIC_SITE_ORIGIN && origin !== new URL(request.url).origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Cross-Origin-Resource-Policy": "cross-origin",
    Vary: "Origin",
  };
}

function classifyChannel(pathname: string): string {
  const clean = pathname.replace(/^\/digital-tools-guide/, "") || "/";
  if (clean === "/") return "home";
  const seg = clean.split("/").filter(Boolean)[0] || "other";
  if (["nodes", "speedtest", "benchmarks", "subscriptions", "resources", "oracle", "apps", "downloads"].includes(seg)) {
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

async function handleTelemetryCollect(request: Request, env: WorkerEnv): Promise<Response> {
  if (request.method !== "POST") return Response.json({ error: "Method Not Allowed" }, { status: 405 });
  const userAgent = request.headers.get("user-agent") || "";
  if (isKnownBot(userAgent)) return new Response(null, { status: 204 });
  let body: Record<string, unknown>;
  try {
    body = await readJsonObject(request, 2048);
  } catch (error) {
    return jsonBodyErrorResponse(error);
  }
  const event = typeof body.event === "string" ? body.event : "";
  if (!ALLOWED_TELEMETRY_EVENTS.has(event)) return Response.json({ error: "unsupported event" }, { status: 400 });
  const path = sanitizeTelemetryPath(typeof body.path === "string" ? body.path : "/");
  if (path.startsWith("/admin") || path.startsWith("/api")) return new Response(null, { status: 204 });
  const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  const visitor = typeof body.visitorId === "string" && uuid.test(body.visitorId) ? body.visitorId : "";
  const tab = typeof body.sessionId === "string" && uuid.test(body.sessionId) ? body.sessionId : "";
  const secret = env.ANALYTICS_DAILY_SALT_SECRET || env.ADMIN_SESSION_SECRET;
  if (!visitor || !tab || !secret || !env.DB) return new Response(null, { status: 204 });
  const sourceLimit = await computeDailyAnonymousHash(request, env, "analytics-rate");
  if (!checkRateLimit("t:" + sourceLimit, 120, 60_000)) return new Response(null, { status: 204 });
  const day = getShanghaiDateString();
  const dailyVisitorHash = await sha256Hex(secret + "|" + day + "|visitor|" + visitor);
  const sessionId = await sha256Hex(secret + "|" + day + "|session|" + tab);
  const publicLabel = (value: unknown, size: number) => typeof value === "string" ? value.replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, size) || null : null;
  const target = event === "outbound_click" || event === "download_click" ? publicLabel(body.targetRef, 80) : null;
  const activeSeconds = event === "active_time" && typeof body.activeSeconds === "number" && Number.isFinite(body.activeSeconds)
    ? Math.max(0, Math.min(3600, Math.round(body.activeSeconds))) : null;
  const referrer = publicLabel(body.referrerDomain, 80) || "direct";
  const utmSource = publicLabel(body.utmSource, 40);
  const utmMedium = publicLabel(body.utmMedium, 40);
  const utmCampaign = publicLabel(body.utmCampaign, 60);
  const sourceChannel = classifySourceChannel(referrer, utmSource || "");
  const { deviceType, osFamily, browserFamily } = parseDeviceAndOs(userAgent);
  const cf = (request as Request & { cf?: { country?: string; region?: string } }).cf;
  const region = cf?.country ? [cf.country, cf.region].filter(Boolean).join("-").slice(0, 40) : "unknown";
  try {
    await env.DB.prepare(
      "INSERT INTO analytics_events (event_date, daily_visitor_hash, session_id, event_type, path, channel, section_id, target_ref, active_seconds, referrer_domain, source_channel, utm_source, utm_medium, utm_campaign, device_type, os_family, browser_family, coarse_region, is_return_estimate, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20)",
    ).bind(day, dailyVisitorHash, sessionId, event, path, classifyChannel(path), publicLabel(body.sectionId, 48), target,
      activeSeconds, referrer, sourceChannel, utmSource, utmMedium, utmCampaign, deviceType, osFamily, browserFamily,
      region, body.isReturnEstimate === true ? 1 : 0, new Date().toISOString()).run();
  } catch {
    return Response.json({ error: "统计暂时无法保存" }, { status: 503 });
  }
  return new Response(null, { status: 204 });
}

function buildCookieClearResponse(isSecure: boolean, extraHeaders: Record<string, string>): Response {
  const headers = new Headers({ "Content-Type": "application/json; charset=utf-8" });
  for (const cookie of clearAllAdminSessionCookies(isSecure)) {
    headers.append("Set-Cookie", cookie);
  }
  return withSecurityHeaders(new Response(JSON.stringify({ ok: true }), { status: 200, headers }), extraHeaders);
}

async function handleAdminRoutes(request: Request, env: WorkerEnv, url: URL): Promise<Response> {
  const adminApiHeaders: Record<string, string> = {
    "Cache-Control": "no-store, no-cache, must-revalidate",
    Pragma: "no-cache",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": API_STRICT_CSP,
  };
  const isSecure = url.protocol === "https:";

  if (url.pathname === "/api/admin/login") {
    if (request.method !== "POST") return withSecurityHeaders(Response.json({ error: "Method Not Allowed" }, { status: 405 }), adminApiHeaders);
    if (!verifySameOriginCsrf(request)) return withSecurityHeaders(Response.json({ error: "CSRF 校验失败" }, { status: 403 }), adminApiHeaders);
    if (!verifyJsonContentType(request)) return withSecurityHeaders(Response.json({ error: "仅接受 JSON 请求" }, { status: 415 }), adminApiHeaders);

    const loginBucket = await computeDailyAnonymousHash(request, env, "admin-login");
    const globalLock = await checkGlobalLoginLockout(env, loginBucket);
    if (!globalLock.allowed) {
      return withSecurityHeaders(
        Response.json(
          { error: "尝试次数过多，已触发全局临时锁定，请稍后再试" },
          { status: 429, headers: { "Retry-After": String(globalLock.retryAfterSeconds ?? 900) } },
        ),
        adminApiHeaders,
      );
    }
    if (!checkRateLimit(`admin-login:${loginBucket}`, 5, 15 * 60_000)) {
      return withSecurityHeaders(
        Response.json({ error: "尝试次数过多，请 15 分钟后再试" }, { status: 429, headers: { "Retry-After": "900" } }),
        adminApiHeaders,
      );
    }

    if (!env.ADMIN_USERNAME || !env.ADMIN_PASSWORD_HASH || !env.ADMIN_SESSION_SECRET || (env.ADMIN_REQUIRE_TOTP === "true" && !env.ADMIN_TOTP_SECRET)) {
      return withSecurityHeaders(Response.json({ error: "服务端尚未配置管理员认证密钥" }, { status: 503 }), adminApiHeaders);
    }

    let body: Record<string, unknown>;
    try { body = await readJsonObject(request, 2048); }
    catch (error) { return withSecurityHeaders(jsonBodyErrorResponse(error), adminApiHeaders); }
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const totp = typeof body.totp === "string" ? body.totp : "";

    // Always evaluate password + second factor without short-circuiting to avoid timing oracles
    const userOk = timingSafeEqual(username, env.ADMIN_USERNAME);
    const passOk = await verifyAdminPassword(password, env.ADMIN_PASSWORD_HASH);
    const secondFactor = await verifySecondFactor(totp, env);
    if (!userOk || !passOk || !secondFactor.ok) {
      await recordGlobalLoginFailure(env, loginBucket);
      await logAdminAudit(env, {
        actor: "anonymous",
        action: secondFactor.replayRejected ? "login_totp_replay" : "login_fail",
        targetType: "admin_session",
      });
      return withSecurityHeaders(Response.json({ error: "账号、密码或动态口令不正确" }, { status: 401 }), adminApiHeaders);
    }

    const consumed = await consumeSecondFactor(secondFactor, env);
    if (!consumed) {
      await recordGlobalLoginFailure(env, loginBucket);
      await logAdminAudit(env, { actor: "anonymous", action: "login_totp_replay", targetType: "admin_session" });
      return withSecurityHeaders(Response.json({ error: "动态口令已被使用，请等待下一组 6 位码" }, { status: 401 }), adminApiHeaders);
    }

    await clearGlobalLoginFailures(env, loginBucket);
    const setCookie = await createAdminSessionCookie(env.ADMIN_USERNAME, env, isSecure);
    await logAdminAudit(env, {
      actor: env.ADMIN_USERNAME,
      action: secondFactor.recoveryCodeId !== undefined ? "login_recovery_code" : "login_ok",
      targetType: "admin_session",
    });
    return withSecurityHeaders(
      Response.json({ ok: true }, { status: 200, headers: { "Set-Cookie": setCookie } }),
      adminApiHeaders,
    );
  }

  if (url.pathname === "/api/admin/logout") {
    if (request.method !== "POST") return withSecurityHeaders(Response.json({ error: "Method Not Allowed" }, { status: 405 }), adminApiHeaders);
    if (!verifySameOriginCsrf(request)) return withSecurityHeaders(Response.json({ error: "CSRF 校验失败" }, { status: 403 }), adminApiHeaders);
    const session = await verifyAdminSession(request, env);
    if (session.ok && session.jti) {
      await revokeAdminSession(env, session.jti, session.exp);
      await logAdminAudit(env, { actor: session.actor || "admin", action: "logout", targetType: "admin_session" });
    }
    return buildCookieClearResponse(isSecure, adminApiHeaders);
  }

  const session = await verifyAdminSession(request, env);

  if (url.pathname === "/admin" || url.pathname === "/admin/") {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return withSecurityHeaders(Response.json({ error: "Method Not Allowed" }, { status: 405 }), adminApiHeaders);
    }
    const nonce = generateCspNonce();
    const htmlHeaders: Record<string, string> = {
      ...adminApiHeaders,
      "Content-Security-Policy": buildAdminHtmlCsp(nonce),
    };
    if (!session.ok || !session.actor) {
      return withSecurityHeaders(
        new Response(renderAdminLoginHtml(Boolean(env.ADMIN_TOTP_SECRET) || env.ADMIN_REQUIRE_TOTP === "true", nonce), {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }),
        htmlHeaders,
      );
    }
    return withSecurityHeaders(
      new Response(renderAdminDashboardHtml(session.actor, nonce), {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
      htmlHeaders,
    );
  }

  if (!session.ok || !session.actor) {
    return withSecurityHeaders(Response.json({ error: "Unauthorized" }, { status: 401 }), adminApiHeaders);
  }

  if (request.method !== "GET") {
    if (!verifySameOriginCsrf(request)) {
      return withSecurityHeaders(Response.json({ error: "CSRF 校验失败" }, { status: 403 }), adminApiHeaders);
    }
    if (!verifyJsonContentType(request)) {
      return withSecurityHeaders(Response.json({ error: "仅接受 JSON 请求" }, { status: 415 }), adminApiHeaders);
    }
  }

  if (url.pathname === "/api/admin/logout-all") {
    if (request.method !== "POST") return withSecurityHeaders(Response.json({ error: "Method Not Allowed" }, { status: 405 }), adminApiHeaders);
    await revokeAllAdminSessions(env);
    await logAdminAudit(env, { actor: session.actor, action: "revoke_all_sessions", targetType: "admin_session" });
    return buildCookieClearResponse(isSecure, adminApiHeaders);
  }

  if (url.pathname === "/api/admin/stats") {
    if (request.method !== "GET") return withSecurityHeaders(Response.json({ error: "Method Not Allowed" }, { status: 405 }), adminApiHeaders);
    const days = Math.max(1, Math.min(90, Math.trunc(Number(url.searchParams.get("days"))) || 7));
    const sinceDate = getShanghaiDateString(new Date(Date.now() - (days - 1) * 86_400_000));
    if (!env.DB) return withSecurityHeaders(Response.json({ mode: "d1-unbound", sinceDate, ...summarizeAnalytics([]) }), adminApiHeaders);
    try {
      const report = await readAnalytics(env, sinceDate, url.searchParams);
      return withSecurityHeaders(Response.json({ mode: "d1", sinceDate, ...report }), adminApiHeaders);
    } catch {
      return withSecurityHeaders(Response.json({ error: "统计数据暂时不可用" }, { status: 503 }), adminApiHeaders);
    }
  }

  if (url.pathname === "/api/admin/security") {
    if (request.method === "GET") {
      if (!env.DB) return withSecurityHeaders(Response.json({ mode: "d1-unbound", blocks: [] }), adminApiHeaders);
      const { results } = await env.DB.prepare(
        "SELECT id, rule_id, confidence, action, path, anonymized_source, reason_summary, CASE WHEN is_active = 1 AND blocked_until > ?1 THEN 1 ELSE 0 END AS is_active, appeal_status, created_at, blocked_until FROM security_block_events ORDER BY id DESC LIMIT 50",
      ).bind(new Date().toISOString()).all();
      return withSecurityHeaders(Response.json({ mode: "d1", blocks: results || [] }), adminApiHeaders);
    }
    if (request.method === "POST") {
      if (!env.DB) return withSecurityHeaders(Response.json({ error: "安全记录数据库未连接" }, { status: 503 }), adminApiHeaders);
      let body: Record<string, unknown>;
      try { body = await readJsonObject(request, 1024); }
      catch (error) { return withSecurityHeaders(jsonBodyErrorResponse(error), adminApiHeaders); }
      if (body.action === "unblock" && typeof body.id === "number" && Number.isSafeInteger(body.id) && body.id > 0) {
        const result = await env.DB.prepare(
          "UPDATE security_block_events SET is_active = 0, appeal_status = 'unblocked', reviewed_by = ?1, updated_at = ?2 WHERE is_active = 1 AND (id = ?3 OR enforcement_key = (SELECT enforcement_key FROM security_block_events WHERE id = ?3))",
        )
          .bind(session.actor, new Date().toISOString(), body.id)
          .run();
        if (!result.meta.changes) return withSecurityHeaders(Response.json({ error: "这条封禁已解除或不存在" }, { status: 409 }), adminApiHeaders);
        await logAdminAudit(env, {
          actor: session.actor,
          action: "unblock_security",
          targetType: "security_block_event",
          targetId: String(body.id),
        });
        return withSecurityHeaders(Response.json({ ok: true }), adminApiHeaders);
      }
      return withSecurityHeaders(Response.json({ error: "无效的解封操作" }, { status: 400 }), adminApiHeaders);
    }
    return withSecurityHeaders(Response.json({ error: "Method Not Allowed" }, { status: 405 }), adminApiHeaders);
  }

  if (url.pathname === "/api/admin/audit") {
    if (request.method !== "GET") return withSecurityHeaders(Response.json({ error: "Method Not Allowed" }, { status: 405 }), adminApiHeaders);
    if (!env.DB) return withSecurityHeaders(Response.json({ mode: "d1-unbound", logs: [] }), adminApiHeaders);
    const { results } = await env.DB.prepare(
      "SELECT id, actor, action, target_type, target_id, created_at FROM admin_audit_logs ORDER BY id DESC LIMIT 50",
    ).all();
    return withSecurityHeaders(Response.json({ mode: "d1", logs: results || [] }), adminApiHeaders);
  }

  return withSecurityHeaders(Response.json({ error: "Not Found" }, { status: 404 }), adminApiHeaders);
}

export async function handleBackendApiOrAdmin(
  request: Request,
  env: WorkerEnv,
): Promise<Response | null> {
  if (!ALLOWED_HTTP_METHODS.has(request.method)) {
    return withSecurityHeaders(
      Response.json({ error: "Method Not Allowed" }, { status: 405 }),
      { "Cache-Control": "no-store", "Content-Security-Policy": API_STRICT_CSP },
    );
  }

  const url = new URL(request.url);

  const syncHeader = request.headers.get("x-dtg-sync-token") || "";
  const isAuthorizedInternal = Boolean(
    env.INTERNAL_SYNC_TOKEN && syncHeader && timingSafeEqual(syncHeader, env.INTERNAL_SYNC_TOKEN),
  );

  const internalRead = request.method === "GET" && url.pathname === "/healthz";
  if (!(internalRead && isAuthorizedInternal)) {
    const blocked = await enforceSecurityBlock(request, env, url);
    if (blocked) return blocked;
  }

  if (url.pathname === "/admin" || url.pathname === "/admin/" || url.pathname.startsWith("/api/admin/")) {
    return handleAdminRoutes(request, env, url);
  }

  if (url.pathname === "/api/t") {
    const cors = getPublicCorsHeaders(request, env);
    if (request.headers.has("origin") && !cors["Access-Control-Allow-Origin"]) {
      return withSecurityHeaders(
        Response.json({ error: "来源不允许" }, { status: 403 }),
        { "Cache-Control": "no-store", "Content-Security-Policy": API_STRICT_CSP },
      );
    }
    if (request.method === "OPTIONS") {
      return withSecurityHeaders(new Response(null, { status: 204 }), { ...cors, "Cache-Control": "no-store", "Content-Security-Policy": API_STRICT_CSP });
    }
    return withSecurityHeaders(await handleTelemetryCollect(request, env), { ...cors, "Cache-Control": "no-store", "Content-Security-Policy": API_STRICT_CSP });
  }

  if (url.pathname === "/healthz") {
    return withSecurityHeaders(
      Response.json({ ok: true, service: "alsolisa-ai-admin" }),
      { "Cache-Control": "no-store", "Content-Security-Policy": API_STRICT_CSP },
    );
  }

  return null;
}

const standaloneWorker = {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const handled = await handleBackendApiOrAdmin(request, env);
    if (handled) return handled;
    const url = new URL(request.url);
    if (env.ASSETS && (request.method === "GET" || request.method === "HEAD") &&
      mirrors.some(mirror => url.pathname === "/mirror/" + encodeURIComponent(mirror.file))) {
      return withSecurityHeaders(Response.redirect(new URL(url.pathname, PUBLIC_SITE_URL), 302));
    }
    if (env.ASSETS) return withSecurityHeaders(await env.ASSETS.fetch(request));
    if (url.pathname === "/") {
      return withSecurityHeaders(Response.redirect(PUBLIC_SITE_URL, 302), { "Content-Security-Policy": API_STRICT_CSP });
    }
    return withSecurityHeaders(new Response("Not Found", { status: 404 }), { "Content-Security-Policy": API_STRICT_CSP });
  },
};

export default standaloneWorker;
