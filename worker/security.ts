/**
 * Digital Tools Guide — Worker Security, Auth, High-Confidence Threat Detection & Audit Helpers
 *
 * Principles (per handoff spec Section 3 & 4):
 * - High-confidence exploit probes / scanner traps: single-strike 403 block with rule ID & appeal hint.
 * - Normal user behavior (repeated plan clicks, refreshes, speedtest, downloads, GitHub referrer, NAT): NEVER blocked.
 * - Admin zone: server-side HMAC-SHA256 HttpOnly Secure SameSite=Strict cookie + optional TOTP 2FA + Origin CSRF check.
 * - Analytics & logs: daily rotating salted hashes, NEVER raw IP or sensitive credentials.
 */

export interface WorkerEnv {
  ASSETS: Fetcher;
  DB?: D1Database;
  INTERNAL_SYNC_TOKEN?: string;
  PUBLISH_API_TOKEN?: string;
  ADMIN_USERNAME?: string;
  ADMIN_PASSWORD_HASH?: string; // sha256:<hex> or plain dev fallback ONLY if explicitly configured
  ADMIN_SESSION_SECRET?: string;
  ADMIN_TOTP_SECRET?: string;
  ADMIN_REQUIRE_TOTP?: string;
  ANALYTICS_DAILY_SALT_SECRET?: string;
  SECURITY_BLOCK_SECRET?: string;
  SECURITY_BLOCK_TTL_SECONDS?: string;
  PUBLIC_SITE_ORIGIN?: string;
  IMAGES?: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

export const ADMIN_COOKIE_NAME = "dtg_admin_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours

export const SECURITY_HEADERS: Record<string, string> = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "connect-src 'self' https://speed.cloudflare.com https://*.cloudflare.com https://api.gamsgo2.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; "),
};

export function withSecurityHeaders(response: Response, extraHeaders?: Record<string, string>): Response {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(k)) headers.set(k, v);
  }
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      headers.set(k, v);
    }
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// High-confidence scanner trap paths that NO legitimate UI interaction can ever request
const HIGH_CONFIDENCE_TRAP_PATHS = [
  "/wp-login.php",
  "/wp-admin",
  "/xmlrpc.php",
  "/.env",
  "/.git/config",
  "/.git/head",
  "/.aws/credentials",
  "/phpmyadmin",
  "/cgi-bin/",
  "/actuator/env",
];

// High-confidence exploit payloads (SQLi, path traversal, reflected XSS, OS command injection)
const HIGH_CONFIDENCE_PAYLOAD_RULES: { ruleId: string; pattern: RegExp; reason: string }[] = [
  {
    ruleId: "exploit-path-traversal",
    pattern: /(?:\.\.[\\/]|%2e%2e(?:%2f|%5c|\/|\\)).*(?:etc\/passwd|win\.ini|boot\.ini|\.env)/i,
    reason: "路径穿越探测载荷",
  },
  {
    ruleId: "exploit-sqli",
    pattern: /(?:\bunion\s+(?:all\s+)?select\b|\binformation_schema\b|\bsleep\s*\(\s*\d+\s*\)|\bbenchmark\s*\(\s*\d+)/i,
    reason: "高置信度 SQL 注入载荷",
  },
  {
    ruleId: "exploit-xss",
    pattern: /(?:<\s*script\b|javascript\s*:|\bonerror\s*=|\bonload\s*=)/i,
    reason: "高置信度脚本注入载荷",
  },
  {
    ruleId: "exploit-cmdi",
    pattern: /(?:;\s*(?:cat|wget|curl|sh|bash)\s+\/|\/bin\/(?:sh|bash)\b)/i,
    reason: "高置信度命令注入载荷",
  },
];

export interface ThreatDetectionResult {
  blocked: boolean;
  ruleId?: string;
  reason?: string;
}

export function detectHighConfidenceThreat(url: URL): ThreatDetectionResult {
  const lowerPath = url.pathname.toLowerCase();
  if (HIGH_CONFIDENCE_TRAP_PATHS.some((trap) => lowerPath === trap || lowerPath.startsWith(trap))) {
    return { blocked: true, ruleId: "trap-honeypot-path", reason: "高置信度扫描器蜜罐路径" };
  }

  let decodedTarget = `${url.pathname}${url.search}`;
  try {
    decodedTarget = decodeURIComponent(decodedTarget);
  } catch {
    // Keep raw target if malformed percent-encoding
  }

  for (const rule of HIGH_CONFIDENCE_PAYLOAD_RULES) {
    if (rule.pattern.test(decodedTarget) || rule.pattern.test(`${url.pathname}${url.search}`)) {
      return { blocked: true, ruleId: rule.ruleId, reason: rule.reason };
    }
  }

  return { blocked: false };
}

export function getShanghaiDateString(date = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" }).format(date);
}

export function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  const maxLen = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < maxLen; i += 1) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

