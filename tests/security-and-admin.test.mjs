import assert from "node:assert/strict";
import test from "node:test";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";

async function loadWorker() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("sec", `${process.pid}-${Date.now()}-${Math.random()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker;
}

const TEST_PASS = "Strong-Test-Pass-2026!";
const TEST_PASS_HASH = `sha256:${crypto.createHash("sha256").update(TEST_PASS).digest("hex")}`;

function createTestEnv() {
  return {
    ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
    INTERNAL_SYNC_TOKEN: "sync-secret-token-for-unit-test",
    ADMIN_USERNAME: "owner",
    ADMIN_PASSWORD_HASH: TEST_PASS_HASH,
    ADMIN_SESSION_SECRET: "session-secret-key-at-least-32-chars-long",
    ANALYTICS_DAILY_SALT_SECRET: "daily-salt-secret-for-unit-test",
  };
}

const dummyCtx = { waitUntil() {}, passThroughOnException() {} };

function localDb(context) {
  const db = new DatabaseSync(":memory:");
  for (const migration of ["0000_big_tempest.sql", "0001_reviewed_services.sql"]) {
    db.exec(readFileSync(new URL("../drizzle/" + migration, import.meta.url), "utf8"));
  }
  context.after(() => db.close());
  function prepare(sql, parameters = []) {
    const inputs = new Map();
    const query = sql.replace(/\?(\d+)/g, (_, position) => {
      inputs.set("$p" + position, parameters[Number(position) - 1]);
      return "$p" + position;
    });
    const input = inputs.size ? [Object.fromEntries(inputs)] : parameters;
    return {
      bind: (...values) => prepare(sql, values),
      all: async () => ({ results: db.prepare(query).all(...input) }),
      first: async () => db.prepare(query).get(...input) ?? null,
      run: async () => ({ meta: { changes: Number(db.prepare(query).run(...input).changes) } }),
    };
  }
  return {
    prepare,
    async batch(statements) {
      db.exec("BEGIN");
      try {
        const results = [];
        for (const statement of statements) results.push(await statement.run());
        db.exec("COMMIT");
        return results;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

const origin = "https://example.com";
const normalAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0";
function send(worker, env, path, body, headers = {}) {
  return worker.fetch(
    new Request(origin + path, {
      method: body === undefined ? "GET" : "POST",
      headers: { "Content-Type": "application/json", "User-Agent": normalAgent, Origin: origin, ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    env,
    dummyCtx,
  );
}

async function login(worker, env) {
  const response = await send(worker, env, "/api/admin/login", { username: env.ADMIN_USERNAME, password: TEST_PASS });
  assert.equal(response.status, 200);
  return { Cookie: response.headers.get("set-cookie").split(";")[0] };
}

test("未登录访客无法读取任何管理员统计、安全或审计接口（严格返回 401）", async () => {
  const worker = await loadWorker();
  const env = createTestEnv();

  for (const path of ["/api/admin/stats", "/api/admin/security", "/api/admin/audit"]) {
    const res = await worker.fetch(new Request(`https://example.com${path}`), env, dummyCtx);
    assert.equal(res.status, 401, `${path} 未登录必须返回 401`);
    assert.match(res.headers.get("cache-control") || "", /no-store/i);
    assert.match(res.headers.get("x-robots-tag") || "", /noindex/i);
  }

  const loginPage = await worker.fetch(new Request("https://example.com/admin"), env, dummyCtx);
  assert.equal(loginPage.status, 200);
  const html = await loginPage.text();
  assert.match(html, /管理员身份验证/);
  assert.doesNotMatch(html, /uniqueVisitorsEstimate|去重访客估算|一键解封|sync-secret-token/);
  assert.match(loginPage.headers.get("x-robots-tag") || "", /noindex/i);
});

test("管理员凭正确密码登录后签发 HttpOnly Secure SameSite=Strict 会话并可访问后台", async () => {
  const worker = await loadWorker();
  const env = createTestEnv();

  const badLogin = await send(worker, env, "/api/admin/login", { username: "owner", password: "wrong-password" });
  assert.equal(badLogin.status, 401);

  const okLogin = await send(worker, env, "/api/admin/login", { username: "owner", password: TEST_PASS });
  assert.equal(okLogin.status, 200);
  const setCookie = okLogin.headers.get("set-cookie") || "";
  assert.match(setCookie, /dtg_admin_session=/);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /Secure/i);
  assert.match(setCookie, /SameSite=Strict/i);

  const cookiePair = setCookie.split(";")[0];

  const statsRes = await worker.fetch(
    new Request("https://example.com/api/admin/stats?days=7", { headers: { Cookie: cookiePair } }),
    env,
    dummyCtx,
  );
  assert.equal(statsRes.status, 200);
  const statsJson = await statsRes.json();
  assert.ok("overview" in statsJson);
  assert.ok("medianActiveSeconds" in statsJson.overview);

  const dashRes = await worker.fetch(
    new Request("https://example.com/admin", { headers: { Cookie: cookiePair } }),
    env,
    dummyCtx,
  );
  assert.equal(dashRes.status, 200);
  const dashHtml = await dashRes.text();
  assert.match(dashHtml, /管理员私有控制台/);
  assert.match(dashHtml, /有效停留中位数/);
});

