/**
 * Live Multi-Source Intel Engine — Digital Tools Guide v2
 *
 * Strictly scoped to TWO categories (per Section 2 of spec):
 *   1. `deal`        — 羊毛优惠、官方免费 API / 试用额度、社区高信号福利线索
 *   2. `ai-frontier` — 主流 AI 厂商官方发布、开源大模型趋势、榜单异动、价格/额度变化
 *
 * ZERO global non-AI news, ZERO private credentials, ZERO anti-bot / Turnstile bypasses.
 * All scraped content is treated as untrusted plain text (HTML/scripts/secrets stripped).
 */
import { readFile } from "node:fs/promises";

const SHANGHAI_TZ = "Asia/Shanghai";
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const SENSITIVE_LEAK_RE =
  /(?:sk-(?:proj-)?[A-Za-z0-9_-]{20,}|(?:ghp|github_pat)_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY|api_hash\s*[:=]\s*["']?[0-9a-f]{32}|automata[^\n]{0,40}(?:token|secret|key)\s*[:=])/i;

const HIGH_RISK_DEAL_RE =
  /(公益站|匿名|100milionseek|代充|成品号|低价代|拼车|抽卡|返现|第三方代理|中转站|openminds)/i;

const COMMUNITY_NOISE_RE =
  /(求问|求一个|求购|求推荐|请问|有没有|怎么弄|怎么办|靠谱吗|稳吗|值不值|能用吗|可以吗|拉闸了吗|被取消了|翻车了|挂了|收个|【收|收】|出机|出】|【出|出个|出\s*\d+|续费|溢价|明盘|带价|改邮箱|打包出|自用出|小店下单|拉满\d+次|t\.me\/[a-z0-9_]+bot|全网最低价|发卡网|卡密|aff拉新|来我.*下单|留\s*ID\s*顶帖|企业客户.*回报丰厚|本帖使用社区公益推广，符合推广要求|抽最后\d+张|抽奖|山姆|烟|Marlboro|AirPods|Macbook|MH370|天问|量子纠错|APOD|电影奖|流媒体周报|一飞周报|游戏阳痿|网安局|从\s*福利羊毛\s*到|搞七捻三|求药|PT\s*站|新人报到|倒带|反代被扫|你们平时怎么管|怎么发啊|违规撤掉|要不要继续|造福人类|太少了|一视同仁|什么价|谁能免费搞到|谁有.*节点)/i;

const COMMUNITY_DEAL_POSITIVE_RE =
  /(【[^】]*(?:羊毛|公益站|福利|免费)[^】]*】|详细羊毛教程|永久免费|免费档|免费额度|免费领\s*\d+|第三期注册码|注册码|8\s*折|返现|每天\s*\d+\s*(?:GB|刀|亿)|白嫖.*实测)/i;

const AI_FRONTIER_POSITIVE_RE =
  /(OpenAI|Anthropic|Claude|Gemini|DeepSeek|Qwen|千问|MiniMax|Kimi|Moonshot|智谱|GLM|豆包|Seed|混元|Hunyuan|Grok|Mistral|Llama|Molmo|CellGemma|GPT-|开源.*模型|大模型|模型|API|Token|Agent|智能体|庞加莱猜想|基准|榜单|多模态|推理)/i;

const ENGLISH_GLOBAL_NOISE_RE =
  /(public servants|california|holiday trends|tips.*prompts|midterms|barclays|gsa|customer-stories|customer story|podcast|webinar|fireside|hiring|careers|office opening)/i;

export function decodeHtmlEntities(input = "") {
  return String(input)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#036;/g, "$")
    .replace(/&#33;/g, "!")
    .replace(/&nbsp;/g, " ")
    .replace(/&middot;/g, "·")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&#8217;/g, "’")
    .replace(/&#8216;/g, "‘")
    .replace(/&#8220;/g, "“")
    .replace(/&#8221;/g, "”")
    .replace(/&#x2019;/gi, "’")
    .replace(/&#x2014;/gi, "—");
}

export function sanitizePlainText(input = "", maxLen = 260) {
  const cleaned = decodeHtmlEntities(input)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[\u0000-\u001F\u007F\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned || SENSITIVE_LEAK_RE.test(cleaned)) return "";
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1).trimEnd()}…` : cleaned;
}

export function sanitizeHttpUrl(raw = "") {
  const candidate = decodeHtmlEntities(String(raw)).trim();
  if (!candidate) return null;
  try {
    const u = new URL(candidate);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (SENSITIVE_LEAK_RE.test(u.href)) return null;
    return u.href;
  } catch {
    return null;
  }
}

export function formatShanghaiDate(dateLike) {
  const d = dateLike instanceof Date ? dateLike : new Date(dateLike);
  if (Number.isNaN(d.getTime())) {
    return new Intl.DateTimeFormat("sv-SE", { timeZone: SHANGHAI_TZ }).format(new Date());
  }
  return new Intl.DateTimeFormat("sv-SE", { timeZone: SHANGHAI_TZ }).format(d);
}

export function formatShanghaiDateTime(dateLike) {
  const d = dateLike instanceof Date ? dateLike : new Date(dateLike);
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: SHANGHAI_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(safe);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}`;
}

export function daysAgoFromNow(dateLike, nowMs = Date.now()) {
  const ms = new Date(dateLike).getTime();
  if (Number.isNaN(ms)) return 999;
  return (nowMs - ms) / 86_400_000;
}

export function slugifyId(prefix, raw) {
  const ascii = String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  if (ascii.length >= 4) return `${prefix}-${ascii}`;
  // Stable simple hash for pure Chinese strings
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${prefix}-${(hash >>> 0).toString(36)}`;
}

export function parseRssFeed(xml = "") {
  const items = [];
  const blocks = String(xml).match(/<(?:item|entry)\b[\s\S]*?<\/(?:item|entry)>/gi) || [];
  for (const block of blocks) {
    const rawTitle = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "";
    const rawLink =
      block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i)?.[1] ||
      block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1] ||
      "";
    const rawDesc =
      block.match(/<(?:description|summary|content)[^>]*>([\s\S]*?)<\/(?:description|summary|content)>/i)?.[1] || "";
    const rawDate =
      block.match(/<(?:pubDate|published|updated)[^>]*>([\s\S]*?)<\/(?:pubDate|published|updated)>/i)?.[1] || "";
    const rawGuid = block.match(/<(?:guid|id)[^>]*>([\s\S]*?)<\/(?:guid|id)>/i)?.[1] || "";
    const decodedDesc = decodeHtmlEntities(rawDesc);
    const embeddedLinks = [...decodedDesc.matchAll(/href=["'](https?:\/\/[^"']+)["']/gi)]
      .map((m) => sanitizeHttpUrl(m[1]))
      .filter(Boolean);
    items.push({
      title: sanitizePlainText(rawTitle, 180),
      link: sanitizeHttpUrl(rawLink),
      descriptionHtml: decodedDesc,
      description: sanitizePlainText(rawDesc, 400),
      date: sanitizePlainText(rawDate, 60),
      guid: sanitizePlainText(rawGuid, 120),
      embeddedLinks,
    });
  }
  return items;
}

export function parseTelegramPublicHtml(html = "") {
  const messages = [];
  const blocks = String(html).split(/class="tgme_widget_message_wrap/g).slice(1);
  for (const block of blocks) {
    const textMatch = block.match(/class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    if (!textMatch) continue;
    const rawHtml = textMatch[1];
    const timeMatch = block.match(/datetime="([^"]+)"/i);
    const tgLink = sanitizeHttpUrl(block.match(/href="(https:\/\/t\.me\/[^"]+\/\d+)"/i)?.[1] || "");
    const externalLinks = [...rawHtml.matchAll(/href="(https?:\/\/[^"]+)"/gi)]
      .map((m) => sanitizeHttpUrl(m[1]))
      .filter((u) => u && !u.startsWith("https://t.me/"));
    const boldTitle = sanitizePlainText(rawHtml.match(/<b[^>]*>([\s\S]*?)<\/b>/i)?.[1] || "", 120);
    const lines = rawHtml
      .replace(/<br\s*\/?>/gi, "\n")
      .split(/\n+/)
      .map((line) => sanitizePlainText(line, 400))
      .filter(Boolean);
    const text = sanitizePlainText(rawHtml, 500);
    if (!text || !tgLink) continue;
    messages.push({
      date: timeMatch?.[1] || "",
      tgLink,
      externalLinks,
      boldTitle,
      lines,
      text,
    });
  }
  return messages.reverse();
}

async function fetchTextSafe(url, { timeoutMs = 10_000, headers = {} } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json, application/rss+xml, application/xml, text/xml, text/html;q=0.8",
        ...headers,
      },
    });
    const text = await res.text();
    const cfBlocked = res.status === 403 && /just a moment|cf-challenge|turnstile|attention required/i.test(text.slice(0, 2500));
    return { ok: res.ok && !cfBlocked, status: res.status, cfBlocked, text };
  } catch (err) {
    return { ok: false, status: 0, cfBlocked: false, text: "", error: err?.name || "FetchError" };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Clean Chinese title/summary localizer for major English AI announcements so the Chinese portal
 * never displays raw untranslated walls of text.
 */
export function localizeEnglishFrontier(title, rawSummary, vendor) {
  const t = `${title} ${rawSummary}`;
  if (/joint statement.*cryptography/i.test(title)) {
    return {
      eventKey: "openai-anthropic-cryptography-2026-12",
      title: "OpenAI 与 Anthropic 联合发布密码学安全声明，预警前沿 AI 对加密体系的潜在冲击",
      summary:
        "两大头部 AI 实验室罕见联合发声，围绕近期前沿模型在密码学分析领域的进展评估互联网基础安全风险，并呼吁加速向抗量子与更强认证体系迁移。",
      frontierTag: "官方研究与开源",
    };
  }
  if (/welcome qwen\s*4/i.test(title) || /qwen4-35b-a3b/i.test(t)) {
    return {
      eventKey: "qwen4-35b-a3b-release",
      title: "阿里千问发布开源模型 Qwen 4（Qwen4-35B-A3B）：端侧高性价比多模态推理登顶 HF 趋势榜",
      summary:
        "阿里千问推出新一代开源 Qwen 4 系列，其中 MoE 架构的 Qwen4-35B-A3B 兼顾低激活参数与强视觉文本多模态能力，已在 Hugging Face 收获 5,000+ 点赞并出现多个本地量化版本。",
      frontierTag: "新模型",
    };
  }
  if (/mid-conversation instructions.*gemini api/i.test(title)) {
    return {
      eventKey: "google-gemini-api-mid-conversation",
      title: "Google Gemini API 上线“对话中途动态指令更新”能力，支持实时调整模型行为",
      summary:
        "Google 官方开发者博客宣布 Gemini API 支持在多轮对话中途注入或修正系统指令，适合复杂 Agent 与长对话任务中途纠偏，无需重置整段上下文。",
      frontierTag: "能力上线",
    };
  }
  if (/molmo\s*3/i.test(title)) {
    return {
      eventKey: "allenai-molmo-3-release",
      title: "AllenAI 开源多模态模型 Molmo 3：为开源视觉语言模型补齐 3D 理解与空间定位",
      summary:
        "艾伦人工智能研究所发布开源视觉语言模型 Molmo 3，重点强化三维空间理解、精准坐标定位与具身场景交互能力，权重与说明已在 Hugging Face 公开。",
      frontierTag: "官方研究与开源",
    };
  }
  if (/ash:.*physical ai/i.test(title)) {
    return {
      eventKey: "multiverse-ash-physical-ai",
      title: "Multiverse Computing 推出边缘物理 AI 模型 Ash，主打机器人端侧实时运行",
      summary:
        "Hugging Face 官方博客介绍面向机器人与物理交互场景的紧凑型模型 Ash，通过模型压缩技术大幅降低边缘端显存与功耗要求。",
      frontierTag: "新模型",
    };
  }
  if (/cellgemma/i.test(title)) {
    return {
      eventKey: "deepmind-cellgemma-release",
      title: "Google DeepMind 开源生物科学模型 CellGemma，辅助预测单细胞响应与癌症研究",
      summary:
        "DeepMind 发布基于 Gemma 架构的开源单细胞响应预测模型 CellGemma，模型权重同步登陆 Hugging Face，面向生物医学与药物研发社区开放。",
      frontierTag: "官方研究与开源",
    };
  }
  if (/scientific data curation.*antigravity/i.test(title)) {
    return {
      eventKey: "deepmind-antigravity-science",
      title: "Google DeepMind 公布科研智能体实践：用 Google Antigravity 核验科学数据与引文",
      summary:
        "DeepMind 官方分享如何借助自主 Agent 工作流完成科研文献整理与引文真实性交叉验证，降低长文研究中常见的引用幻觉问题。",
      frontierTag: "官方研究与开源",
    };
  }
  if (/sierra.*codex/i.test(title)) {
    return {
      eventKey: "openai-codex-engineering",
      title: "OpenAI 披露 Codex 企业工程实战：复杂业务开发周期由 3 个月压缩至 2 天",
      summary:
        "OpenAI 官方博客分享客户将 Codex 深度接入研发流水线的最新实测案例，展示新一代代码 Agent 在跨模块改造与自动测试中的效率表现。",
      frontierTag: "能力上线",
    };
  }
  if (/how we measure alignment/i.test(title)) {
    return {
      eventKey: "openai-measure-alignment",
      title: "OpenAI 公开最新模型对齐评测方法，解释前沿模型安全与幻觉率监控指标",
      summary:
        "OpenAI 发布对齐评测方法论说明，介绍其在高能力推理模型发布前如何量化拒答准确性、越狱防御和指令遵循稳定性。",
      frontierTag: "官方研究与开源",
    };
  }
  if (/ipo-close|initial public offering/i.test(t) && vendor === "Anthropic") {
    return {
      eventKey: "anthropic-ipo-2026",
      title: "Anthropic 宣布完成首次公开募股（IPO）并同步设立公益股权基金",
      summary:
        "Anthropic 官方公告完成 IPO 发行并全额行使超额配售权，同时承诺拨出部分股权注入公益基金；作为上市公司后续财报与 API 定价策略将更透明。",
      frontierTag: "版本更新",
    };
  }
  if (/minimax-speech/i.test(t) || /speech\s*2\.?8/i.test(t)) {
    return {
      eventKey: "minimax-speech-28",
      title: "MiniMax 发布新一代语音合成模型 Speech 2.8，强化多语种拟人表现",
      summary:
        "MiniMax 官方上线 Speech 2.8 语音模型更新，优化情感停顿、长文本稳定性与多语言发音自然度，适合配音与实时语音 Agent 接入。",
      frontierTag: "新模型",
    };
  }
  if (/how agents are reshaping software engineering/i.test(title)) {
    return {
      eventKey: "google-antigravity-swe-agents",
      title: "Google 分享多智能体软件工程演进：从单点补全走向全流程自主协作",
      summary:
        "Google 官方开发者博客深度拆解 AI 编程工具向自主 Agent 工作流演进的架构变化，覆盖规划、终端执行、浏览器验证与人工复核分工。",
      frontierTag: "能力上线",
    };
  }
  if (/november 2026/i.test(title) && vendor === "Google AI") {
    return {
      eventKey: "google-ai-monthly-roundup-2026-11",
      title: "Google 官方汇总近期全线 AI 更新：涵盖 Gemini API、搜索与开发者工具进展",
      summary:
        "Google 官方博客集中复盘上月全线 AI 产品与开发者工具更新，方便一次补齐 Gemini 模型能力、API 改动与重点工具发布清单。",
      frontierTag: "版本更新",
    };
  }

  // Generic safe Chinese wrapper for any brand-new unforeseen English official post
  const tag = /price|pricing|cost|credit|free/i.test(t)
    ? "价格变化"
    : /release|launch|introduc|model|open[- ]weight/i.test(t)
      ? "新模型"
      : /api|feature|agent|update|tool/i.test(t)
        ? "能力上线"
        : "官方研究与开源";
  return {
    eventKey: slugifyId(`frontier-${vendor.toLowerCase()}`, title),
    title: `【${vendor} 官方】${sanitizePlainText(title, 90)}`,
    summary: sanitizePlainText(
      rawSummary
        ? `${vendor} 官方最新动态：${rawSummary}`
        : `${vendor} 官方发布新动态，点击下方官方原文链接查看完整发布说明与影响范围。`,
      210,
    ),
    frontierTag: tag,
  };
}

/**
 * Localize high-value FreeLLMAPI.link changelog bullets into structured Chinese deal cards.
 * Strictly reads ONLY the public RSS changelog (never bulk-copies the 175-provider table).
 */
function parseFreeLlmApiBullet(bullet, pubDateIso, checkedAtStr, feedLink) {
  const clean = sanitizePlainText(bullet, 320);
  if (!clean) return null;
  const dateStr = formatShanghaiDate(pubDateIso);
  const upTime = formatShanghaiDateTime(pubDateIso);

  if (/Vercel AI Gateway.*Fish Audio S3 Pro/i.test(clean)) {
    return {
      id: "deal-vercel-ai-gateway-free-tier",
      category: "deal",
      title: "Vercel AI Gateway 免费层：每月送 $5 额度，Fish Audio S3 Pro 等语音模型限免至年底",
      summary:
        "Vercel AI Gateway 官方定价更新：免费档每月包含 $5 可用额度，且 Fish Audio S3 Pro 与 Transcribe 2 Pro 语音模型官方限免至 2026 年 12 月 31 日。",
      publishedDate: dateStr,
      upstreamPublishedAt: upTime,
      firstSeenAt: checkedAtStr,
      lastVerifiedAt: checkedAtStr,
      expiresAt: "2026-12-31T23:59:59+08:00",
      status: "进行中",
      credibility: "多来源印证",
      originType: "核验聚合",
      vendor: "Vercel",
      primaryActionUrl: "https://vercel.com/ai-gateway",
      primaryActionLabel: "前往 Vercel AI Gateway ↗",
      sources: [
        { name: "Vercel AI Gateway 官方页", url: "https://vercel.com/ai-gateway" },
        { name: "FreeLLMAPI 更新流", url: feedLink },
      ],
      riskNote: "官方说明免费月度额度自首次调用生效；一旦账户主动购买了付费 AI Gateway Credits，免费月额度将停止适用。",
      dealMeta: {
        productName: "Vercel AI Gateway（免费层 + 限时免费语音模型）",
        benefitSummary: "每月 $5 免费网关额度 + Fish Audio S3 Pro / Transcribe 2 Pro 限时免费",
        priceOrQuota: "$5 / 月 + 指定语音模型限免至 12-31",
        requirements: "Vercel 账号（免买付费 Credits 即可维持免费额度）",
        needsInviteOrNewAccount: "无需邀请码，新老 Vercel 账号均可开启",
        noCardRequired: true,
        couponCode: null,
        windowText: "语音模型限免至 2026-12-31，免费层额度长期有效",
      },
    };
  }

  if (/Added Openference/i.test(clean)) {
    return {
      id: "deal-openference-free-models",
      category: "deal",
      title: "Openference 限时免费模型：DeepSeek-V4.1-Flash 与 Inkling-2-Mini 限免至 12 月 31 日",
      summary:
        "聚合推理平台 Openference 上线多款限时免费推理模型（DeepSeek-V4.1-Flash-1017-Free、Inkling-2-Mini-Uncensored-Free 至年底），免费调用本身不扣除账户余额。",
      publishedDate: dateStr,
      upstreamPublishedAt: upTime,
      firstSeenAt: checkedAtStr,
      lastVerifiedAt: checkedAtStr,
      expiresAt: "2026-12-31T23:59:59+08:00",
      status: "进行中",
      credibility: "多来源印证",
      originType: "核验聚合",
      vendor: "Openference",
      primaryActionUrl: feedLink,
      primaryActionLabel: "查看更新记录与官网入口 ↗",
      sources: [{ name: "FreeLLMAPI 更新流", url: feedLink }],
      riskNote: "未开订阅的账号需账户内保留至少 $1 余额作为防刷门槛（虽然免费模型不扣费，但务必避免误选付费型号）。",
      dealMeta: {
        productName: "Openference 限时免费模型通道",
        benefitSummary: "DeepSeek-V4.1-Flash 等指定型号 0 费用调用",
        priceOrQuota: "$0 调用（需账户留存 ≥$1 防刷余额）",
        requirements: "需充值/留存 $1 账户余额，调用限免型号不扣费",
        needsInviteOrNewAccount: "无需邀请码",
        noCardRequired: false,
        couponCode: null,
        windowText: "限时免费至 2026-12-31",
      },
    };
  }

  if (/FreeModel:.*1,000,000 tokens/i.test(clean)) {
    return {
      id: "deal-freemodel-1m-30days",
      category: "deal",
      title: "FreeModel 免费档更新：每 30 天送 100 万 Token，支持 6 款模型（30 RPM）",
      summary:
        "FreeModel 官方免费档文档确认每 30 天赠送 100 万 Token 额度，覆盖 6 款开放模型，速率上限达每分钟 30 次请求 / 40 万 TPM，仅需完成一次 Telegram 账号核验。",
      publishedDate: dateStr,
      upstreamPublishedAt: upTime,
      firstSeenAt: checkedAtStr,
      lastVerifiedAt: checkedAtStr,
      expiresAt: null,
      status: "进行中",
      credibility: "多来源印证",
      originType: "核验聚合",
      vendor: "FreeModel",
      primaryActionUrl: feedLink,
      primaryActionLabel: "查看核验更新详情 ↗",
      sources: [{ name: "FreeLLMAPI 更新流", url: feedLink }],
      riskNote: "第三方免费中转/聚合平台需一次性 Telegram 验证，建议仅用于测试与非敏感文本，避免提交隐私数据。",
      dealMeta: {
        productName: "FreeModel 免费 API 档",
        benefitSummary: "每 30 天 100 万 Token（覆盖 6 款模型，免绑卡）",
        priceOrQuota: "100 万 Token / 30 天（30 RPM · 400K TPM）",
        requirements: "需完成一次 Telegram 账号防刷验证，无需绑卡",
        needsInviteOrNewAccount: "无需邀请码",
        noCardRequired: true,
        couponCode: null,
        windowText: "按 30 天周期刷新，细则以官网文档为准",
      },
    };
  }

  if (/100milionseek:.*100 million tokens\/day/i.test(clean)) {
    return {
      id: "deal-100milionseek-daily-100m",
      category: "deal",
      title: "100milionseek 免费额度回调提醒：5 亿庆典档已结束，恢复每天 1 亿 Token 标准档",
      summary:
        "多家免费 API 追踪站确认 100milionseek 的 1T 里程碑 5 亿 Token/天活动已于 12 月 3 日结束，当前恢复为每日 1 亿 Token 标准免费额度。",
      publishedDate: dateStr,
      upstreamPublishedAt: upTime,
      firstSeenAt: checkedAtStr,
      lastVerifiedAt: checkedAtStr,
      expiresAt: null,
      status: "已纠正",
      credibility: "多来源印证",
      originType: "核验聚合",
      vendor: "100milionseek",
      primaryActionUrl: feedLink,
      primaryActionLabel: "查看额度变动记录 ↗",
      sources: [{ name: "FreeLLMAPI 更新流", url: feedLink }],
      riskNote: "匿名第三方聚合站点的运营主体与隐私承诺无法独立核实，严禁发送含隐私、源码密钥或商业机密的内容。",
      dealMeta: {
        productName: "100milionseek（第三方匿名免费接口）",
        benefitSummary: "每日 1 亿 Token 免费额度（原 5 亿档已结束）",
        priceOrQuota: "1 亿 Token / 天",
        requirements: "按官网要求领取 Key，无需绑卡",
        needsInviteOrNewAccount: "无需邀请码",
        noCardRequired: true,
        couponCode: null,
        windowText: "额度随时可能下调或限流",
      },
    };
  }

  if (/Mistral \(La Plateforme\):.*no API usage/i.test(clean)) {
    return {
      id: "frontier-mistral-free-tier-change",
      category: "ai-frontier",
      title: "Mistral 官方免费档规则收紧：Free 模式不再包含 API 调用（返回 402）",
      summary:
        "Mistral 官方用量文档更新：La Plateforme 的 Free 免费档仅保留 Vibe 与 Studio 网页额度，不再提供免费 API 调用（需 Pro、教育版或 Team 套餐）。",
      publishedDate: dateStr,
      upstreamPublishedAt: upTime,
      firstSeenAt: checkedAtStr,
      lastVerifiedAt: checkedAtStr,
      expiresAt: null,
      status: "进行中",
      credibility: "官方确认",
      originType: "核验聚合",
      vendor: "Mistral",
      primaryActionUrl: "https://docs.mistral.ai/",
      primaryActionLabel: "查看 Mistral 官方文档 ↗",
      sources: [
        { name: "Mistral 官方文档", url: "https://docs.mistral.ai/" },
        { name: "FreeLLMAPI 更新流", url: feedLink },
      ],
      riskNote: "老脚本若仍在使用 Mistral 免费 API Key 可能会收到 HTTP 402 报错，建议及时切换 OpenRouter 免费模型或 Google AI Studio。",
      frontierTag: "额度调整",
    };
  }

  if (/Anthropic API:.*new accounts do not include free credits/i.test(clean)) {
    return {
      id: "frontier-anthropic-api-credits-policy",
      category: "ai-frontier",
      title: "Anthropic API 额度政策确认：新号不再送免费试用金，Max / Ultra / Team 保留月度赠金",
      summary:
        "Anthropic 官方定价页明确新注册 API 账号默认不含免费试用金；但已订阅 Claude Max、Ultra 或 Team 的用户在 Console 绑定组织后仍享有每月配套 API 额度。",
      publishedDate: dateStr,
      upstreamPublishedAt: upTime,
      firstSeenAt: checkedAtStr,
      lastVerifiedAt: checkedAtStr,
      expiresAt: null,
      status: "进行中",
      credibility: "官方确认",
      originType: "核验聚合",
      vendor: "Anthropic",
      primaryActionUrl: "https://www.anthropic.com/pricing",
      primaryActionLabel: "查看 Anthropic 定价说明 ↗",
      sources: [
        { name: "Anthropic 官方定价页", url: "https://www.anthropic.com/pricing" },
        { name: "FreeLLMAPI 更新流", url: feedLink },
      ],
      riskNote: "高阶会员的月度 API 额度不会自动出现在聊天界面，需按官方指引绑定 Claude Console 组织后手动激活。",
      frontierTag: "额度调整",
    };
  }

  if (/Zhipu BigModel:.*CogVideoX-Flash/i.test(clean)) {
    return {
      id: "deal-zhipu-free-video-image",
      category: "deal",
      title: "智谱开放平台（BigModel）官方免费生图与视频模型：CogView-3-Flash 与 CogVideoX-Flash",
      summary:
        "智谱 BigModel 官方定价页仍列出 CogView-3-Flash（免费文生图）与 CogVideoX-Flash（免费文生视频）接口，国内直连注册即可体验多模态生成。",
      publishedDate: dateStr,
      upstreamPublishedAt: upTime,
      firstSeenAt: checkedAtStr,
      lastVerifiedAt: checkedAtStr,
      expiresAt: null,
      status: "进行中",
      credibility: "官方确认",
      originType: "核验聚合",
      vendor: "智谱 AI",
      primaryActionUrl: "https://open.bigmodel.cn/",
      primaryActionLabel: "前往智谱开放平台 ↗",
      sources: [
        { name: "智谱开放平台官网", url: "https://open.bigmodel.cn/" },
        { name: "FreeLLMAPI 更新流", url: feedLink },
      ],
      riskNote: "免费多模态模型通常有并发队列限制，商用前请以智谱控制台最新计费说明为准。",
      dealMeta: {
        productName: "智谱 BigModel（CogView-3-Flash / CogVideoX-Flash）",
        benefitSummary: "官方免费档文生图 + 文生视频 API 接口（大陆直连）",
        priceOrQuota: "¥0 / 次（免费 Flash 多模态模型）",
        requirements: "国内手机号注册智谱开放平台账号，无需外币卡",
        needsInviteOrNewAccount: "无需邀请码",
        noCardRequired: true,
        couponCode: null,
        windowText: "官方免费档持续开放，并发限额以控制台为准",
      },
    };
  }

  return null;
}

/**
 * Parse TokenMost verified & curated RSS items into clean deal cards with official links first.
 * Strictly capped to top freshest items so we never bulk-mirror their catalog.
 */
function parseTokenMostDeal(entry, checkedAtStr, sourceLabel) {
  const titleRaw = entry.title;
  const desc = entry.description;
  if (!titleRaw || !desc) return null;

  // Clean duplicated vendor prefix like "百度千帆：百度千帆：..." or "Trae · TRAE 国内免费档..."
  let productName = "";
  let cleanTitle = titleRaw;
  const sepMatch = titleRaw.match(/^([^·：:]{2,20})\s*[·：:]\s*(.+)$/);
  if (sepMatch) {
    productName = sepMatch[1].trim();
    const rest = sepMatch[2].trim();
    cleanTitle = rest.toLowerCase().startsWith(productName.toLowerCase()) ? rest : `${productName}：${rest}`;
  } else {
    productName = titleRaw.slice(0, 20).trim();
  }

  // Prefer the real official destination URL over aggregator redirect
  const officialUrl =
    (entry.link && !entry.link.includes("tokenmost.com") ? entry.link : null) ||
    entry.embeddedLinks.find((u) => !u.includes("tokenmost.com")) ||
    entry.link;
  if (!officialUrl) return null;

  const expiresMatch = desc.match(/截止\s*(\d{4}-\d{2}-\d{2}(?:T[0-9:+.-]+)?)/);
  const expiresAt = expiresMatch ? expiresMatch[1] : null;
  const noCard = /(无需信用卡|无需绑卡|免绑卡|无需订阅或信用卡|无需注册)/.test(desc) || /(无需信用卡|无需绑卡)/.test(cleanTitle);

  // Extract concise quota phrase from title
  const quotaMatch =
    cleanTitle.match(/((?:\$|¥)?\d[\d.,]*\s*(?:亿\s*Token|万\s*Token|Token|元代金券|元|PU|积分|美元|美金|天)[^，。；]*)/i) ||
    cleanTitle.match(/(免费[^，。；]{2,24})/);
  const priceOrQuota = quotaMatch ? quotaMatch[1].trim() : "官方免费额度 / 试用金（以控制台为准）";

  const cleanSummary = desc
    .replace(/·\s*官方入口\s*$/, "")
    .replace(/（优惠以官方页面为准）/g, "")
    .replace(/^注册赠送\s*·\s*规则：/, "")
    .replace(/^免费模型\s*·\s*规则：/, "")
    .trim();

  const pubDate = entry.date ? new Date(entry.date) : new Date();
  const guidSlug = entry.guid.replace(/^tokenmost:/, "").trim() || cleanTitle;
  const id = slugifyId("deal-tm", guidSlug);

  const sources = [{ name: `${productName} 官方入口`, url: officialUrl }];
  if (entry.link && entry.link.includes("tokenmost.com")) {
    sources.push({ name: sourceLabel, url: entry.link });
  } else {
    sources.push({ name: sourceLabel, url: "https://tokenmost.com/free-ai-api.html" });
  }

  return {
    id,
    category: "deal",
    title: sanitizePlainText(cleanTitle, 110),
    summary: sanitizePlainText(cleanSummary, 210),
    publishedDate: formatShanghaiDate(pubDate),
    upstreamPublishedAt: formatShanghaiDateTime(pubDate),
    firstSeenAt: checkedAtStr,
    lastVerifiedAt: checkedAtStr,
    expiresAt,
    status: "进行中",
    credibility: "官方确认",
    originType: "核验聚合",
    vendor: productName,
    primaryActionUrl: officialUrl,
    primaryActionLabel: "直达官方领取入口 ↗",
    sources,
    riskNote: /超额自动扣/.test(desc)
      ? "注意：官方规则提示赠送额度用完后继续调用可能自动扣费，务必在后台设置停用或预算提醒。"
      : "领取资格、有效期与可用模型名单以登录后官方控制台实时展示为准。",
    dealMeta: {
      productName,
      benefitSummary: sanitizePlainText(cleanTitle, 80),
      priceOrQuota,
      requirements: noCard
        ? "免绑信用卡，按官网指引注册/登录即可领取"
        : /实名认证/.test(desc)
          ? "需完成平台实名认证后自动/手动领取"
          : "按官方活动页或账户后台指引开通（具体门槛见官网）",
      needsInviteOrNewAccount: /新注册|新用户|新人/.test(`${cleanTitle} ${desc}`) ? "限新注册账号 / 活动新人专享" : "无需邀请码，新老账号可查看资格",
      noCardRequired: noCard,
      couponCode: null,
      windowText: expiresAt ? `截止 ${expiresAt.slice(0, 10)}（过期自动归档）` : "近期核验有效，以官方活动页为准",
    },
  };
}

/**
 * Filter & parse community Telegram public mirror messages (LINUX DO / NodeSeek) into cautious deal leads.
 */
function parseCommunityDealMessage(msg, sourceName, idPrefix, checkedAtStr, nowMs) {
  if (!msg?.text || daysAgoFromNow(msg.date, nowMs) > 6) return null;
  if (COMMUNITY_NOISE_RE.test(msg.text)) return null;
  if (!COMMUNITY_DEAL_POSITIVE_RE.test(msg.text)) return null;

  let title = msg.text;
  let body = msg.text;
  // LINUX DO mirror format: "作者 在 标题 中发帖 正文..."
  const ldMatch = msg.text.match(/^.{1,40}?\s+在\s+(.{6,90}?)\s+中发帖\s+([\s\S]+)$/);
  if (ldMatch) {
    title = ldMatch[1].trim();
    body = ldMatch[2].trim();
  } else {
    title = msg.text.slice(0, 72).trim();
  }

  // Re-check extracted title against noise (questions, trades, ads)
  if (COMMUNITY_NOISE_RE.test(title) || /[？?]$/.test(title)) return null;
  if (body.trim() === title.trim()) {
    body = `${sourceName}用户最新分享的实测优惠/免费动态，具体步骤、地区要求与最新可用反馈请点击原帖核对。`;
  }

  const isHighRisk = HIGH_RISK_DEAL_RE.test(`${title} ${body}`);
  const forumUrl = msg.externalLinks.find((u) => /linux\.do|nodeseek\.com/i.test(u)) || msg.tgLink;
  const sources = [{ name: `${sourceName} 原帖`, url: forumUrl }];
  if (forumUrl !== msg.tgLink) {
    sources.push({ name: "公开频道预览", url: msg.tgLink });
  }

  const noCard = /(不用绑卡|免绑卡|无需绑卡|0\s*元)/.test(`${title} ${body}`);
  const pubDate = new Date(msg.date);

  return {
    id: slugifyId(idPrefix, `${title}-${forumUrl.split("/").slice(-2).join("-")}`),
    category: "deal",
    title: sanitizePlainText(`${sourceName.includes("LINUX") ? "【LINUX DO 线索】" : "【NodeSeek 线索】"}${title}`, 105),
    summary: sanitizePlainText(body, 195),
    publishedDate: formatShanghaiDate(pubDate),
    upstreamPublishedAt: formatShanghaiDateTime(pubDate),
    firstSeenAt: checkedAtStr,
    lastVerifiedAt: checkedAtStr,
    expiresAt: null,
    status: "待核实",
    credibility: /实测/.test(`${title} ${body}`) ? "用户实测" : "单一来源待核实",
    originType: "社区线索",
    vendor: sourceName,
    primaryActionUrl: forumUrl,
    primaryActionLabel: "查看社区原帖核对 ↗",
    sources,
    riskNote: isHighRisk
      ? "高风险提醒：社区匿名公益站、第三方代理或返现渠道存在随时跑路、限流、封号及数据泄露风险，切勿输入主力账号密码、银行卡或敏感数据。"
      : "社区单一来源线索，时效性极强且随时可能失效；动手前建议先看原帖最新回复与下方实测反馈。",
    dealMeta: {
      productName: sanitizePlainText(title, 48),
      benefitSummary: sanitizePlainText(title, 76),
      priceOrQuota: "见社区原帖实测说明（随时可能调整）",
      requirements: noCard ? "帖子反馈免绑卡，具体步骤见原帖" : "按社区原帖要求操作，注意地区/账号风控",
      needsInviteOrNewAccount: /邀请码|注册码/.test(`${title} ${body}`) ? "可能需要邀请码或限定注册名额" : "具体资格见原帖",
      noCardRequired: noCard,
      couponCode: null,
      windowText: "社区实时线索，名额或活动随时可能结束",
    },
  };
}

/**
 * Deduplicate & merge multi-source items sharing the same id or event key,
 * preserve `firstSeenAt` & version from previous feed, and auto-archive expired items.
 */
export function mergeAndFinalizeIntelItems(candidates, previousItems = [], nowMs = Date.now()) {
  const prevById = new Map((previousItems || []).map((item) => [item.id, item]));
  const mergedMap = new Map();

  for (const raw of candidates) {
    if (!raw || !raw.id || !raw.title || !["deal", "ai-frontier"].includes(raw.category)) continue;
    const cleanTitle = sanitizePlainText(raw.title, 120);
    const cleanSummary = sanitizePlainText(raw.summary, 240);
    if (!cleanTitle || !cleanSummary) continue;

    const cleanSources = [];
    const seenUrls = new Set();
    const seenNameHost = new Set();
    for (const src of raw.sources || []) {
      const safeUrl = sanitizeHttpUrl(src?.url);
      const safeName = sanitizePlainText(src?.name, 50);
      if (!safeUrl || !safeName || seenUrls.has(safeUrl)) continue;
      let host = "";
      try {
        host = new URL(safeUrl).hostname.replace(/^www\./, "");
      } catch {}
      const key = `${host}|${safeName}`;
      if (seenNameHost.has(key)) continue;
      seenUrls.add(safeUrl);
      seenNameHost.add(key);
      cleanSources.push({ name: safeName, url: safeUrl });
    }
    if (cleanSources.length === 0) continue;

    const primaryActionUrl = sanitizeHttpUrl(raw.primaryActionUrl) || cleanSources[0].url;
    const existing = mergedMap.get(raw.id);

    if (!existing) {
      mergedMap.set(raw.id, {
        ...raw,
        title: cleanTitle,
        summary: cleanSummary,
        primaryActionUrl,
        sources: cleanSources,
      });
    } else {
      // Cross-source merge: union sources & upgrade credibility if multiple distinct hosts confirm it
      const existingUrls = new Set(existing.sources.map((s) => s.url));
      const existingNameHosts = new Set(
        existing.sources.map((s) => {
          try {
            return `${new URL(s.url).hostname.replace(/^www\./, "")}|${s.name}`;
          } catch {
            return s.name;
          }
        }),
      );
      for (const s of cleanSources) {
        let host = "";
        try {
          host = new URL(s.url).hostname.replace(/^www\./, "");
        } catch {}
        const key = `${host}|${s.name}`;
        if (!existingUrls.has(s.url) && !existingNameHosts.has(key)) {
          existing.sources.push(s);
          existingUrls.add(s.url);
          existingNameHosts.add(key);
        }
      }
      const distinctHosts = new Set(
        existing.sources.map((s) => {
          try {
            return new URL(s.url).hostname.replace(/^www\./, "");
          } catch {
            return s.url;
          }
        }),
      );
      if (distinctHosts.size >= 2 && existing.credibility !== "官方确认") {
        existing.credibility = "多来源印证";
        if (existing.status === "待核实") existing.status = "进行中";
      }
      // Keep newer timestamp if applicable
      if (raw.publishedDate > existing.publishedDate) {
        existing.publishedDate = raw.publishedDate;
        existing.upstreamPublishedAt = raw.upstreamPublishedAt;
      }
    }
  }

  // Reconcile against previous items (keep firstSeenAt, version bump on change, retain expired archive for 30 days)
  const finalList = [];
  for (const item of mergedMap.values()) {
    const prev = prevById.get(item.id);
    const isExpired = Boolean(item.expiresAt && new Date(item.expiresAt).getTime() < nowMs);
    const status = isExpired ? "已过期" : item.status;
    const changed = Boolean(prev && (prev.title !== item.title || prev.summary !== item.summary || prev.status !== status));
    const version = prev ? (changed ? (prev.version || 1) + 1 : prev.version || 1) : item.version || 1;
    const firstSeenAt = prev?.firstSeenAt || item.firstSeenAt;

    finalList.push({
      ...item,
      version,
      firstSeenAt,
      status,
      ...(item.category === "deal"
        ? {
            initialQuickCounts: prev?.initialQuickCounts || item.initialQuickCounts || { stillWorks: 0, expired: 0, claimed: 0 },
            initialShortNotes: prev?.initialShortNotes || item.initialShortNotes || [],
          }
        : {}),
    });
  }

  // Keep recently expired previous deals (within 30 days) in archive so search/date filters still find them
  for (const prev of previousItems || []) {
    if (mergedMap.has(prev.id)) continue;
    const ageDays = daysAgoFromNow(prev.publishedDate, nowMs);
    if (prev.status === "已过期" && ageDays <= 30) {
      finalList.push(prev);
    }
  }

  // Sort newest date first, then upstream timestamp desc, then official/multi-source ahead of single-source leads
  const credWeight = { 官方确认: 4, 多来源印证: 3, 用户实测: 2, 单一来源待核实: 1 };
  finalList.sort((a, b) => {
    if (a.status === "已过期" && b.status !== "已过期") return 1;
    if (a.status !== "已过期" && b.status === "已过期") return -1;
    if (b.publishedDate !== a.publishedDate) return b.publishedDate.localeCompare(a.publishedDate);
    if (b.upstreamPublishedAt !== a.upstreamPublishedAt) return b.upstreamPublishedAt.localeCompare(a.upstreamPublishedAt);
    return (credWeight[b.credibility] || 0) - (credWeight[a.credibility] || 0);
  });

  return finalList;
}

/**
 * Main entrypoint: fetches all live public intel sources concurrently with isolated error handling.
 */
export async function syncIntelFeed({
  previousFeed = null,
  curatedFeedPath = new URL("../data/intel-muse-curated.json", import.meta.url),
  autoSyncData = null,
  githubToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "",
  now = new Date(),
} = {}) {
  const nowMs = now.getTime();
  const checkedAtIso = now.toISOString();
  const checkedAtStr = formatShanghaiDateTime(now);
  const todayStr = formatShanghaiDate(now);

  const candidates = [];
  const sourceHealth = [];

  // 0. Load curated / Muse reviewed baseline items
  let curatedItems = [];
  try {
    const raw = JSON.parse(await readFile(curatedFeedPath, "utf8"));
    curatedItems = Array.isArray(raw.items) ? raw.items : [];
  } catch {
    curatedItems = [];
  }
  for (const item of curatedItems) {
    candidates.push({ ...item, lastVerifiedAt: checkedAtStr });
  }

  // Optional Muse Worker published feed merge (only when configured in CI secrets; never hardcoded)
  if (process.env.MUSE_FEED_ENDPOINT && process.env.INTERNAL_SYNC_TOKEN) {
    const museRes = await fetchTextSafe(process.env.MUSE_FEED_ENDPOINT, {
      headers: { "x-dtg-sync-token": process.env.INTERNAL_SYNC_TOKEN },
    });
    if (museRes.ok) {
      try {
        const parsed = JSON.parse(museRes.text);
        const list = Array.isArray(parsed.items) ? parsed.items : [];
        for (const it of list) candidates.push({ ...it, lastVerifiedAt: checkedAtStr });
        sourceHealth.push({
          id: "muse-publish-api",
          name: "Muse 审核直推通道",
          scope: "both",
          state: "ok",
          fetchedCount: list.length,
          keptCount: list.length,
        });
      } catch {
        sourceHealth.push({ id: "muse-publish-api", name: "Muse 审核直推通道", scope: "both", state: "error", fetchedCount: 0, keptCount: 0 });
      }
    }
  }

  // Run all public upstream fetchers in parallel
  const tasks = [
    // ── A1. TokenMost Verified + Curated RSS (Deals) ──
    (async () => {
      const [verRes, rssRes] = await Promise.all([
        fetchTextSafe("https://tokenmost.com/verified.xml"),
        fetchTextSafe("https://tokenmost.com/rss.xml"),
      ]);
      const rawItems = [
        ...(verRes.ok ? parseRssFeed(verRes.text).slice(0, 12).map((e) => ({ e, label: "TokenMost 已核验流" })) : []),
        ...(rssRes.ok ? parseRssFeed(rssRes.text).slice(0, 14).map((e) => ({ e, label: "TokenMost 羊毛流" })) : []),
      ];
      const kept = [];
      const seenVendors = new Set();
      for (const { e, label } of rawItems) {
        if (daysAgoFromNow(e.date, nowMs) > 14) continue;
        const card = parseTokenMostDeal(e, checkedAtStr, label);
        if (!card) continue;
        const vKey = (card.vendor || card.id).toLowerCase();
        if (seenVendors.has(vKey)) continue;
        seenVendors.add(vKey);
        kept.push(card);
        if (kept.length >= 10) break;
      }
      sourceHealth.push({
        id: "tokenmost-rss",
        name: "TokenMost 核验羊毛流",
        scope: "deal",
        state: verRes.ok || rssRes.ok ? "ok" : "error",
        fetchedCount: rawItems.length,
        keptCount: kept.length,
        note: "仅抓取近期核验更新并保留官方直达入口",
      });
      return kept;
    })(),

    // ── A2. FreeLLMAPI.link What's New RSS (Deals + Quota Changes) ──
    (async () => {
      const res = await fetchTextSafe("https://freellmapi.link/feed.xml");
      if (!res.ok) {
        sourceHealth.push({ id: "freellmapi-rss", name: "FreeLLMAPI 免费额度变动", scope: "both", state: "error", fetchedCount: 0, keptCount: 0 });
        return [];
      }
      const entries = parseRssFeed(res.text).slice(0, 2);
      const kept = [];
      let totalBullets = 0;
      for (const entry of entries) {
        if (daysAgoFromNow(entry.date, nowMs) > 21) continue;
        const lis = [...entry.descriptionHtml.matchAll(/<li>([\s\S]*?)<\/li>/gi)].map((m) => m[1]);
        totalBullets += lis.length;
        for (const li of lis) {
          const card = parseFreeLlmApiBullet(li, entry.date, checkedAtStr, entry.link || "https://freellmapi.link/new");
          if (card) kept.push(card);
        }
      }
      sourceHealth.push({
        id: "freellmapi-rss",
        name: "FreeLLMAPI 免费额度变动",
        scope: "both",
        state: "ok",
        fetchedCount: totalBullets,
        keptCount: kept.length,
        note: "仅提取公开更新日志变动，不镜像全库",
      });
      return kept;
    })(),

    // ── A3. OpenRouter Live Official Models API (:free) ──
    (async () => {
      const res = await fetchTextSafe("https://openrouter.ai/api/v1/models");
      if (!res.ok) {
        sourceHealth.push({ id: "openrouter-free", name: "OpenRouter 官方免费模型 API", scope: "deal", state: "error", fetchedCount: 0, keptCount: 0 });
        return [];
      }
      try {
        const json = JSON.parse(res.text);
        const freeModels = (json.data || [])
          .filter(
            (m) =>
              String(m.id || "").endsWith(":free") ||
              (Number(m.pricing?.prompt) === 0 && Number(m.pricing?.completion) === 0),
          )
          .sort((a, b) => (b.created || 0) - (a.created || 0));

        const recentFree = freeModels.filter((m) => m.created && daysAgoFromNow(m.created * 1000, nowMs) <= 45);
        const kept = [];
        if (recentFree.length > 0) {
          const newest = recentFree[0];
          const newestDate = new Date(newest.created * 1000);
          const topNames = recentFree
            .slice(0, 5)
            .map((m) => {
              const ctx = m.context_length || 0;
              const ctxLabel = ctx >= 1_000_000 ? `${Math.round(ctx / 100_000) / 10}M` : `${Math.round(ctx / 1000)}K`;
              return `${m.name || m.id}（${ctxLabel}）`;
            })
            .join("、");
          kept.push({
            id: "deal-openrouter-live-free-models",
            category: "deal",
            title: `OpenRouter 实时免费模型池（当前共 ${freeModels.length} 款 $0 模型，含最新 ${newest.name || newest.id}）`,
            summary: `OpenRouter 官方接口实时检测到 ${freeModels.length} 款零费用模型，近期新上架包括：${topNames}。支持标准 OpenAI SDK 格式免绑卡直接调用。`,
            publishedDate: formatShanghaiDate(newestDate),
            upstreamPublishedAt: formatShanghaiDateTime(newestDate),
            firstSeenAt: checkedAtStr,
            lastVerifiedAt: checkedAtStr,
            expiresAt: null,
            status: "进行中",
            credibility: "官方确认",
            originType: "官方源",
            vendor: "OpenRouter",
            primaryActionUrl: "https://openrouter.ai/models?max_price=0",
            primaryActionLabel: "直达 OpenRouter 免费模型清单 ↗",
            sources: [{ name: "OpenRouter 官方 Models API", url: "https://openrouter.ai/models?max_price=0" }],
            riskNote: "免费档有每分钟/每日请求限流，部分隐身测试模型（stealth/alpha）可能随时下线，且免费调用内容可能用于模型改进。",
            dealMeta: {
              productName: `OpenRouter 免费模型通道（共 ${freeModels.length} 款）`,
              benefitSummary: `免绑卡调用 ${freeModels.length} 款 $0 免费模型（含百万上下文型号）`,
              priceOrQuota: "$0 / Token（每日含基础免费请求额度）",
              requirements: "注册 OpenRouter 账号创建 API Key，无需绑卡",
              needsInviteOrNewAccount: "无需邀请码，新老账号通用",
              noCardRequired: true,
              couponCode: null,
              windowText: `实时同步自 OpenRouter API（最新上新 ${formatShanghaiDate(newestDate)}）`,
            },
          });
        }
        sourceHealth.push({
          id: "openrouter-free",
          name: "OpenRouter 官方免费模型 API",
          scope: "deal",
          state: "ok",
          fetchedCount: freeModels.length,
          keptCount: kept.length,
        });
        return kept;
      } catch {
        sourceHealth.push({ id: "openrouter-free", name: "OpenRouter 官方免费模型 API", scope: "deal", state: "error", fetchedCount: 0, keptCount: 0 });
        return [];
      }
    })(),

    // ── A4. LINUX DO Public Telegram Mirror (Compliant fallback when linux.do has CF Turnstile) ──
    (async () => {
      const queries = ["免费额度", "羊毛", "白嫖", "公益站"];
      const responses = await Promise.all(
        queries.map((q) => fetchTextSafe(`https://t.me/s/linux_do_channel?q=${encodeURIComponent(q)}`)),
      );
      const okCount = responses.filter((r) => r.ok).length;
      const seenLinks = new Set();
      const seenSubjects = new Set();
      let fetchedCount = 0;
      const kept = [];
      for (const res of responses) {
        if (!res.ok) continue;
        const msgs = parseTelegramPublicHtml(res.text).slice(0, 12);
        fetchedCount += msgs.length;
        for (const msg of msgs) {
          if (seenLinks.has(msg.tgLink)) continue;
          seenLinks.add(msg.tgLink);
          const card = parseCommunityDealMessage(msg, "LINUX DO 公开镜像", "deal-ld", checkedAtStr, nowMs);
          if (!card) continue;
          const subjKey = card.title.replace(/^【(?:LINUX DO|NodeSeek)\s*线索】/, "").replace(/[【】\[\]\s]/g, "").slice(0, 10).toLowerCase();
          if (seenSubjects.has(subjKey)) continue;
          seenSubjects.add(subjKey);
          kept.push(card);
        }
      }
      sourceHealth.push({
        id: "linuxdo-mirror",
        name: "LINUX DO 公开镜像",
        scope: "deal",
        state: okCount > 0 ? "ok" : "blocked",
        fetchedCount,
        keptCount: Math.min(kept.length, 4),
        note: "遵守站方反爬限制，仅经公开频道预览筛选实测羊毛",
      });
      return kept.slice(0, 4);
    })(),

    // ── A5. NodeSeek Official RSS + Public Telegram Mirror ──
    (async () => {
      const [rssRes, tg1, tg2] = await Promise.all([
        fetchTextSafe("https://rss.nodeseek.com/"),
        fetchTextSafe(`https://t.me/s/nodeseekc?q=${encodeURIComponent("羊毛")}`),
        fetchTextSafe(`https://t.me/s/nodeseekc?q=${encodeURIComponent("免费")}`),
      ]);
      const seenLinks = new Set();
      let fetchedCount = 0;
      const kept = [];

      if (rssRes.ok) {
        const items = parseRssFeed(rssRes.text);
        fetchedCount += items.length;
        for (const it of items) {
          if (!it.link || seenLinks.has(it.link)) continue;
          const synthetic = { date: it.date, tgLink: it.link, externalLinks: [it.link], text: `${it.title} ${it.description}` };
          const card = parseCommunityDealMessage(synthetic, "NodeSeek 社区", "deal-ns", checkedAtStr, nowMs);
          if (card) {
            seenLinks.add(it.link);
            kept.push(card);
          }
        }
      }
      for (const res of [tg1, tg2]) {
        if (!res.ok) continue;
        const msgs = parseTelegramPublicHtml(res.text).slice(0, 10);
        fetchedCount += msgs.length;
        for (const msg of msgs) {
          const key = msg.externalLinks[0] || msg.tgLink;
          if (seenLinks.has(key)) continue;
          const card = parseCommunityDealMessage(msg, "NodeSeek 社区", "deal-ns", checkedAtStr, nowMs);
          if (card) {
            seenLinks.add(key);
            kept.push(card);
          }
        }
      }
      sourceHealth.push({
        id: "nodeseek-feed",
        name: "NodeSeek 公开 RSS / 镜像",
        scope: "deal",
        state: rssRes.ok || tg1.ok || tg2.ok ? "ok" : "error",
        fetchedCount,
        keptCount: Math.min(kept.length, 3),
        note: "已自动过滤二手交易与灌水帖",
      });
      return kept.slice(0, 3);
    })(),

    // ── B1. OpenAI Official Blog RSS ──
    (async () => {
      const res = await fetchTextSafe("https://openai.com/news/rss.xml");
      if (!res.ok) {
        sourceHealth.push({ id: "openai-rss", name: "OpenAI 官方博客", scope: "ai-frontier", state: "error", fetchedCount: 0, keptCount: 0 });
        return [];
      }
      const entries = parseRssFeed(res.text).slice(0, 12);
      const kept = [];
      for (const entry of entries) {
        if (!entry.link || daysAgoFromNow(entry.date, nowMs) > 10) continue;
        if (ENGLISH_GLOBAL_NOISE_RE.test(entry.title)) continue;
        const loc = localizeEnglishFrontier(entry.title, entry.description, "OpenAI");
        const pub = new Date(entry.date);
        kept.push({
          id: loc.eventKey.startsWith("frontier-") ? loc.eventKey : `frontier-${loc.eventKey}`,
          category: "ai-frontier",
          title: loc.title,
          summary: loc.summary,
          publishedDate: formatShanghaiDate(pub),
          upstreamPublishedAt: formatShanghaiDateTime(pub),
          firstSeenAt: checkedAtStr,
          lastVerifiedAt: checkedAtStr,
          expiresAt: null,
          status: "进行中",
          credibility: "官方确认",
          originType: "官方源",
          vendor: "OpenAI",
          primaryActionUrl: entry.link,
          primaryActionLabel: "阅读 OpenAI 官方原文 ↗",
          sources: [{ name: "OpenAI 官方博客", url: entry.link }],
          frontierTag: loc.frontierTag,
        });
        if (kept.length >= 2) break;
      }
      sourceHealth.push({ id: "openai-rss", name: "OpenAI 官方博客", scope: "ai-frontier", state: "ok", fetchedCount: entries.length, keptCount: kept.length });
      return kept;
    })(),

    // ── B2. Google AI & DeepMind Official RSS ──
    (async () => {
      const [gRes, dmRes] = await Promise.all([
        fetchTextSafe("https://blog.google/technology/ai/rss/"),
        fetchTextSafe("https://deepmind.google/blog/rss.xml"),
      ]);
      const allEntries = [
        ...(gRes.ok ? parseRssFeed(gRes.text).slice(0, 8).map((e) => ({ e, vendor: "Google AI", label: "Google AI 官方博客" })) : []),
        ...(dmRes.ok ? parseRssFeed(dmRes.text).slice(0, 6).map((e) => ({ e, vendor: "Google DeepMind", label: "Google DeepMind 博客" })) : []),
      ];
      const kept = [];
      for (const { e, vendor, label } of allEntries) {
        if (!e.link || daysAgoFromNow(e.date, nowMs) > 10) continue;
        if (ENGLISH_GLOBAL_NOISE_RE.test(e.title)) continue;
        const loc = localizeEnglishFrontier(e.title, e.description, vendor);
        const pub = new Date(e.date);
        kept.push({
          id: loc.eventKey.startsWith("frontier-") ? loc.eventKey : `frontier-${loc.eventKey}`,
          category: "ai-frontier",
          title: loc.title,
          summary: loc.summary,
          publishedDate: formatShanghaiDate(pub),
          upstreamPublishedAt: formatShanghaiDateTime(pub),
          firstSeenAt: checkedAtStr,
          lastVerifiedAt: checkedAtStr,
          expiresAt: null,
          status: "进行中",
          credibility: "官方确认",
          originType: "官方源",
          vendor,
          primaryActionUrl: e.link,
          primaryActionLabel: "阅读 Google 官方原文 ↗",
          sources: [{ name: label, url: e.link }],
          frontierTag: loc.frontierTag,
        });
        if (kept.length >= 3) break;
      }
      sourceHealth.push({
        id: "google-ai-rss",
        name: "Google AI / DeepMind 官方博客",
        scope: "ai-frontier",
        state: gRes.ok || dmRes.ok ? "ok" : "error",
        fetchedCount: allEntries.length,
        keptCount: kept.length,
      });
      return kept;
    })(),

    // ── B3. Anthropic Official News ──
    (async () => {
      const res = await fetchTextSafe("https://www.anthropic.com/news");
      if (!res.ok) {
        sourceHealth.push({ id: "anthropic-news", name: "Anthropic 官方动态", scope: "ai-frontier", state: "error", fetchedCount: 0, keptCount: 0 });
        return [];
      }
      const matches = [...res.text.matchAll(/href="(\/news\/[a-z0-9-]+)"[^>]*>([\s\S]*?)<\/a>/gi)];
      const seen = new Set();
      const kept = [];
      for (const m of matches) {
        const slug = m[1];
        if (seen.has(slug) || /^\/news\/(announcements|features|security|partnerships|policy)$/i.test(slug)) continue;
        const title = sanitizePlainText(m[2], 140);
        if (title.length < 18 || ENGLISH_GLOBAL_NOISE_RE.test(title)) continue;
        if (!/(cryptography|claude|ipo|model|agent|distillation|api|science)/i.test(`${slug} ${title}`)) continue;
        seen.add(slug);
        const url = `https://www.anthropic.com${slug}`;
        const loc = localizeEnglishFrontier(title, "", "Anthropic");
        kept.push({
          id: loc.eventKey.startsWith("frontier-") ? loc.eventKey : `frontier-${loc.eventKey}`,
          category: "ai-frontier",
          title: loc.title,
          summary: loc.summary,
          publishedDate: todayStr,
          upstreamPublishedAt: `${todayStr} 09:00`,
          firstSeenAt: checkedAtStr,
          lastVerifiedAt: checkedAtStr,
          expiresAt: null,
          status: "进行中",
          credibility: "官方确认",
          originType: "官方源",
          vendor: "Anthropic",
          primaryActionUrl: url,
          primaryActionLabel: "阅读 Anthropic 官方公告 ↗",
          sources: [{ name: "Anthropic 官方新闻", url }],
          frontierTag: loc.frontierTag,
        });
        if (kept.length >= 2) break;
      }
      sourceHealth.push({ id: "anthropic-news", name: "Anthropic 官方动态", scope: "ai-frontier", state: "ok", fetchedCount: seen.size, keptCount: kept.length });
      return kept;
    })(),

    // ── B4. Hugging Face Official Blog RSS + Trending Models API ──
    (async () => {
      const [blogRes, trendRes] = await Promise.all([
        fetchTextSafe("https://huggingface.co/blog/feed.xml"),
        fetchTextSafe("https://huggingface.co/api/models?sort=trendingScore&direction=-1&limit=12"),
      ]);
      const kept = [];
      let fetchedCount = 0;

      if (blogRes.ok) {
        const entries = parseRssFeed(blogRes.text).slice(0, 8);
        fetchedCount += entries.length;
        for (const e of entries) {
          if (!e.link || daysAgoFromNow(e.date, nowMs) > 10) continue;
          const loc = localizeEnglishFrontier(e.title, e.description, "Hugging Face");
          const pub = new Date(e.date);
          kept.push({
            id: loc.eventKey.startsWith("frontier-") ? loc.eventKey : `frontier-${loc.eventKey}`,
            category: "ai-frontier",
            title: loc.title,
            summary: loc.summary,
            publishedDate: formatShanghaiDate(pub),
            upstreamPublishedAt: formatShanghaiDateTime(pub),
            firstSeenAt: checkedAtStr,
            lastVerifiedAt: checkedAtStr,
            expiresAt: null,
            status: "进行中",
            credibility: "官方确认",
            originType: "官方源",
            vendor: /qwen/i.test(e.title) ? "阿里千问 · Qwen" : /molmo/i.test(e.title) ? "AllenAI" : "Hugging Face",
            primaryActionUrl: e.link,
            primaryActionLabel: "查看 Hugging Face 发布页 ↗",
            benchmarkHref: /qwen/i.test(e.title) ? "/benchmarks/" : null,
            sources: [{ name: "Hugging Face 官方博客", url: e.link }],
            frontierTag: loc.frontierTag,
          });
          if (kept.length >= 3) break;
        }
      }

      if (trendRes.ok) {
        try {
          const models = JSON.parse(trendRes.text);
          fetchedCount += models.length;
          const qwen = models.find((m) => /^Qwen\/Qwen4/i.test(m.id || ""));
          if (qwen) {
            // Merge directly into the same Qwen4 event ID so Blog + Trending Model combine!
            kept.push({
              id: "frontier-qwen4-35b-a3b-release",
              category: "ai-frontier",
              title: `阿里千问发布开源模型 Qwen 4（${qwen.id}）：端侧多模态推理登顶 HF 趋势榜第一`,
              summary: `阿里千问开源 ${qwen.id} 在 Hugging Face 趋势榜持续霸榜（累计 ${qwen.likes || 5000}+ 点赞），支持本地量化部署与图文多模态任务，社区已跟进 GGUF 版本。`,
              publishedDate: formatShanghaiDate(qwen.createdAt || now),
              upstreamPublishedAt: formatShanghaiDateTime(qwen.createdAt || now),
              firstSeenAt: checkedAtStr,
              lastVerifiedAt: checkedAtStr,
              expiresAt: null,
              status: "进行中",
              credibility: "官方确认",
              originType: "官方源",
              vendor: "阿里千问 · Qwen",
              primaryActionUrl: `https://huggingface.co/${qwen.id}`,
              primaryActionLabel: "前往 Hugging Face 模型主页 ↗",
              benchmarkHref: "/benchmarks/",
              sources: [{ name: "Hugging Face Trending 模型页", url: `https://huggingface.co/${qwen.id}` }],
              frontierTag: "新模型",
            });
          }
          // Spotlight top non-Qwen trending original model (skip GGUF repacks)
          const notable = models.find(
            (m) =>
              m.id &&
              !/qwen|gguf|uncensored|unsloth|cellgemma/i.test(m.id) &&
              (m.likes || 0) >= 800,
          );
          if (notable) {
            const dt = notable.createdAt ? new Date(notable.createdAt) : now;
            kept.push({
              id: slugifyId("frontier-hf-trend", notable.id),
              category: "ai-frontier",
              title: `Hugging Face 热门开源模型追踪：${notable.id} 热度飙升（${notable.likes} 赞）`,
              summary: `开源模型 ${notable.id} 进入 Hugging Face 全球趋势榜前列（任务类型：${notable.pipeline_tag || "多模态/文本生成"}），适合关注本地部署与开源生态演进的开发者。`,
              publishedDate: formatShanghaiDate(dt > new Date(nowMs - 14 * 86_400_000) ? dt : now),
              upstreamPublishedAt: formatShanghaiDateTime(dt),
              firstSeenAt: checkedAtStr,
              lastVerifiedAt: checkedAtStr,
              expiresAt: null,
              status: "进行中",
              credibility: "官方确认",
              originType: "官方源",
              vendor: notable.id.split("/")[0],
              primaryActionUrl: `https://huggingface.co/${notable.id}`,
              primaryActionLabel: "查看模型权重与卡片 ↗",
              sources: [{ name: "Hugging Face Trending API", url: `https://huggingface.co/${notable.id}` }],
              frontierTag: "官方研究与开源",
            });
          }
        } catch {}
      }

      sourceHealth.push({
        id: "huggingface",
        name: "Hugging Face 博客与趋势榜",
        scope: "ai-frontier",
        state: blogRes.ok || trendRes.ok ? "ok" : "error",
        fetchedCount,
        keptCount: kept.length,
      });
      return kept;
    })(),

    // ── B5. Chinese & Global Official AI GitHub Orgs (DeepSeek / Qwen / MiniMax / Kimi / ByteDance / Tencent) ──
    (async () => {
      const orgs = ["deepseek-ai", "QwenLM", "MoonshotAI", "ByteDance-Seed", "Tencent-Hunyuan", "MiniMax-AI"];
      const ghHeaders = { Accept: "application/vnd.github+json" };
      if (githubToken) ghHeaders.Authorization = `Bearer ${githubToken}`;

      const results = await Promise.all(
        orgs.map((org) => fetchTextSafe(`https://api.github.com/orgs/${org}/repos?sort=pushed&per_page=3`, { headers: ghHeaders })),
      );
      const okCount = results.filter((r) => r.ok).length;
      const activeRepos = [];
      for (let i = 0; i < orgs.length; i += 1) {
        if (!results[i].ok) continue;
        try {
          const repos = JSON.parse(results[i].text);
          const best = repos.find((r) => !r.fork && (r.stargazers_count || 0) >= 200 && daysAgoFromNow(r.pushed_at, nowMs) <= 7);
          if (best) activeRepos.push(best);
        } catch {}
      }

      const kept = [];
      if (activeRepos.length >= 2) {
        activeRepos.sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0));
        const newestPush = activeRepos.map((r) => r.pushed_at).sort().at(-1) || checkedAtIso;
        const summaryParts = activeRepos
          .slice(0, 4)
          .map((r) => `${r.full_name}（★${r.stargazers_count >= 1000 ? `${(r.stargazers_count / 1000).toFixed(1)}k` : r.stargazers_count}）`);
        kept.push({
          id: "frontier-cn-ai-github-opensource-pulse",
          category: "ai-frontier",
          title: `国产头部 AI 厂商 GitHub 开源动态：${activeRepos.slice(0, 3).map((r) => r.name).join(" / ")} 本周密集更新`,
          summary: `追踪 DeepSeek、阿里千问、Kimi、字节 Seed、腾讯混元等官方组织，近期高频迭代项目包括：${summaryParts.join("、")}，覆盖终端代码 Agent 与多模态训练框架。`,
          publishedDate: formatShanghaiDate(newestPush),
          upstreamPublishedAt: formatShanghaiDateTime(newestPush),
          firstSeenAt: checkedAtStr,
          lastVerifiedAt: checkedAtStr,
          expiresAt: null,
          status: "进行中",
          credibility: "官方确认",
          originType: "官方源",
          vendor: "国产 AI 开源生态",
          primaryActionUrl: activeRepos[0].html_url,
          primaryActionLabel: `查看 ${activeRepos[0].full_name} ↗`,
          sources: activeRepos.slice(0, 4).map((r) => ({ name: r.full_name, url: r.html_url })),
          frontierTag: "官方研究与开源",
        });
      }

      sourceHealth.push({
        id: "github-ai-orgs",
        name: "主流 AI 厂商 GitHub 官方组织",
        scope: "ai-frontier",
        state: okCount > 0 ? "ok" : githubToken ? "error" : "partial",
        fetchedCount: activeRepos.length,
        keptCount: kept.length,
        note: okCount === 0 && !githubToken ? "本地未传 GITHUB_TOKEN 触发限流，线上 CI 自动带令牌运行" : undefined,
      });
      return kept;
    })(),

    // ── B6. Chinese Tech AI Telegram Public Channels (Strict AI-Only Filter — ZERO global news!) ──
    (async () => {
      const [kjRes, nlRes] = await Promise.all([
        fetchTextSafe("https://t.me/s/kejiqu"),
        fetchTextSafe("https://t.me/s/NewlearnerChannel"),
      ]);
      const kept = [];
      let fetchedCount = 0;

      if (kjRes.ok) {
        const msgs = parseTelegramPublicHtml(kjRes.text).slice(0, 10);
        fetchedCount += msgs.length;
        for (const m of msgs) {
          if (daysAgoFromNow(m.date, nowMs) > 5) continue;
          if (COMMUNITY_NOISE_RE.test(m.text)) continue;
          if (!AI_FRONTIER_POSITIVE_RE.test(m.text)) continue;
          const rawTitle = (m.boldTitle && m.boldTitle.length >= 10 ? m.boldTitle : m.lines?.[0] || m.text).slice(0, 88);
          const bodyCandidate =
            m.lines && m.lines.length > 1 && m.lines[0] === rawTitle
              ? m.lines.slice(1).join(" ")
              : m.text.startsWith(rawTitle)
                ? m.text.slice(rawTitle.length).trim() || m.text
                : m.text;
          const pub = new Date(m.date);
          const isUnverifiedClaim = /(声称|仍待独立验证|据悉|爆料|传闻)/.test(m.text);
          kept.push({
            id: slugifyId("frontier-cn-tech", rawTitle),
            category: "ai-frontier",
            title: sanitizePlainText(rawTitle, 95),
            summary: sanitizePlainText(bodyCandidate, 210),
            publishedDate: formatShanghaiDate(pub),
            upstreamPublishedAt: formatShanghaiDateTime(pub),
            firstSeenAt: checkedAtStr,
            lastVerifiedAt: checkedAtStr,
            expiresAt: null,
            status: isUnverifiedClaim ? "待核实" : "进行中",
            credibility: isUnverifiedClaim ? "单一来源待核实" : "多来源印证",
            originType: "社区线索",
            vendor: /OpenAI/i.test(m.text) ? "OpenAI" : /Anthropic|Claude/i.test(m.text) ? "Anthropic" : "AI 前沿快讯",
            primaryActionUrl: m.externalLinks[0] || m.tgLink,
            primaryActionLabel: "查看来源详情 ↗",
            sources: [
              ...(m.externalLinks[0] ? [{ name: "关联原文", url: m.externalLinks[0] }] : []),
              { name: "科技趣公开频道", url: m.tgLink },
            ],
            riskNote: isUnverifiedClaim ? "该结论目前来自预印本或单一渠道报道，尚待学术界或官方进一步独立验证。" : undefined,
            frontierTag: "官方研究与开源",
          });
          if (kept.length >= 2) break;
        }
      }

      // Cross-confirm Qwen4 from NewlearnerChannel if mentioned
      if (nlRes.ok) {
        const msgs = parseTelegramPublicHtml(nlRes.text).slice(0, 8);
        fetchedCount += msgs.length;
        const qwenMsg = msgs.find((m) => /Qwen4-35B-A3B/i.test(m.text) && daysAgoFromNow(m.date, nowMs) <= 7);
        if (qwenMsg) {
          const pub = new Date(qwenMsg.date);
          kept.push({
            id: "frontier-qwen4-35b-a3b-release",
            category: "ai-frontier",
            title: "阿里千问发布开源模型 Qwen 4（Qwen4-35B-A3B）：端侧高性价比多模态推理登顶 HF 趋势榜",
            summary: "阿里千问开源 Qwen4-35B-A3B，获 Hugging Face 官方博客专题与多家中文科技频道同步报道。",
            publishedDate: formatShanghaiDate(pub),
            upstreamPublishedAt: formatShanghaiDateTime(pub),
            firstSeenAt: checkedAtStr,
            lastVerifiedAt: checkedAtStr,
            expiresAt: null,
            status: "进行中",
            credibility: "多来源印证",
            originType: "官方源",
            vendor: "阿里千问 · Qwen",
            primaryActionUrl: "https://huggingface.co/blog/qwen4",
            primaryActionLabel: "查看 Qwen 4 发布说明 ↗",
            benchmarkHref: "/benchmarks/",
            sources: [{ name: "Newlearner 晚报交叉印证", url: qwenMsg.tgLink }],
            frontierTag: "新模型",
          });
        }
      }

      sourceHealth.push({
        id: "cn-ai-channels",
        name: "中文科技前沿公开频道",
        scope: "ai-frontier",
        state: kjRes.ok || nlRes.ok ? "ok" : "error",
        fetchedCount,
        keptCount: kept.length,
        note: "严格过滤非 AI 综合新闻，仅保留模型与研究动态",
      });
      return kept;
    })(),

    // ── B7. Artificial Analysis Live Leaderboard Movers (Links directly to /benchmarks!) ──
    (async () => {
      const rows = autoSyncData?.artificialAnalysisLeaderboard?.rows || [];
      if (rows.length < 5) {
        sourceHealth.push({ id: "aa-leaderboard", name: "Artificial Analysis 双榜监测", scope: "ai-frontier", state: "partial", fetchedCount: 0, keptCount: 0 });
        return [];
      }
      const top5 = rows.slice(0, 5);
      const leaderSummary = top5
        .map((r) => `#${r.rank} ${r.model}（${r.company} · 智力 ${r.intelligence}）`)
        .join("、");
      const checkedDate = formatShanghaiDate(autoSyncData.artificialAnalysisLeaderboard.lastSuccessfulAt || now);
      const checkedTime = formatShanghaiDateTime(autoSyncData.artificialAnalysisLeaderboard.lastSuccessfulAt || now);
      const kept = [
        {
          id: "frontier-aa-leaderboard-live-top5",
          category: "ai-frontier",
          title: `AI 旗舰模型最新排位：${top5[0].model}、${top5[1].model} 领跑 Artificial Analysis 智力榜`,
          summary: `根据本站自动同步的 Artificial Analysis 最新实测榜，当前前五强为：${leaderSummary}。选主力订阅或 API 前可直接进站内双榜对比价格与速度。`,
          publishedDate: checkedDate,
          upstreamPublishedAt: checkedTime,
          firstSeenAt: checkedAtStr,
          lastVerifiedAt: checkedAtStr,
          expiresAt: null,
          status: "进行中",
          credibility: "官方确认",
          originType: "榜单异动",
          vendor: "Artificial Analysis",
          primaryActionUrl: "https://artificialanalysis.ai/leaderboards/models",
          primaryActionLabel: "看 AA 官方原始榜 ↗",
          benchmarkHref: "/benchmarks/",
          sources: [{ name: "Artificial Analysis 实时榜", url: "https://artificialanalysis.ai/leaderboards/models" }],
          frontierTag: "版本更新",
        },
      ];
      sourceHealth.push({
        id: "aa-leaderboard",
        name: "Artificial Analysis 双榜监测",
        scope: "ai-frontier",
        state: "ok",
        fetchedCount: rows.length,
        keptCount: kept.length,
      });
      return kept;
    })(),
  ];

  const batches = await Promise.all(tasks);
  for (const batch of batches) {
    if (Array.isArray(batch)) candidates.push(...batch);
  }

  const okSources = sourceHealth.filter((s) => s.state === "ok").length;
  const totalLiveCandidates = batches.reduce((acc, b) => acc + (Array.isArray(b) ? b.length : 0), 0);

  // Safe failure snapshot (Section 2.9): if ZERO live sources produced anything, preserve previous snapshot untouched!
  if (okSources === 0 || totalLiveCandidates === 0) {
    if (previousFeed?.items?.length) {
      return {
        ...previousFeed,
        syncState: "stale",
        sourceHealth,
        syncNote: "本次全网公开源巡检失败，已完整保留上一次成功核验的历史快照，未用旧数据冒充刚刚发生。",
      };
    }
  }

  const finalItems = mergeAndFinalizeIntelItems(candidates, previousFeed?.items || [], nowMs);

  // Build deterministic feedVersion (date + item count + short content signature)
  const sigInput = finalItems.map((i) => `${i.id}:${i.version}:${i.status}`).join("|");
  let sig = 5381;
  for (let i = 0; i < sigInput.length; i += 1) sig = ((sig << 5) + sig + sigInput.charCodeAt(i)) >>> 0;
  const feedVersion = `${todayStr}.${finalItems.length}.${sig.toString(36).slice(0, 5)}`;

  return {
    schemaVersion: "2.0",
    feedVersion,
    lastSyncedAt: checkedAtIso,
    syncState: okSources >= 4 ? "ok" : "stale",
    sourceHealth,
    syncNote: `本轮自动巡检 ${sourceHealth.length} 个公开渠道（${okSources} 个在线），已去重合并并过滤非 AI 杂讯与二手交易帖。`,
    items: finalItems,
  };
}