export async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Daily rotating anonymized source identifier (NEVER stores raw IP).
 */
export async function computeDailyAnonymousHash(request: Request, env: WorkerEnv, scope: string): Promise<string> {
  const day = getShanghaiDateString();
  const secret = env.ANALYTICS_DAILY_SALT_SECRET || env.ADMIN_SESSION_SECRET || "dtg-ephemeral-daily-salt";
  const rawIp = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "0.0.0.0";
  // Mask last octet for IPv4 / lower bits for IPv6 so even pre-hash entropy stays coarse
  const coarseIp = rawIp.includes(".")
    ? rawIp.split(".").slice(0, 3).join(".")
    : rawIp.split(":").slice(0, 4).join(":");
  const ua = (request.headers.get("user-agent") || "unknown").slice(0, 80);
  const full = await sha256Hex(`${day}|${scope}|${secret}|${coarseIp}|${ua}`);
  return full.slice(0, 24);
}

export function isKnownBot(userAgent: string | null): boolean {
  if (!userAgent) return true;
  return /(bot|crawl|spider|slurp|bingpreview|facebookexternalhit|headlesschrome|python-requests|curl\/|wget\/|go-http-client|scrapy|uptime|monitor)/i.test(
    userAgent,
  );
}

export function extractCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return null;
}

export async function createAdminSessionCookie(username: string, env: WorkerEnv, isSecure: boolean): Promise<string> {
  const secret = env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured");
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const nonce = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  const payload = `${username}|${exp}|${nonce}`;
  const sig = await hmacSha256Hex(secret, payload);
  const token = `${btoa(payload)}.${sig}`;
  const flags = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isSecure) flags.push("Secure");
  return flags.join("; ");
}

export function clearAdminSessionCookie(isSecure: boolean): string {
  const flags = [`${ADMIN_COOKIE_NAME}=`, "Path=/", "HttpOnly", "SameSite=Strict", "Max-Age=0"];
  if (isSecure) flags.push("Secure");
  return flags.join("; ");
}

export async function verifyAdminSession(request: Request, env: WorkerEnv): Promise<{ ok: boolean; actor?: string }> {
  const secret = env.ADMIN_SESSION_SECRET;
  if (!secret) return { ok: false };
  const rawToken = extractCookie(request, ADMIN_COOKIE_NAME);
  if (!rawToken) return { ok: false };
  const dot = rawToken.indexOf(".");
  if (dot <= 0) return { ok: false };
  const encodedPayload = rawToken.slice(0, dot);
  const providedSig = rawToken.slice(dot + 1);
  let payload = "";
  try {
    payload = atob(encodedPayload);
  } catch {
    return { ok: false };
  }
  const expectedSig = await hmacSha256Hex(secret, payload);
  if (!timingSafeEqual(providedSig, expectedSig)) return { ok: false };
  const [actor, expStr] = payload.split("|");
  const exp = Number(expStr || "0");
  if (!actor || !Number.isFinite(exp) || Math.floor(Date.now() / 1000) > exp) {
    return { ok: false };
  }
  return { ok: true, actor };
}