test("高置信度扫描与攻击载荷单次 403 拦截，正常浏览与输错网址绝不误封", async () => {
  const worker = await loadWorker();
  const env = createTestEnv();

  const maliciousUrls = [
    "https://example.com/.env",
    "https://example.com/wp-login.php",
    "https://example.com/.git/config",
    "https://example.com/search?q=<script>alert(1)</script>",
    "https://example.com/nodes?id=1%20UNION%20SELECT%201,2,3",
    "https://example.com/..%2f..%2fetc/passwd",
  ];
  for (const url of maliciousUrls) {
    const res = await worker.fetch(new Request(url), env, dummyCtx);
    assert.equal(res.status, 403, `${url} 应单次高置信度拦截`);
    assert.ok(res.headers.get("x-dtg-block-rule"), `${url} 应返回命中规则编号`);
    const body = await res.text();
    assert.match(body, /反馈申诉/);
  }

  const internalRes = await worker.fetch(
    new Request("https://example.com/.env", { headers: { "X-DTG-Sync-Token": env.INTERNAL_SYNC_TOKEN } }),
    env,
    dummyCtx,
  );
  assert.equal(internalRes.status, 403);

  for (const path of ["/", "/nodes", "/subscriptions", "/downloads", "/speedtest", "/resources", "/oracle", "/benchmarks"]) {
    const res = await worker.fetch(
      new Request(`https://example.com${path}`, {
        headers: {
          Accept: "text/html",
          Referer: "https://github.com/alsolisa/alsolisa.github.io",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0",
        },
      }),
      env,
      dummyCtx,
    );
    assert.equal(res.status, 200, `正常页面 ${path} 绝不能被误封`);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("x-frame-options"), "DENY");
  }

  const typoRes = await worker.fetch(new Request("https://example.com/some-typo-page-xyz", { headers: { Accept: "text/html" } }), env, dummyCtx);
  assert.equal(typoRes.status, 404, "普通输错路径应返回 404 而不是 403 封禁");
});

test("高置信度事件触发临时封禁，另一个来源可浏览，解封后同来源恢复", async (context) => {
  const worker = await loadWorker();
  const env = { ...createTestEnv(), DB: localDb(context) };
  const first = { "CF-Connecting-IP": "192.0.2.11" };
  const second = { "CF-Connecting-IP": "192.0.2.12" };
  assert.equal((await send(worker, env, "/.env", undefined, first)).status, 403);
  assert.equal((await send(worker, env, "/nodes", undefined, first)).status, 403);
  assert.equal((await send(worker, env, "/nodes", undefined, second)).status, 200);
  const auth = await login(worker, env);
  const state = await (await send(worker, env, "/api/admin/security", undefined, auth)).json();
  assert.equal(state.blocks[0].is_active, 1);
  assert.equal((await send(worker, env, "/api/admin/security", { action: "unblock", id: state.blocks[0].id }, auth)).status, 200);
  assert.equal((await send(worker, env, "/nodes", undefined, first)).status, 200);
});

test("匿名统计入库后可核对趋势、出入口、停留与主动互动", async (context) => {
  const worker = await loadWorker();
  const env = { ...createTestEnv(), DB: localDb(context) };
  const visitorId = crypto.randomUUID();
  const sessionId = crypto.randomUUID();
  const base = { visitorId, sessionId };
  for (const event of [
    { event: "page_view", path: "/nodes" },
    { event: "active_time", path: "/nodes", activeSeconds: 24 },
    { event: "page_view", path: "/benchmarks" },
    { event: "ranking_expand", path: "/benchmarks", targetRef: "top20" },
  ]) {
    assert.equal((await send(worker, env, "/api/t", { ...base, ...event })).status, 204);
  }
  const auth = await login(worker, env);
  const report = await (await send(worker, env, "/api/admin/stats?days=1", undefined, auth)).json();
  assert.equal(report.daily[0].visitors, 1);
  assert.equal(report.overview.pageViews, 2);
  assert.equal(report.overview.medianActiveSeconds, 24);
  assert.deepEqual(report.entries, [{ name: "/nodes", count: 1 }]);
  assert.deepEqual(report.exits, [{ name: "/benchmarks", count: 1 }]);
  assert.deepEqual(report.interactions, [{ name: "ranking_expand", count: 1 }]);
  const raw = await env.DB.prepare("SELECT daily_visitor_hash, session_id, target_ref FROM analytics_events WHERE event_type = 'ranking_expand'").first();
  assert.notEqual(raw.daily_visitor_hash, visitorId);
  assert.notEqual(raw.session_id, sessionId);
  assert.equal(raw.target_ref, null);
});
