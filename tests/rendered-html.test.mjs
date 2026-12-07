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

test("全部核心页面与保留详情页返回 200 且显示统一品牌", async () => {
  const routes = [
    "/", "/nodes", "/speedtest", "/benchmarks", "/subscriptions",
    "/resources", "/oracle",
    "/ai", "/ai/chatgpt", "/ai/claude", "/ai/gemini", "/ai/grok", "/ai/perplexity",
    "/apps", "/apps/youtube", "/apps/x", "/apps/tiktok",
    "/downloads", "/stores", "/status", "/standards", "/feedback",
    "/about", "/methodology", "/search", "/faq", "/privacy", "/disclosure", "/changelog",
  ];
  for (const route of routes) {
    const response = await render(route);
    assert.equal(response.status, 200, `${route} 应返回 200`);
    const html = await response.text();
    assert.match(html, /数字工具指南/, `${route} 应显示统一品牌`);
  }
});

test("首页包含 8 大核心栏目、自动榜单快照与访问边界说明且无 Muse/情报入口", async () => {
  const home = await (await render("/")).text();
  for (const text of ["机场与客户端", "线路测速", "下载中心", "常用应用", "AI 共享订阅", "AI 榜单", "自由模型与生图", "永久免费云服务器", "自动榜单快照", "本站自己", "站外链接"]) {
    assert.match(home, new RegExp(text), `首页缺少 ${text}`);
  }
  assert.doesNotMatch(home, /悠兔|BoostNet|WgetCloud|href="\/muse|href="\/intel|今日情报/);
});

test("机场页只留西部数据与奶昔平级展示，无旧机场残留且奶昔已移除冗余下单前注意框", async () => {
  const nodes = await (await render("/nodes")).text();
  assert.match(nodes, /西部数据/);
  assert.match(nodes, /奶昔/);
  assert.match(nodes, /https:\/\/wd-gold\.net\/aff\.php\?aff=15433/);
  assert.match(nodes, /https:\/\/nxonearth\.com\/Main\.aspx/);
  assert.match(nodes, /不排第一第二/);
  assert.doesNotMatch(nodes, /悠兔|BoostNet|WgetCloud|tagss\.pro|推广入口待网络恢复后补齐/);
  for (const platform of ["Windows", "Android", "iPhone / iPad", "Mac"]) {
    assert.match(nodes, new RegExp(platform.replace(/\//g, "\\/")), `客户端切换缺少平台 ${platform}`);
  }
  assert.match(nodes, /Clash Verge Rev/);
  assert.match(nodes, /FlClash|Clash Meta for Android/);
});

test("测速页、双榜页、GamsGo 精选、AI 资源与 Oracle 全部符合边界", async () => {
  const speedtest = await (await render("/speedtest")).text();
  assert.match(speedtest, /开始测速/);
  assert.match(speedtest, /快速测速/);
  assert.match(speedtest, /https:\/\/www\.speedtest\.net\/zh-Hans\/result\/19988099286/);

  const benchmarks = await (await render("/benchmarks")).text();
  assert.match(benchmarks, /Artificial Analysis/);
  assert.match(benchmarks, /Arena/);
  assert.match(benchmarks, /人工智能分析指数总览图/);
  assert.match(benchmarks, /两个榜有什么区别/);
  assert.match(benchmarks, /https:\/\/arena\.ai\/leaderboard/);
  const snapshot = JSON.parse(await readFile(new URL("../data/auto-sync.json", import.meta.url), "utf8"));
  for (const row of (snapshot.artificialAnalysisLeaderboard?.rows || []).slice(0, 5)) {
    assert.match(benchmarks, new RegExp(row.model.replace(/[()[\].+*?^$|]/g, "\\$&")));
  }

  const subscriptions = await (await render("/subscriptions")).text();
  for (const name of ["ChatGPT", "Codex", "Claude", "Perplexity AI", "Google Antigravity", "Gemini", "Cursor", "Grok"]) {
    assert.match(subscriptions, new RegExp(name), `GamsGo 页缺少 AI 订阅 ${name}`);
  }
  assert.match(subscriptions, /RWSY8/);
  assert.match(subscriptions, /Support@gamsgo\.com/);
  assert.match(subscriptions, /BTzCM/);

  const resources = await (await render("/resources")).text();
  for (const name of ["Unlid", "Experiential Labs", "Venice AI", "Modal", "ImageFree", "exjqa3xd", "pnzcvc0y", "sXiiDk"]) {
    assert.match(resources, new RegExp(name), `AI 资源页缺少 ${name}`);
  }
  assert.doesNotMatch(resources, /modal\.com\/apps\/malei/);

  const oracle = await (await render("/oracle")).text();
  assert.match(oracle, /https:\/\/www\.oracle\.com\/cloud\/free\//);
  assert.match(oracle, /10 TB/);
  assert.match(oracle, /2\s*核\s*12G|2核 12G/);
  assert.match(oracle, /1,500 OCPU/);
  assert.match(oracle, /PAYG/);
  assert.match(oracle, /WireGuard/);
  assert.match(oracle, /VM\.Standard\.A1\.Flex/);
  assert.doesNotMatch(oracle, /cloud\.oracle\.com\/networking\/vcns|最高 4\s*核\s*24G|3000 OCPU/);
});

test("已移除的 Muse、情报及不存在页面均返回 404", async () => {
  for (const removed of ["/muse", "/muse/shop", "/intel", "/this-page-does-not-exist"]) {
    const response = await render(removed);
    assert.equal(response.status, 404, `${removed} 应返回 404`);
  }
});
