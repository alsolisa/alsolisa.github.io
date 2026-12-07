/**
 * Digital Tools Guide — Worker Security, Auth, High-Confidence Threat Detection & Audit Helpers
 *
 * Principles (per handoff spec Section 3 & 4):
 * - High-confidence exploit probes / scanner traps: single-strike 403 block with rule ID & appeal hint.
 * - Normal user behavior (repeated plan clicks, refreshes, speedtest, downloads, GitHub referrer, NAT): NEVER blocked.
 * - Admin zone: PBKDF2-SHA256 (100k iterations) + RFC 6238 TOTP 2FA with anti-replay & recovery codes +
 *   __Host- HttpOnly Secure SameSite=Strict HMAC-SHA256 cookie with server-side D1 revocation +
 *   per-request CSP nonce (zero 'unsafe-inline') + global D1 brute-force lockout + Origin/Fetch-Metadata CSRF check.
 * - Analytics & logs: daily rotating salted hashes, NEVER raw IP or sensitive credentials.
 */

export interface WorkerEnv {
  ASSETS: Fetcher;
  DB?: D1Database;
  INTERNAL_SYNC_TOKEN?: string;
  ADMIN_USERNAME?: string;
  ADMIN_PASSWORD_HASH?: string; // pbkdf2_sha256$<iterations>$<saltHex>$<derivedHex> (preferred) or legacy sha256:<hex>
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
export const ADMIN_HOST_COOKIE_NAME = "__Host-dtg_admin_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours
const PBKDF2_MIN_ITERATIONS = 100_000;
const PBKDF2_MAX_ITERATIONS = 600_000;
const GLOBAL_NOT_BEFORE_KEY = "global:not_before";

export const API_STRICT_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

export function generateCspNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function buildAdminHtmlCsp(nonce: string): string {
  return [
    "default-src 'none'",
    `script-src 'nonce-${nonce}'`,
    `style-src 'nonce-${nonce}'`,
    "img-src 'self' data:",
    "connect-src 'self'",
    "font-src 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
}

export const SECURITY_HEADERS: Record<string, string> = {
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "accelerometer=(), autoplay=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), interest-cohort=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "X-Permitted-Cross-Domain-Policies": "none",
  "X-DNS-Prefetch-Control": "off",
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "connect-src 'self' https://speed.cloudflare.com https://*.cloudflare.com https://api.gamsgo2.com",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "upgrade-insecure-requests",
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
  "/wp-includes",
  "/wp-content",
  "/xmlrpc.php",
  "/.env",
  "/.git",
  "/.svn",
  "/.hg",
  "/.ds_store",
  "/.aws/credentials",
  "/phpmyadmin",
  "/cgi-bin/",
  "/actuator/env",
  "/server-status",
  "/boaform/",
  "/vendor/phpunit/",
  "/config.php",
  "/debug/vars",
  "/telescope/requests",
];

// High-confidence exploit payloads (SQLi, path traversal, reflected XSS, OS command injection, JNDI, SSTI)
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
  {
    ruleId: "exploit-jndi",
    pattern: /\$\{\s*jndi\s*:\s*(?:ldap|ldaps|rmi|dns|iiop|corba)\s*:/i,
    reason: "高置信度 JNDI 注入探测载荷",
  },
  {
    ruleId: "exploit-ssti",
    pattern: /\{\{[^}]{0,120}(?:__class__|__mro__|__subclasses__|popen|os\.system)[^}]{0,120}\}\}/i,
    reason: "高置信度模板注入探测载荷",
  },
];

export interface ThreatDetectionResult {
  blocked: boolean;
  ruleId?: string;
  reason?: string;
}