export function verifySameOriginCsrf(request: Request): boolean {
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  if (origin) return origin === url.origin;
  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).origin === url.origin;
    } catch {
      return false;
    }
  }
  // Allow non-browser same-host API test clients that omit Origin/Referer when not cross-site
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") return false;
  return true;
}

export async function verifyAdminPassword(providedPassword: string, configuredHash?: string): Promise<boolean> {
  if (!configuredHash || !providedPassword) return false;
  if (configuredHash.startsWith("sha256:")) {
    const expected = configuredHash.slice(7).toLowerCase();
    const actual = await sha256Hex(providedPassword);
    return timingSafeEqual(actual, expected);
  }
  return false;
}

function base32ToBytes(base32: string): Uint8Array {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const cleaned = base32.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of cleaned) {
    value = (value << 5) | alphabet.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

/**
 * RFC 6238 TOTP verifier (±1 30s window) when ADMIN_TOTP_SECRET is set.
 */
export async function verifyTotpIfConfigured(code: string, env: WorkerEnv): Promise<boolean> {
  if (!env.ADMIN_TOTP_SECRET) return true;
  if (!/^\d{6}$/.test(code.trim())) return false;
  const keyBytes = base32ToBytes(env.ADMIN_TOTP_SECRET);
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const nowStep = Math.floor(Date.now() / 1000 / 30);
  for (const delta of [-1, 0, 1]) {
    const counter = nowStep + delta;
    const msg = new ArrayBuffer(8);
    const view = new DataView(msg);
    view.setUint32(4, counter, false);
    const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg));
    const offset = mac[mac.length - 1] & 0x0f;
    const bin =
      ((mac[offset] & 0x7f) << 24) |
      ((mac[offset + 1] & 0xff) << 16) |
      ((mac[offset + 2] & 0xff) << 8) |
      (mac[offset + 3] & 0xff);
    const otp = String(bin % 1_000_000).padStart(6, "0");
    if (timingSafeEqual(code.trim(), otp)) return true;
  }
  return false;
}

export class JsonBodyError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export async function readJsonObject(request: Request, maxBytes: number): Promise<Record<string, unknown>> {
  if (Number(request.headers.get("content-length")) > maxBytes) throw new JsonBodyError(413, "请求体过大");
  const reader = request.body?.getReader();
  if (!reader) throw new JsonBodyError(400, "缺少 JSON 请求体");
  const decoder = new TextDecoder();
  let size = 0;
  let raw = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new JsonBodyError(413, "请求体过大");
      }
      raw += decoder.decode(value, { stream: true });
    }
    const parsed: unknown = JSON.parse(raw + decoder.decode());
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Expected a JSON object");
    return parsed as Record<string, unknown>;
  } catch (error) {
    if (error instanceof JsonBodyError) throw error;
    throw new JsonBodyError(400, "JSON 请求格式错误");
  } finally {
    reader.releaseLock();
  }
}

export function jsonBodyErrorResponse(error: unknown): Response {
  if (error instanceof JsonBodyError) return Response.json({ error: error.message }, { status: error.status });
  return Response.json({ error: "请求暂时无法处理" }, { status: 503 });
}