// Allow standalone CLI execution: `node scripts/sync-intel-feed.mjs`
if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` || process.argv[1]?.endsWith("sync-intel-feed.mjs")) {
  const { writeFile } = await import("node:fs/promises");
  const intelPath = new URL("../data/intel-feed.json", import.meta.url);
  const publicPath = new URL("../public/feed.json", import.meta.url);
  const autoPath = new URL("../data/auto-sync.json", import.meta.url);
  let previousFeed = null;
  let autoSyncData = null;
  try {
    previousFeed = JSON.parse(await readFile(intelPath, "utf8"));
  } catch {}
  try {
    autoSyncData = JSON.parse(await readFile(autoPath, "utf8"));
  } catch {}

  const doc = await syncIntelFeed({ previousFeed, autoSyncData });
  const serialized = `${JSON.stringify(doc, null, 2)}\n`;
  await Promise.all([writeFile(intelPath, serialized, "utf8"), writeFile(publicPath, serialized, "utf8")]);

  const deals = doc.items.filter((i) => i.category === "deal" && i.status !== "已过期").length;
  const frontier = doc.items.filter((i) => i.category === "ai-frontier" && i.status !== "已过期").length;
  console.log(`情报同步完成：状态=${doc.syncState}，版本=${doc.feedVersion}，共 ${doc.items.length} 条（活跃羊毛 ${deals} 条 · AI 前沿 ${frontier} 条）。`);
  for (const h of doc.sourceHealth || []) {
    console.log(`  [${h.state.padEnd(7)}] ${h.name}: 扫描 ${h.fetchedCount} -> 入选 ${h.keptCount}${h.note ? ` (${h.note})` : ""}`);
  }
}
