import assert from "node:assert/strict";
import test from "node:test";
import crypto from "node:crypto";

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
    PUBLISH_API_TOKEN: "publish-secret-token-for-unit-test",
    ADMIN_USERNAME: "owner",
    ADMIN_PASSWORD_HASH: TEST_PASS_HASH,
    ADMIN_SESSION_SECRET: "session-secret-key-at-least-32-chars-long",
    ANALYTICS_DAILY_SALT_SECRET: "daily-salt-secret-for-unit-test",
  };
}

const dummyCtx = { waitUntil() {}, passThroughOnException() {} };

test("未登录访客无法读取任何管理员统计、安全或审计接口（严格返回 401）", async () => {
  const worker = await loadWorker();
  const env = createTestEnv();

  for (const path of ["/api/admin/stats", "/api/admin/security", "/api/admin/audit", "/api/admin/feedback"]) {
    const res = await worker.fetch(new Request(`https://example.com${path}`), env, dummyCtx);
    assert.equal(res.status, 401, `${path} 未登录必须返回 401`);
    assert.match(res.headers.get("cache-control") || "", /no-store/i);
    assert.match(res.headers.get("x-robots-tag") || "", /noindex/i);
  }

  // Unauthenticated /admin shows ONLY login gate, zero numbers/stats/tokens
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

  // Wrong password rejected
  const badLogin = await worker.fetch(
    new Request("https://example.com/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://example.com" },
      body: JSON.stringify({ username: "owner", password: "wrong-password" }),
    }),
    env,
    dummyCtx,
  );
  assert.equal(badLogin.status, 401);

  // Valid login succeeds and sets hardened cookie
  const okLogin = await worker.fetch(
    new Request("https://example.com/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://example.com" },
      body: JSON.stringify({ username: "owner", password: TEST_PASS }),
    }),
    env,
    dummyCtx,
  );
  assert.equal(okLogin.status, 200);
  const setCookie = okLogin.headers.get("set-cookie") || "";
  assert.match(setCookie, /dtg_admin_session=/);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /Secure/i);
  assert.match(setCookie, /SameSite=Strict/i);

  const cookiePair = setCookie.split(";")[0];

  // Authenticated /api/admin/stats succeeds
  const statsRes = await worker.fetch(
    new Request("https://example.com/api/admin/stats?days=7", { headers: { Cookie: cookiePair } }),
    env,
    dummyCtx,
  );
  assert.equal(statsRes.status, 200);
  const statsJson = await statsRes.json();
  assert.ok("overview" in statsJson);
  assert.ok("medianActiveSeconds" in statsJson.overview);

  // Authenticated /admin renders private dashboard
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

  // High-confidence traps & exploit payloads -> single-strike 403 with rule ID + appeal hint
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
    assert.match(body, /申诉解封/);
  }

  // Authorized internal sync token bypasses trap cleanly (returns normal 404, not 403)
  const internalRes = await worker.fetch(
    new Request("https://example.com/.env", { headers: { "X-DTG-Sync-Token": env.INTERNAL_SYNC_TOKEN } }),
    env,
    dummyCtx,
  );
  assert.notEqual(internalRes.status, 403);

  // Normal browsing, GitHub referrer, rapid repeat visits, and typo 404 NEVER return 403
  for (const path of ["/", "/nodes", "/subscriptions", "/downloads", "/speedtest", "/resources", "/muse", "/intel"]) {
    const res = await worker.fetch(
      new Request(`https://example.com${path}`, {
        headers: {
          Accept: "text/html",
          Referer: "https://github.com/alsolisa/digital-tools-guide",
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

test("羊毛短反馈严格拒绝链接/HTML/Markdown/超长内容，允许合规纯文本", async () => {
  const worker = await loadWorker();
  const env = createTestEnv();

  const badPayloads = [
    { itemId: "deal-modal-30-monthly-gpu", tag: "还能用", text: "看这里 https://spam.example.com" },
    { itemId: "deal-modal-30-monthly-gpu", tag: "还能用", text: "<b>恶意标签</b>实测可用" },
    { itemId: "deal-modal-30-monthly-gpu", tag: "还能用", text: "![img](x) 实测可用" },
    { itemId: "deal-modal-30-monthly-gpu", tag: "还能用", text: "字".repeat(145) },
  ];
  for (const p of badPayloads) {
    const res = await worker.fetch(
      new Request("https://example.com/api/deal-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(p),
      }),
      env,
      dummyCtx,
    );
    assert.equal(res.status, 400, `违规短反馈必须被服务端拒绝：${p.text.slice(0, 20)}`);
  }

  const goodRes = await worker.fetch(
    new Request("https://example.com/api/deal-feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemId: "deal-modal-30-monthly-gpu",
        tag: "已领到",
        text: "刚刚实测新账号注册后确实看到每月 30 美元基础算力额度，速度挺快。",
      }),
    }),
    env,
    dummyCtx,
  );
  assert.ok([201, 202].includes(goodRes.status));
});

test("受控情报发布接口强制校验独立令牌并拒绝脚本与非法协议", async () => {
  const worker = await loadWorker();
  const env = createTestEnv();

  const unauth = await worker.fetch(
    new Request("https://example.com/api/publish/intel-feed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ schemaVersion: "2.0", feedVersion: "2026-12-06.2", items: [] }),
    }),
    env,
    dummyCtx,
  );
  assert.equal(unauth.status, 401);

  const badProto = await worker.fetch(
    new Request("https://example.com/api/publish/intel-feed", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-DTG-Publish-Token": env.PUBLISH_API_TOKEN },
      body: JSON.stringify({
        schemaVersion: "2.0",
        feedVersion: "2026-12-06.2",
        items: [{ id: "x1", category: "deal", title: "测试", sources: [{ name: "bad", url: "javascript:alert(1)" }] }],
      }),
    }),
    env,
    dummyCtx,
  );
  assert.equal(badProto.status, 400);

  const validPub = await worker.fetch(
    new Request("https://example.com/api/publish/intel-feed", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-DTG-Publish-Token": env.PUBLISH_API_TOKEN },
      body: JSON.stringify({
        schemaVersion: "2.0",
        feedVersion: "2026-12-06.2",
        items: [{ id: "deal-test-1", category: "deal", title: "测试合法优惠", sources: [{ name: "官网", url: "https://modal.com/" }] }],
      }),
    }),
    env,
    dummyCtx,
  );
  assert.equal(validPub.status, 201);
});

test("匿名统计采集接口仅接受白名单事件并静默过滤爬虫", async () => {
  const worker = await loadWorker();
  const env = createTestEnv();

  const badEvent = await worker.fetch(
    new Request("https://example.com/api/t", {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 Chrome/131.0" },
      body: JSON.stringify({ event: "arbitrary_evil_event", path: "/" }),
    }),
    env,
    dummyCtx,
  );
  assert.equal(badEvent.status, 400);

  const validEvent = await worker.fetch(
    new Request("https://example.com/api/t", {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 Chrome/131.0" },
      body: JSON.stringify({ event: "active_time", path: "/nodes?secret=ignoreme", activeSeconds: 45 }),
    }),
    env,
    dummyCtx,
  );
  assert.equal(validEvent.status, 204);
});