export async function enforceSecurityBlock(request: Request, env: WorkerEnv, url: URL): Promise<Response | null> {
  const threat = detectHighConfidenceThreat(url);
  const ip = request.headers.get("cf-connecting-ip");
  const secret = env.SECURITY_BLOCK_SECRET || env.ADMIN_SESSION_SECRET;
  const agent = (request.headers.get("user-agent") || "").slice(0, 256);
  const enforcementKey = ip && agent && secret ? await hmacSha256Hex(secret, "blocked\n" + ip + "\n" + agent) : null;
  const now = new Date();
  const active = enforcementKey && env.DB ? await env.DB.prepare(
    "SELECT rule_id, created_at FROM security_block_events WHERE enforcement_key = ?1 AND is_active = 1 AND blocked_until > ?2 ORDER BY id DESC LIMIT 1",
  ).bind(enforcementKey, now.toISOString()).first<{ rule_id: string; created_at: string }>().catch(() => null) : null;
  if (!threat.blocked && !active) return null;
  const rule = active?.rule_id || threat.ruleId || "high-confidence-threat";
  if (!active) {
    const configuredSeconds = Number(env.SECURITY_BLOCK_TTL_SECONDS);
    const ttl = Number.isInteger(configuredSeconds) && configuredSeconds >= 60 && configuredSeconds <= 86_400 ? configuredSeconds : 900;
    const logPath = /[A-Za-z0-9_-]{48,}/.test(url.pathname) ? "/[已脱敏]" : url.pathname;
    await logSecurityBlock(env, {
      ruleId: rule,
      confidence: "high",
      action: "block",
      path: logPath,
      anonymizedSource: await computeDailyAnonymousHash(request, env, "security"),
      reasonSummary: threat.reason || "高置信度恶意请求",
      enforcementKey,
      blockedUntil: enforcementKey ? new Date(now.getTime() + ttl * 1000).toISOString() : null,
    });
  }
  return withSecurityHeaders(new Response(
    "请求已拦截。请记录规则 " + rule + " 和时间 " + (active?.created_at || now.toISOString()) + "，如有误封可通过站点反馈申诉。",
    { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8", "X-DTG-Block-Rule": rule, "Cache-Control": "no-store" } },
  ));
}

export async function logSecurityBlock(
  env: WorkerEnv,
  entry: {
    ruleId: string;
    confidence: "high" | "low";
    action: "block" | "challenge" | "rate_limit";
    path: string;
    anonymizedSource: string;
    reasonSummary: string;
    enforcementKey: string | null;
    blockedUntil: string | null;
  },
): Promise<void> {
  if (!env.DB) return;
  try {
    const now = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO security_block_events
        (rule_id, confidence, action, path, anonymized_source, reason_summary, is_active, appeal_status, created_at, updated_at, enforcement_key, blocked_until)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'none', ?8, ?8, ?9, ?10)`,
    )
      .bind(
        entry.ruleId.slice(0, 64),
        entry.confidence,
        entry.action,
        entry.path.slice(0, 160),
        entry.anonymizedSource.slice(0, 48),
        entry.reasonSummary.slice(0, 200),
        entry.enforcementKey ? 1 : 0,
        now,
        entry.enforcementKey,
        entry.blockedUntil,
      )
      .run();
  } catch {
    // Never break response flow if audit insert fails
  }
}

export async function logAdminAudit(
  env: WorkerEnv,
  entry: {
    actor: string;
    action: string;
    targetType: string;
    targetId?: string | null;
    beforeJson?: string | null;
    afterJson?: string | null;
  },
): Promise<void> {
  if (!env.DB) return;
  try {
    await env.DB.prepare(
      `INSERT INTO admin_audit_logs
        (actor, action, target_type, target_id, before_json, after_json, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
    )
      .bind(
        entry.actor.slice(0, 64),
        entry.action.slice(0, 64),
        entry.targetType.slice(0, 64),
        entry.targetId ? entry.targetId.slice(0, 120) : null,
        entry.beforeJson ? entry.beforeJson.slice(0, 2000) : null,
        entry.afterJson ? entry.afterJson.slice(0, 2000) : null,
        new Date().toISOString(),
      )
      .run();
  } catch {
    // Never crash handler on non-fatal audit write
  }
}

export function computePercentile(sortedNums: number[], percentile: number): number {
  if (sortedNums.length === 0) return 0;
  const idx = Math.min(sortedNums.length - 1, Math.max(0, Math.floor((percentile / 100) * (sortedNums.length - 1))));
  return sortedNums[idx];
}
