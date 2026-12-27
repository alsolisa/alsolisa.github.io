import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}-${Math.random()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("全部核心保留页面返回 200 且显示统一品牌", async () => {
  const routes = [
    "/", "/benchmarks", "/subscriptions", "/oracle",
    "/ai", "/ai/chatgpt", "/ai/claude", "/ai/gemini", "/ai/grok", "/ai/perplexity",
    "/status", "/standards", "/feedback",
    "/about", "/methodology", "/search", "/faq", "/privacy", "/disclosure", "/changelog",
  ];
  for (const route of routes) {
    const response = await render(route);
    assert.equal(response.status, 200, `${route} 应返回 200`);
    const html = await response.text();
    assert.match(html, /数字工具指南/, `${route} 应显示统一品牌`);
  }
});

test("首页包含 4 大核心栏目、自动榜单快照与无代理/无 Default Fallback", async () => {
  const home = await (await render("/")).text();
  for (const text of ["AI 模型排行榜", "AI 共享订阅", "AI 入门与对比", "永久免费云服务器", "自动榜单快照"]) {
    assert.match(home, new RegExp(text), `首页缺少 ${text}`);
  }
  assert.doesNotMatch(home, /机场|西部数据|奶昔|WestData|Nexitally|FlClash|WireGuard|备用节点|4K\s*YouTube|无审查|Default Fallback|href="\/nodes|href="\/speedtest|href="\/muse|href="\/intel/);
});

test("双榜页、GamsGo 精选与中性 Oracle 页全部符合边界", async () => {
  const benchmarks = await (await render("/benchmarks")).text();
  assert.match(benchmarks, /Artificial Analysis/);
  assert.match(benchmarks, /Arena/);
  assert.match(benchmarks, /人工智能分析指数总览图/);
  assert.match(benchmarks, /两个榜有什么区别/);
  assert.match(benchmarks, /https:\/\/arena\.ai\/leaderboard/);
  const snapshot = JSON.parse(await readFile(new URL("../data/auto-sync.json", import.meta.url), "utf8"));
  for (const row of (snapshot.artificialAnalysisLeaderboard?.rows || []).slice(0, 5)) {
    const clean = row.model.replace(/,\s*Default Fallback/i, "").trim();
    assert.match(benchmarks, new RegExp(clean.replace(/[()[\].+*?^$|]/g, "\\$&")));
  }

  const subscriptions = await (await render("/subscriptions")).text();
  for (const name of ["ChatGPT", "Codex", "Claude", "Perplexity AI", "Google Antigravity", "Gemini", "Cursor", "Grok"]) {
    assert.match(subscriptions, new RegExp(name), `GamsGo 页缺少 AI 订阅 ${name}`);
  }
  assert.match(subscriptions, /RWSY8/);
  assert.match(subscriptions, /Support@gamsgo\.com/);
  assert.match(subscriptions, /BTzCM/);

  const oracle = await (await render("/oracle")).text();
  assert.match(oracle, /https:\/\/www\.oracle\.com\/cloud\/free\//);
  assert.match(oracle, /10 TB/);
  assert.match(oracle, /2\s*核\s*12G|2核 12G/);
  assert.match(oracle, /1,500 OCPU/);
  assert.match(oracle, /PAYG/);
  assert.match(oracle, /VM\.Standard\.A1\.Flex/);
  assert.doesNotMatch(oracle, /WireGuard|备用节点|备用网络|4K\s*YouTube|机场|cloud\.oracle\.com\/networking\/vcns|最高 4\s*核\s*24G|3000 OCPU/);
});

test("已移除的高风险路由与旧栏目均返回 404", async () => {
  for (const removed of ["/nodes", "/speedtest", "/downloads", "/apps", "/stores", "/resources", "/muse", "/muse/shop", "/intel", "/this-page-does-not-exist"]) {
    const response = await render(removed);
    assert.equal(response.status, 404, `${removed} 应返回 404`);
  }
});