export function detectHighConfidenceThreat(url: URL): ThreatDetectionResult {
  const lowerPath = url.pathname.toLowerCase();
  if (HIGH_CONFIDENCE_TRAP_PATHS.some((trap) => lowerPath === trap || lowerPath.startsWith(`${trap}/`) || (trap.endsWith("/") && lowerPath.startsWith(trap)) || (trap === "/.env" && lowerPath.startsWith("/.env.")))) {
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

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return bytesToHex(new Uint8Array(buf));
}

/**
 * Derive a salted PBKDF2-SHA256 password/recovery-code hash.
 * Cloudflare Workers Web Crypto enforces a maximum of 100,000 iterations.
 */
export async function hashPasswordPbkdf2(secret: string, iterations = PBKDF2_MIN_ITERATIONS): Promise<string> {
  const safeIterations = Math.max(PBKDF2_MIN_ITERATIONS, Math.min(PBKDF2_MAX_ITERATIONS, Math.trunc(iterations)));
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: safeIterations, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  return `pbkdf2_sha256$${safeIterations}$${bytesToHex(salt)}$${bytesToHex(new Uint8Array(derived))}`;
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
  return bytesToHex(new Uint8Array(sig));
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
    if (key === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

export async function createAdminSessionCookie(username: string, env: WorkerEnv, isSecure: boolean): Promise<string> {
  const secret = env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured");
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + SESSION_TTL_SECONDS;
  const jti = crypto.randomUUID().replace(/-/g, "");
  const payload = `${username}|${iat}|${exp}|${jti}`;
  const sig = await hmacSha256Hex(secret, payload);
  const token = `${btoa(payload)}.${sig}`;
  const cookieName = isSecure ? ADMIN_HOST_COOKIE_NAME : ADMIN_COOKIE_NAME;
  const flags = [
    `${cookieName}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isSecure) flags.push("Secure");
  return flags.join("; ");
}

export function clearAdminSessionCookie(isSecure: boolean): string {
  const cookieName = isSecure ? ADMIN_HOST_COOKIE_NAME : ADMIN_COOKIE_NAME;
  const flags = [`${cookieName}=`, "Path=/", "HttpOnly", "SameSite=Strict", "Max-Age=0"];
  if (isSecure) flags.push("Secure");
  return flags.join("; ");
}

export function clearAllAdminSessionCookies(isSecure: boolean): string[] {
  const cookies = [`${ADMIN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${isSecure ? "; Secure" : ""}`];
  if (isSecure) {
    cookies.unshift(`${ADMIN_HOST_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0; Secure`);
  }
  return cookies;
}

export interface VerifiedAdminSession {
  ok: boolean;
  actor?: string;
  jti?: string;
  exp?: number;
}

export async function verifyAdminSession(request: Request, env: WorkerEnv): Promise<VerifiedAdminSession> {
  const secret = env.ADMIN_SESSION_SECRET;
  if (!secret) return { ok: false };
  const isSecure = new URL(request.url).protocol === "https:";
  const rawToken = isSecure
    ? extractCookie(request, ADMIN_HOST_COOKIE_NAME)
    : extractCookie(request, ADMIN_COOKIE_NAME);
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
  const parts = payload.split("|");
  let actor = "";
  let iat = 0;
  let exp = 0;
  let jti = "";
  if (parts.length === 4) {
    [actor] = parts;
    iat = Number(parts[1] || "0");
    exp = Number(parts[2] || "0");
    jti = parts[3] || "";
  } else if (parts.length === 3) {
    [actor] = parts;
    exp = Number(parts[1] || "0");
    jti = parts[2] || "";
    iat = exp - SESSION_TTL_SECONDS;
  } else {
    return { ok: false };
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (!actor || !jti || !Number.isFinite(exp) || !Number.isFinite(iat) || nowSec > exp || iat > nowSec + 60) {
    return { ok: false };
  }
  if (env.DB) {
    try {
      const { results } = await env.DB.prepare(
        "SELECT token_jti, revoked_at FROM admin_revoked_sessions WHERE token_jti IN (?1, ?2)",
      )
        .bind(jti, GLOBAL_NOT_BEFORE_KEY)
        .all<{ token_jti: string; revoked_at: string }>();
      for (const row of results || []) {
        if (row.token_jti === jti) return { ok: false };
        if (row.token_jti === GLOBAL_NOT_BEFORE_KEY) {
          const notBefore = Number(row.revoked_at || "0");
          if (Number.isFinite(notBefore) && iat < notBefore) return { ok: false };
        }
      }
    } catch {
      // If table not yet migrated in legacy environments, fall through gracefully
    }
  }
  return { ok: true, actor, jti, exp };
}

export async function revokeAdminSession(env: WorkerEnv, jti?: string, exp?: number): Promise<void> {
  if (!env.DB || !jti) return;
  const nowIso = new Date().toISOString();
  const expiresIso = new Date(((exp && Number.isFinite(exp)) ? exp : Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS) * 1000).toISOString();
  try {
    await env.DB.prepare("DELETE FROM admin_revoked_sessions WHERE token_jti != ?1 AND expires_at < ?2")
      .bind(GLOBAL_NOT_BEFORE_KEY, nowIso)
      .run();
    await env.DB.prepare(
      "INSERT OR REPLACE INTO admin_revoked_sessions (token_jti, revoked_at, expires_at) VALUES (?1, ?2, ?3)",
    )
      .bind(jti, nowIso, expiresIso)
      .run();
  } catch {
    // Non-fatal
  }
}

export async function revokeAllAdminSessions(env: WorkerEnv): Promise<void> {
  if (!env.DB) return;
  const notBeforeSec = Math.floor(Date.now() / 1000) + 1;
  const farFuture = new Date(Date.now() + 365 * 86_400_000).toISOString();
  try {
    await env.DB.prepare(
      "INSERT OR REPLACE INTO admin_revoked_sessions (token_jti, revoked_at, expires_at) VALUES (?1, ?2, ?3)",
    )
      .bind(GLOBAL_NOT_BEFORE_KEY, String(notBeforeSec), farFuture)
      .run();
  } catch {
    // Non-fatal
  }
}

export function verifySameOriginCsrf(request: Request): boolean {
  const url = new URL(request.url);
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") return false;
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
  return false;
}

export function verifyJsonContentType(request: Request): boolean {
  const ct = (request.headers.get("content-type") || "").toLowerCase().split(";")[0]?.trim() || "";
  return ct === "application/json";
}

export async function verifyAdminPassword(providedPassword: string, configuredHash?: string): Promise<boolean> {
  if (!configuredHash || !providedPassword) return false;
  if (configuredHash.startsWith("pbkdf2_sha256$")) {
    const parts = configuredHash.split("$");
    if (parts.length !== 4) return false;
    const iterations = Number(parts[1]);
    if (!Number.isInteger(iterations) || iterations < PBKDF2_MIN_ITERATIONS || iterations > PBKDF2_MAX_ITERATIONS) {
      return false;
    }
    const salt = hexToBytes(parts[2]);
    const expectedHex = parts[3].toLowerCase();
    if (!salt || salt.length < 16 || !/^[0-9a-f]{64}$/.test(expectedHex)) return false;
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(providedPassword),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const derived = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt: salt as BufferSource, iterations, hash: "SHA-256" },
      keyMaterial,
      256,
    );
    return timingSafeEqual(bytesToHex(new Uint8Array(derived)), expectedHex);
  }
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

export interface SecondFactorResult {
  ok: boolean;
  matchedStep?: number;
  recoveryCodeId?: number;
  replayRejected?: boolean;
}

/**
 * RFC 6238 TOTP verifier (±1 30s window) with D1 anti-replay protection and
 * PBKDF2-hashed single-use recovery codes when ADMIN_TOTP_SECRET is configured.
 */
export async function verifySecondFactor(code: string, env: WorkerEnv): Promise<SecondFactorResult> {
  const required = Boolean(env.ADMIN_TOTP_SECRET) || env.ADMIN_REQUIRE_TOTP === "true";
  if (!required) return { ok: true };
  if (!env.ADMIN_TOTP_SECRET) return { ok: false };

  const trimmed = code.trim();
  if (/^\d{6}$/.test(trimmed)) {
    const keyBytes = base32ToBytes(env.ADMIN_TOTP_SECRET);
    if (keyBytes.length < 10) return { ok: false };
    const key = await crypto.subtle.importKey("raw", keyBytes as BufferSource, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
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
      if (timingSafeEqual(trimmed, otp)) {
        if (env.DB) {
          try {
            const used = await env.DB.prepare("SELECT step_id FROM admin_totp_replays WHERE step_id = ?1")
              .bind(`totp:${counter}`)
              .first<{ step_id: string }>();
            if (used) return { ok: false, replayRejected: true };
          } catch {
            // Non-fatal if table absent in minimal unit tests
          }
        }
        return { ok: true, matchedStep: counter };
      }
    }
    return { ok: false };
  }

  // Single-use recovery code fallback (format: XXXX-XXXX-XXXX)
  if (/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(trimmed) && env.DB) {
    const normalized = trimmed.toUpperCase().replace(/-/g, "");
    try {
      const { results } = await env.DB.prepare(
        "SELECT id, code_hash FROM admin_recovery_codes WHERE used_at IS NULL ORDER BY id ASC LIMIT 16",
      ).all<{ id: number; code_hash: string }>();
      for (const row of results || []) {
        if (await verifyAdminPassword(normalized, row.code_hash)) {
          return { ok: true, recoveryCodeId: row.id };
        }
      }
    } catch {
      return { ok: false };
    }
  }

  return { ok: false };
}

export async function consumeSecondFactor(result: SecondFactorResult, env: WorkerEnv): Promise<boolean> {
  if (!result.ok) return false;
  if (!env.DB) return true;
  const nowIso = new Date().toISOString();

  if (result.matchedStep !== undefined) {
    try {
      await env.DB.prepare("DELETE FROM admin_totp_replays WHERE expires_at < ?1").bind(nowIso).run();
      const expIso = new Date(Date.now() + 180_000).toISOString();
      const res = await env.DB.prepare(
        "INSERT OR IGNORE INTO admin_totp_replays (step_id, used_at, expires_at) VALUES (?1, ?2, ?3)",
      )
        .bind(`totp:${result.matchedStep}`, nowIso, expIso)
        .run();
      return (res.meta?.changes ?? 0) === 1;
    } catch {
      return true;
    }
  }

  if (result.recoveryCodeId !== undefined) {
    try {
      const res = await env.DB.prepare(
        "UPDATE admin_recovery_codes SET used_at = ?1 WHERE id = ?2 AND used_at IS NULL",
      )
        .bind(nowIso, result.recoveryCodeId)
        .run();
      return (res.meta?.changes ?? 0) === 1;
    } catch {
      return false;
    }
  }

  return true;
}

export async function verifyTotpIfConfigured(code: string, env: WorkerEnv): Promise<boolean> {
  const result = await verifySecondFactor(code, env);
  return result.ok;
}

const LOGIN_WINDOW_MS = 15 * 60_000;
const SOURCE_MAX_FAILURES = 5;
const GLOBAL_MAX_FAILURES = 20;

export async function checkGlobalLoginLockout(
  env: WorkerEnv,
  sourceBucket: string,
): Promise<{ allowed: boolean; retryAfterSeconds?: number; reason?: string }> {
  if (!env.DB) return { allowed: true };
  const nowMs = Date.now();
  const srcKey = `login:src:${sourceBucket}`;
  const globalKey = "login:global";
  try {
    const { results } = await env.DB.prepare(
      "SELECT bucket_key, locked_until FROM auth_rate_limits WHERE bucket_key IN (?1, ?2)",
    )
      .bind(srcKey, globalKey)
      .all<{ bucket_key: string; locked_until: string | null }>();
    for (const row of results || []) {
      if (!row.locked_until) continue;
      const lockedMs = Date.parse(row.locked_until);
      if (Number.isFinite(lockedMs) && lockedMs > nowMs) {
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil((lockedMs - nowMs) / 1000)),
          reason: row.bucket_key === globalKey ? "global" : "source",
        };
      }
    }
  } catch {
    // Non-fatal fallback
  }
  return { allowed: true };
}

async function incrementRateBucket(
  db: D1Database,
  bucketKey: string,
  maxFailures: number,
  nowMs: number,
): Promise<void> {
  const nowIso = new Date(nowMs).toISOString();
  const existing = await db
    .prepare("SELECT failures, window_started_at FROM auth_rate_limits WHERE bucket_key = ?1")
    .bind(bucketKey)
    .first<{ failures: number; window_started_at: string }>();

  const windowStartMs = existing ? Date.parse(existing.window_started_at) : 0;
  const inWindow = existing && Number.isFinite(windowStartMs) && nowMs - windowStartMs < LOGIN_WINDOW_MS;
  const nextFailures = inWindow ? existing.failures + 1 : 1;
  const nextWindowStart = inWindow ? existing.window_started_at : nowIso;

  let lockedUntil: string | null = null;
  if (nextFailures >= maxFailures) {
    const lockDurationMs = nextFailures >= maxFailures * 2 ? 60 * 60_000 : LOGIN_WINDOW_MS;
    lockedUntil = new Date(nowMs + lockDurationMs).toISOString();
  }

  await db
    .prepare(
      `INSERT INTO auth_rate_limits (bucket_key, failures, window_started_at, locked_until, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5)
       ON CONFLICT(bucket_key) DO UPDATE SET
         failures = excluded.failures,
         window_started_at = excluded.window_started_at,
         locked_until = excluded.locked_until,
         updated_at = excluded.updated_at`,
    )
    .bind(bucketKey, nextFailures, nextWindowStart, lockedUntil, nowIso)
    .run();
}

export async function recordGlobalLoginFailure(env: WorkerEnv, sourceBucket: string): Promise<void> {
  if (!env.DB) return;
  const nowMs = Date.now();
  try {
    await incrementRateBucket(env.DB, `login:src:${sourceBucket}`, SOURCE_MAX_FAILURES, nowMs);
    await incrementRateBucket(env.DB, "login:global", GLOBAL_MAX_FAILURES, nowMs);
  } catch {
    // Non-fatal
  }
}

export async function clearGlobalLoginFailures(env: WorkerEnv, sourceBucket: string): Promise<void> {
  if (!env.DB) return;
  try {
    await env.DB.prepare("DELETE FROM auth_rate_limits WHERE bucket_key = ?1")
      .bind(`login:src:${sourceBucket}`)
      .run();
  } catch {
    // Non-fatal
  }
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
  if (url.href.length > 2048) {
    return withSecurityHeaders(
      new Response("URI Too Long", {
        status: 414,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-DTG-Block-Rule": "uri-too-long",
          "Cache-Control": "no-store",
        },
      }),
      { "Content-Security-Policy": API_STRICT_CSP },
    );
  }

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
  return withSecurityHeaders(
    new Response(
      "请求已拦截。请记录规则 " + rule + " 和时间 " + (active?.created_at || now.toISOString()) + "，如有误封可通过站点反馈申诉。",
      { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8", "X-DTG-Block-Rule": rule, "Cache-Control": "no-store" } },
    ),
    { "Content-Security-Policy": API_STRICT_CSP },
  );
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
