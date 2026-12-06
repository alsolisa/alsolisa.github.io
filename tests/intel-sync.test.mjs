import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import {
  localizeEnglishFrontier,
  mergeAndFinalizeIntelItems,
  parseRssFeed,
  parseTelegramPublicHtml,
  sanitizeHttpUrl,
  sanitizePlainText,
} from "../scripts/sync-intel-feed.mjs";

test("抓取文本净化会剥离脚本/HTML 并拒绝疑似密钥与危险协议", () => {
  assert.equal(sanitizePlainText("<script>alert(1)</script><b>Qwen 4</b> 发布"), "Qwen 4 发布");
  const fakeKey = ["sk", "proj", "1234567890abcdefghijklmnop"].join("-");
  assert.equal(sanitizePlainText(`泄露 ${fakeKey} 密钥`), "");
  assert.equal(sanitizeHttpUrl("javascript:alert(1)"), null);
  assert.equal(sanitizeHttpUrl("data:text/html,<svg>"), null);
  assert.equal(sanitizeHttpUrl("https://openai.com/news/rss.xml"), "https://openai.com/news/rss.xml");
});

test("多来源同一事件合并时会去重来源、保留首次发现时间并自动归档过期羊毛", () => {
  const previous = [
    {
      id: "frontier-openai-anthropic-cryptography-2026-12",
      version: 1,
      category: "ai-frontier",
      title: "旧标题",
      summary: "旧摘要",
      publishedDate: "2026-12-05",
      upstreamPublishedAt: "2026-12-05 17:00",
      firstSeenAt: "2026-12-05 18:00",
      lastVerifiedAt: "2026-12-05 18:00",
      status: "进行中",
      credibility: "单一来源待核实",
      sources: [{ name: "OpenAI 官方博客", url: "https://openai.com/index/a" }],
    },
  ];
  const candidates = [
    {
      id: "frontier-openai-anthropic-cryptography-2026-12",
      category: "ai-frontier",
      title: "OpenAI 与 Anthropic 联合发布密码学安全声明",
      summary: "两家官方确认联合声明",
      publishedDate: "2026-12-06",
      upstreamPublishedAt: "2026-12-06 09:00",
      firstSeenAt: "2026-12-06 10:00",
      lastVerifiedAt: "2026-12-06 10:00",
      status: "待核实",
      credibility: "单一来源待核实",
      sources: [{ name: "OpenAI 官方博客", url: "https://openai.com/index/joint-statement" }],
    },
    {
      id: "frontier-openai-anthropic-cryptography-2026-12",
      category: "ai-frontier",
      title: "OpenAI 与 Anthropic 联合发布密码学安全声明",
      summary: "两家官方确认联合声明",
      publishedDate: "2026-12-06",
      upstreamPublishedAt: "2026-12-06 09:00",
      firstSeenAt: "2026-12-06 10:00",
      lastVerifiedAt: "2026-12-06 10:00",
      status: "待核实",
      credibility: "单一来源待核实",
      sources: [{ name: "Anthropic 官方新闻", url: "https://www.anthropic.com/news/joint-statement" }],
    },
    {
      id: "deal-expired-sample",
      category: "deal",
      title: "已截止测试羊毛",
      summary: "此活动已于昨天截止",
      publishedDate: "2026-12-04",
      upstreamPublishedAt: "2026-12-04 10:00",
      firstSeenAt: "2026-12-04 11:00",
      lastVerifiedAt: "2026-12-06 10:00",
      expiresAt: "2026-12-05T00:00:00+08:00",
      status: "进行中",
      credibility: "官方确认",
      sources: [{ name: "官方活动页", url: "https://example.com/deal" }],
    },
  ];

  const merged = mergeAndFinalizeIntelItems(candidates, previous, Date.parse("2026-12-06T12:00:00+08:00"));
  assert.equal(merged.length, 2);

  const joint = merged.find((i) => i.id === "frontier-openai-anthropic-cryptography-2026-12");
  assert.equal(joint.sources.length, 2);
  assert.equal(joint.credibility, "多来源印证");
  assert.equal(joint.status, "进行中");
  assert.equal(joint.firstSeenAt, "2026-12-05 18:00");
  assert.equal(joint.version, 2);

  const expired = merged.find((i) => i.id === "deal-expired-sample");
  assert.equal(expired.status, "已过期");
});

test("RSS 与 Telegram 公开预览解析器能提取清晰标题与真实外链", () => {
  const rss = `<rss><channel><item><title><![CDATA[Zed Pro $5 试用]]></title><link>https://dashboard.zed.dev/</link><pubDate>Sat, 05 Dec 2026 00:00:00 GMT</pubDate><description>免信用卡试用 &lt;a href="https://zed.dev"&gt;官网&lt;/a&gt;</description></item></channel></rss>`;
  const parsedRss = parseRssFeed(rss);
  assert.equal(parsedRss.length, 1);
  assert.equal(parsedRss[0].title, "Zed Pro $5 试用");
  assert.equal(parsedRss[0].embeddedLinks[0], "https://zed.dev/");

  const tgHtml = `<div class="tgme_widget_message_wrap"><div class="tgme_widget_message_text"><b>OpenAI 发布数学预印本</b><br>正文细节内容 <a href="https://example.org/paper">原文</a></div><a href="https://t.me/kejiqu/5104"><time datetime="2026-12-05T10:25:32+00:00"></time></a></div>`;
  const msgs = parseTelegramPublicHtml(tgHtml);
  assert.equal(msgs.length, 1);
  assert.equal(msgs[0].boldTitle, "OpenAI 发布数学预印本");
  assert.equal(msgs[0].externalLinks[0], "https://example.org/paper");
});

test("英文官方公告中文本地化不会输出空标题且实时 intel-feed.json 仅含允许分类", async () => {
  const loc = localizeEnglishFrontier("Welcome Qwen 4: Cutting-edge intelligence on-device", "", "Hugging Face");
  assert.match(loc.title, /Qwen 4/);
  assert.equal(loc.frontierTag, "新模型");

  const feed = JSON.parse(await readFile(new URL("../data/intel-feed.json", import.meta.url), "utf8"));
  assert.equal(feed.schemaVersion, "2.0");
  assert.ok(feed.items.length >= 15, `实时情报库应至少包含 15 条去重条目，当前仅 ${feed.items.length} 条`);
  for (const item of feed.items) {
    assert.ok(["deal", "ai-frontier"].includes(item.category), `非法分类：${item.category}`);
    assert.ok(item.title.length >= 8, `标题过短：${item.title}`);
    assert.ok(item.sources.length >= 1, `缺少来源：${item.id}`);
    assert.doesNotMatch(item.title, /小店下单|拉满30次|Marlboro|AirPods|MH370|出】|出个/, `杂讯泄漏：${item.title}`);
  }
});
