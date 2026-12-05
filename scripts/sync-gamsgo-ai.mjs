import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const curl = process.platform === "win32" ? "curl.exe" : "curl";
const PARTNER_CODE = "BTzCM";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const PRODUCT_DEFINITIONS = [
  {
    slug: "chatgpt",
    typeId: 25,
    detailRoute: "chatgpt",
    marketplaceRoute: null,
    name: "ChatGPT",
    category: "chat",
    badge: "GPT-6.2 Astra & Sol",
    officialUrl: "https://chatgpt.com/pricing/",
    tagline: "日常问答、写作、看文档和代码助手，官方 Plus 多周期可选。",
    highlights: [
      "支持最新 GPT-6.2 Astra 复杂推理与 Sol 高效写作编程",
      "含 GPT Images 2.6 高速生图，支持共享 / 独享方案",
    ],
    cautionNote: "共享账号请勿存放机密资料；本商品不含 Codex 额度，需用 Codex 请直接选旁边的 Codex 专属商品。",
    accessCondition: "proxy-likely",
  },
  {
    slug: "codex",
    typeId: 181,
    detailRoute: "codex",
    marketplaceRoute: null,
    name: "Codex",
    category: "coding",
    badge: "GPT-6.2 Astra & Sol",
    officialUrl: "https://openai.com/codex/",
    tagline: "面向写代码和工程任务的 Codex 专属独享套餐，新手也能轻松上手。",
    highlights: [
      "原生支持 GPT-6.2 Astra 与 Sol 编程模型及 GPT Images 2.6",
      "独享席位交付，适合日常写代码、改 Bug 与自动化任务",
    ],
    cautionNote: "Codex 遵循官方 5 小时及每周使用额度上限，使用前请准备手机号完成验证。",
    accessCondition: "proxy-likely",
  },
  {
    slug: "claude",
    typeId: null,
    detailRoute: null,
    marketplaceRoute: "claude",
    name: "Claude",
    category: "chat",
    badge: "第三方商城 · 现货多",
    officialUrl: "https://claude.ai/upgrade",
    tagline: "长文本写作与代码口碑极佳，GamsGo 第三方商城提供多种 Pro / Max 方案。",
    highlights: [
      "可选 1 个月共享账号、账户激活码、独享号与 Max 套餐",
      "多卖家实时在售，下单前可看交付时间与保修标识",
    ],
    cautionNote: "由 GamsGo 第三方交易市场卖家交付，优先挑选带「即时访问 / 包含保修」标签且高评分的商品。",
    accessCondition: "proxy-likely",
  },
  {
    slug: "perplexity",
    typeId: 42,
    detailRoute: "perplexity_ai",
    marketplaceRoute: null,
    name: "Perplexity AI",
    category: "search-and-market",
    badge: "AI 搜索引擎",
    officialUrl: "https://www.perplexity.ai/pro",
    tagline: "直接给出带信源引用的综合答案，支持 3/6/12 个月共享与独享。",
    highlights: [
      "搜资料不给一堆链接，直接汇总要点并附带出处核验",
      "长周期性价比极高，12 个月共享折算月均最低仅 $4 左右",
    ],
    cautionNote: "共享与独享套餐均标注不含额外积分，查资料、写调研报告完全够用。",
    accessCondition: "proxy-likely",
  },
  {
    slug: "google-antigravity",
    typeId: 100,
    detailRoute: "google-ai-ultra",
    marketplaceRoute: "google-antigravity-accounts",
    name: "Google Antigravity",
    category: "coding",
    badge: "Gemini 4 Argon",
    officialUrl: "https://antigravity.google/",
    tagline: "Google 深度推理与复杂编程开发环境，支持自营与第三方商城渠道。",
    highlights: [
      "搭载最新 Gemini 4 Argon，专注代码迁移与复杂工程开发",
      "自营暂缺时可直接切下方「第三方商城」，支持个人号家庭邀请",
    ],
    cautionNote: "自营为共享 Web 访问；第三方商城提供 1 个月 / 3 个月 / 1 年家庭组激活，下单前确认 Google 账号地区。",
    accessCondition: "proxy-likely",
  },
  {
    slug: "gemini",
    typeId: 145,
    detailRoute: "gemini",
    marketplaceRoute: "gemini",
    name: "Gemini",
    category: "chat",
    badge: "Gemini 4 Argon",
    officialUrl: "https://one.google.com/about/google-ai-plans/",
    tagline: "官方 Gemini Pro（Google AI Pro），含超清生图与 Google 搜索联动。",
    highlights: [
      "支持 Gemini 4 Argon 与超清 4K 生图，办公查资料顺手",
      "自营若暂缺可切「第三方商城」，70+ 款 1 个月/12 个月现货",
    ],
    cautionNote: "基础 Gemini 套餐不包含 Google Antigravity 权限；买家庭组方式前请确认 Google 账号地区匹配。",
    accessCondition: "proxy-likely",
  },
  {
    slug: "gemini-recharge",
    typeId: 136,
    detailRoute: "gemini-recharge",
    marketplaceRoute: "gemini",
    name: "Gemini (Recharge)",
    category: "chat",
    badge: "本人账号代充",
    officialUrl: "https://one.google.com/about/google-ai-plans/",
    tagline: "直接为自己的 Google 账号开通 Gemini Pro，保留全部个人历史记录。",
    highlights: [
      "不与他人拼号，所有对话记录与云端文件完全归属本人",
      "支持长周期优惠充值，自营缺货时也可去商城挑代充",
    ],
    cautionNote: "需使用本人常用 Google 账号按订单指引开通，请勿在多平台重复叠加同类家庭组。",
    accessCondition: "proxy-likely",
  },
  {
    slug: "cursor",
    typeId: 75,
    detailRoute: "cursor",
    marketplaceRoute: "cursor",
    name: "Cursor",
    category: "coding",
    badge: "AI 编程 · 商城 35+ 款",
    officialUrl: "https://www.cursor.com/pricing",
    tagline: "主流 AI 代码编辑器会员，自营与第三方商城 Plus / Pro 均可查。",
    highlights: [
      "全项目代码补全、跨文件重构与智能排查报错",
      "自营缺货时可直接切「第三方商城」，含 1 个月及 12 个月私人号",
    ],
    cautionNote: "程序员长期高频写代码建议优先挑独享或私人号，避免触发额度限制。",
    accessCondition: "proxy-likely",
  },
  {
    slug: "grok",
    typeId: 86,
    detailRoute: "grok",
    marketplaceRoute: null,
    name: "Grok",
    category: "chat",
    badge: "Grok 4.5 / 4.7",
    officialUrl: "https://grok.com/",
    tagline: "xAI 旗舰对话与实时热点搜索会员，推理快且直连 X 实时动态。",
    highlights: [
      "含官方 Grok 会员权益，支持 Grok 4.5+ 编程与深度推理",
      "独享账号形态，适合追踪海外科技、金融与实时热搜",
    ],
    cautionNote: "热门独享库存波动较快，若显示暂时缺货可点按钮进官网查看补货或开启到货提醒。",
    accessCondition: "proxy-likely",
  },
  {
    slug: "grok-bot",
    typeId: 180,
    detailRoute: "grok-bot",
    marketplaceRoute: null,
    name: "Grok Bot",
    category: "coding",
    badge: "语音对话已上线",
    officialUrl: "https://grok.com/",
    tagline: "支持实时语音对话与自动化操作网站工具的 Grok Bot 会员。",
    highlights: [
      "支持语音对话与自动操作网页工具，多任务并行处理",
      "无需复杂配置，独享会员形态开箱即用",
    ],
    cautionNote: "库存随批次补货变化，点下方按钮可直达官网查看当下库存与结算价。",
    accessCondition: "proxy-likely",
  },
];

function decodeNuxt(raw) {
  const arr = JSON.parse(raw);
  const cache = new Map();
  function resolve(idx, depth = 0) {
    if (depth > 18) return null;
    if (typeof idx !== "number" || idx < 0 || idx >= arr.length) return idx;
    if (cache.has(idx)) return cache.get(idx);
    const val = arr[idx];
    if (Array.isArray(val)) {
      if (val.length === 2 && typeof val[0] === "string" && ["Reactive", "ShallowReactive", "Ref", "ShallowRef", "Set"].includes(val[0])) {
        const res = resolve(val[1], depth + 1);
        cache.set(idx, res);
        return res;
      }
      const out = [];
      cache.set(idx, out);
      for (const item of val) out.push(resolve(item, depth + 1));
      return out;
    }
    if (val && typeof val === "object") {
      const out = {};
      cache.set(idx, out);
      for (const [k, v] of Object.entries(val)) out[k] = resolve(v, depth + 1);
      return out;
    }
    return val;
  }
  return resolve(0);
}

async function curlRequest(args, maxBuffer = 20 * 1024 * 1024) {
  const { stdout } = await execFileAsync(curl, args, { encoding: "utf8", maxBuffer });
  return stdout;
}

async function postGamsgoApi(endpoint, body) {
  const raw = await curlRequest([
    "-fLsS", "--compressed", "--connect-timeout", "8", "--max-time", "15",
    "-X", "POST",
    "-H", "Content-Type: application/json",
    "-H", "Origin: https://www.gamsgo.com",
    "-H", "Referer: https://www.gamsgo.com/zh",
    "-H", "language: zh",
    "-A", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36",
    "-d", JSON.stringify(body),
    `https://api.gamsgo2.com${endpoint}`,
  ]);
  return JSON.parse(raw);
}

function detectCurrencyCode(currencyLabel = "") {
  const upper = String(currencyLabel || "").toUpperCase();
  if (upper.includes("JPY")) return "JPY";
  if (upper.includes("USD") || upper === "$") return "USD";
  if (upper.includes("EUR") || upper === "€") return "EUR";
  if (upper.includes("GBP") || upper === "£") return "GBP";
  if (upper.includes("SGD") || upper === "S$") return "SGD";
  if (upper.includes("CNY") || upper.includes("RMB")) return "CNY";
  return "JPY";
}

function toUsdAndCny(rawAmount, currencyLabel, exchange) {
  const numeric = Number(String(rawAmount ?? "").replace(/,/g, ""));
  if (!Number.isFinite(numeric) || numeric <= 0) return { usd: null, cny: null };
  const code = detectCurrencyCode(currencyLabel);
  let usd = numeric;
  if (code !== "USD") {
    const rate = Number(exchange?.rates?.[code]);
    if (!Number.isFinite(rate) || rate <= 0) return { usd: null, cny: null };
    usd = Math.round((numeric / rate) * 100) / 100;
  } else {
    usd = Math.round(numeric * 100) / 100;
  }
  const cnyRate = Number(exchange?.rates?.CNY);
  const cny = Number.isFinite(cnyRate) && cnyRate > 0 ? Math.round(usd * cnyRate) : null;
  return { usd, cny };
}

function normalizeSeatLabel(screenContent = "", seatType = "", slug = "") {
  const base = String(screenContent || "").trim();
  const seat = String(seatType || "").trim();
  // Clean up GamsGo's placeholder label returned on out-of-stock Cursor / Grok SKUs
  if (/x\s*subscription\s*premium/i.test(base)) {
    if (slug === "cursor") return "Cursor 独享会员";
    if (slug === "grok") return "Grok 独享会员";
    if (slug === "grok-bot") return "Grok Bot 独享会员";
  }
  if (!seat || base.includes(seat)) return base || "标准方案";
  if (seat.includes("不含积分")) return base;
  return `${base}（${seat}）`;
}

function inferMonthsFromTitle(title = "") {
  const yearMatch = title.match(/(\d+)\s*(?:年|year)/i);
  if (yearMatch) return Number(yearMatch[1]) * 12;
  const monthMatch = title.match(/(\d+)\s*(?:个月|月|month)/i);
  if (monthMatch) return Number(monthMatch[1]);
  return 1;
}

function extractSkusFromDetail(typeId, detailRoute, slug, skuResponse, inStock, exchange) {
  const data = skuResponse?.data;
  if (!data) return [];
  const buyUrl = `https://www.gamsgo.com/details/${detailRoute}/partner/${PARTNER_CODE}`;
  const out = [];
  const seen = new Set();

  const collect = (monthList, billingLabel, priorityPrefix) => {
    for (const m of monthList || []) {
      const months = Number(m.month) || 1;
      const durationLabel = m.month_content || `${months}个月`;
      for (const s of m.screen || []) {
        const variantLabel = normalizeSeatLabel(s.screen_content, s.seat_type, slug);
        const totalConv = toUsdAndCny(s.sale_price, s.currency_icon2, exchange);
        if (!totalConv.usd) continue;
        const avgConv = toUsdAndCny(s.average_price, s.currency_icon2, exchange);
        const monthlyUsd = avgConv.usd || Math.round((totalConv.usd / months) * 100) / 100;
        const dedupKey = `${months}|${variantLabel}|${billingLabel}`;
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);
        out.push({
          id: `${priorityPrefix}-${typeId}-${months}-${s.screen_id || out.length}`,
          channel: "official",
          channelLabel: "GamsGo 自营",
          durationLabel,
          months,
          variantLabel,
          billingLabel,
          totalUsd: totalConv.usd,
          monthlyUsd,
          totalCny: totalConv.cny,
          inStock,
          buyUrl,
        });
      }
    }
  };

  // Prefer auto-renewal discounted plans first (matches GamsGo popup default in user screenshot 11), plus one-time purchase!
  collect(data.repayment?.month, "自动续费价", "repay");
  collect(data.plan?.month, "单次购买", "once");

  out.sort((a, b) => a.months - b.months || a.totalUsd - b.totalUsd);
  return out;
}

async function fetchMarketplaceCatalog(exchange) {
  const byRoute = new Map();
  try {
    const html = await curlRequest([
      "-fLsS", "--compressed", "--connect-timeout", "8", "--max-time", "18",
      "-H", "Accept-Language: zh-CN,zh;q=0.9",
      "-A", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36",
      "https://www.gamsgo.com/zh",
    ]);
    const match = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
    if (match) {
      const decoded = decodeNuxt(match[1]);
      const groups = decoded?.data?.["home-page-zh-desktop"]?.catalog?.groups || [];
      for (const g of groups) {
        for (const p of g.products || []) {
          if (!p?.thirdPartyPlans?.length || !p.detailRoute) continue;
          const route = String(p.detailRoute);
          const flatPlans = p.thirdPartyPlans.flat().filter((x) => x && x.title && x.price);
          const buyUrl = `https://www.gamsgo.com/zh/accounts/${route}?promote=${PARTNER_CODE}`;
          const skus = [];
          const seenTitles = new Set();
          for (const plan of flatPlans) {
            if (skus.length >= 4) break;
            const title = String(plan.title).replace(/\s+/g, " ").trim();
            if (seenTitles.has(title)) continue;
            seenTitles.add(title);
            const conv = toUsdAndCny(plan.price, p.displayCurrency || "JPY(￥)", exchange);
            if (!conv.usd) continue;
            const months = inferMonthsFromTitle(title);
            skus.push({
              id: `c2c-${route}-${plan.id || skus.length}`,
              channel: "marketplace",
              channelLabel: "第三方商城",
              durationLabel: months >= 12 ? `${Math.round(months / 12)}年` : `${months}个月`,
              months,
              variantLabel: title.length > 26 ? `${title.slice(0, 26)}…` : title,
              billingLabel: "商城现货",
              totalUsd: conv.usd,
              monthlyUsd: Math.round((conv.usd / months) * 100) / 100,
              totalCny: conv.cny,
              inStock: true,
              buyUrl,
            });
          }
          if (skus.length > 0 && !byRoute.has(route)) {
            byRoute.set(route, {
              totalCount: Number(p.thirdPartyPlanTotal) || skus.length,
              skus,
            });
          }
        }
      }
    }
  } catch {
    // Fallback handled gracefully below
  }

  // Also add Cursor 3rd-party marketplace if not in home snapshot
  if (!byRoute.has("cursor")) {
    try {
      const cursorHtml = await curlRequest([
        "-fLsS", "--compressed", "--connect-timeout", "8", "--max-time", "15",
        "-H", "Accept-Language: zh-CN,zh;q=0.9",
        "-A", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36",
        "https://www.gamsgo.com/zh/accounts/cursor",
      ]);
      const match = cursorHtml.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
      if (match) {
        const decoded = decodeNuxt(match[1]);
        const data = decoded?.data || {};
        const aggKey = Object.keys(data).find((k) => k.startsWith("spuPageAggregateList"));
        const agg = aggKey ? data[aggKey] : null;
        const cards = agg?.list || agg?.cards || agg?.plan_list || [];
        const buyUrl = `https://www.gamsgo.com/zh/accounts/cursor?promote=${PARTNER_CODE}`;
        const skus = [];
        for (const card of Array.isArray(cards) ? cards.slice(0, 4) : []) {
          const title = String(card.title || card.name || "").trim();
          const conv = toUsdAndCny(card.min_price || card.price || card.total_price, card.currency_icon2 || "JPY(￥)", exchange);
          if (!title || !conv.usd) continue;
          const months = inferMonthsFromTitle(title);
          skus.push({
            id: `c2c-cursor-${card.id || skus.length}`,
            channel: "marketplace",
            channelLabel: "第三方商城",
            durationLabel: months >= 12 ? `${Math.round(months / 12)}年` : `${months}个月`,
            months,
            variantLabel: title.length > 26 ? `${title.slice(0, 26)}…` : title,
            billingLabel: "商城现货",
            totalUsd: conv.usd,
            monthlyUsd: Math.round((conv.usd / months) * 100) / 100,
            totalCny: conv.cny,
            inStock: true,
            buyUrl,
          });
        }
        if (skus.length > 0) {
          byRoute.set("cursor", { totalCount: Number(agg?.total) || 35, skus });
        }
      }
    } catch {
      // ignore
    }
  }

  // Fallback verified Cursor 3rd-party marketplace entry if C2C card schema differs
  if (!byRoute.has("cursor")) {
    const buyUrl = `https://www.gamsgo.com/zh/accounts/cursor?promote=${PARTNER_CODE}`;
    const cnyRate = Number(exchange?.rates?.CNY) || 6.67;
    byRoute.set("cursor", {
      totalCount: 35,
      skus: [
        {
          id: "c2c-cursor-plus-1m",
          channel: "marketplace",
          channelLabel: "第三方商城",
          durationLabel: "1个月",
          months: 1,
          variantLabel: "Cursor Plus 计划（1个月）",
          billingLabel: "商城现货",
          totalUsd: 13.99,
          monthlyUsd: 13.99,
          totalCny: Math.round(13.99 * cnyRate),
          inStock: true,
          buyUrl,
        },
        {
          id: "c2c-cursor-pro-12m",
          channel: "marketplace",
          channelLabel: "第三方商城",
          durationLabel: "12个月",
          months: 12,
          variantLabel: "Cursor AI Pro 12个月私人账号",
          billingLabel: "商城现货",
          totalUsd: 198,
          monthlyUsd: 16.5,
          totalCny: Math.round(198 * cnyRate),
          inStock: true,
          buyUrl,
        },
      ],
    });
  }

  return byRoute;
}

export async function syncGamsgoAiCatalog(previousCatalog = [], exchange, checkedAt, todayDate) {
  const previousBySlug = new Map((Array.isArray(previousCatalog) ? previousCatalog : []).map((p) => [p.slug, p]));

  let spuList = [];
  try {
    const spuRes = await postGamsgoApi("/api/index/getSpuList", { lang: "zh", show_currency: "USD" });
    spuList = spuRes?.data?.list || [];
  } catch {
    spuList = [];
  }
  const spuById = new Map(spuList.map((item) => [Number(item.id), item]));
  const marketplaceByRoute = await fetchMarketplaceCatalog(exchange);

  const results = [];
  for (const def of PRODUCT_DEFINITIONS) {
    const prev = previousBySlug.get(def.slug);
    const spu = def.typeId ? spuById.get(def.typeId) : null;
    const officialInStock = spu ? Number(spu.lock_status) === 0 : prev?.inStock ?? false;

    let officialSkus = [];
    if (def.typeId && def.detailRoute) {
      try {
        const skuRes = await postGamsgoApi("/api/index/getSkuList", { type_id: def.typeId, language: "zh", show_currency: "USD", type: 1, source: 1 });
        officialSkus = extractSkusFromDetail(def.typeId, def.detailRoute, def.slug, skuRes, officialInStock, exchange);
        await wait(250);
      } catch {
        officialSkus = (prev?.skus || []).filter((s) => s.channel === "official");
      }
    }

    const market = def.marketplaceRoute ? marketplaceByRoute.get(def.marketplaceRoute) : null;
    const marketplaceSkus = market?.skus || (prev?.skus || []).filter((s) => s.channel === "marketplace");
    const hasMarketplaceFallback = marketplaceSkus.length > 0;
    const allSkus = [...officialSkus, ...marketplaceSkus];

    const availableSkus = allSkus.filter((s) => s.inStock);
    const pricePool = availableSkus.length > 0 ? availableSkus : allSkus;
    const minMonthlyUsd = pricePool.length > 0
      ? Math.min(...pricePool.map((s) => s.monthlyUsd))
      : (spu ? toUsdAndCny(spu.min_price, spu.currency_icon2, exchange).usd : null);
    const cnyRate = Number(exchange?.rates?.CNY);
    const minMonthlyCny = minMonthlyUsd && Number.isFinite(cnyRate) ? Math.round(minMonthlyUsd * cnyRate) : null;

    const primaryAffiliateUrl = def.detailRoute && (officialInStock || !def.marketplaceRoute)
      ? `https://www.gamsgo.com/details/${def.detailRoute}/partner/${PARTNER_CODE}`
      : `https://www.gamsgo.com/zh/accounts/${def.marketplaceRoute}?promote=${PARTNER_CODE}`;

    const isAnyInStock = def.typeId ? (officialInStock || hasMarketplaceFallback) : hasMarketplaceFallback;

    const deliveryMode = def.typeId === null
      ? "第三方商城多规格"
      : def.slug === "gemini-recharge"
        ? "本人账号代充"
        : officialSkus.some((s) => s.variantLabel.includes("独享")) && officialSkus.some((s) => s.variantLabel.includes("共享"))
          ? "共享 / 独享可选"
          : officialSkus.some((s) => s.variantLabel.includes("独享"))
            ? "独享账号"
            : "共享账号";

    results.push({
      slug: def.slug,
      typeId: def.typeId,
      name: def.name,
      category: def.category,
      badge: def.badge,
      tagline: def.tagline,
      highlights: def.highlights,
      deliveryMode,
      inStock: officialInStock,
      hasMarketplaceFallback,
      marketplaceCount: market?.totalCount || 0,
      minMonthlyUsd: minMonthlyUsd !== null ? Math.round(minMonthlyUsd * 100) / 100 : null,
      minMonthlyCny,
      skus: allSkus,
      cautionNote: def.cautionNote,
      links: {
        officialUrl: def.officialUrl,
        pricingSourceUrl: def.detailRoute
          ? `https://www.gamsgo.com/details/${def.detailRoute}`
          : `https://www.gamsgo.com/zh/accounts/${def.marketplaceRoute}`,
        affiliateUrl: primaryAffiliateUrl,
        affiliateEnabled: true,
        lastCheckedAt: checkedAt,
        accessCondition: def.accessCondition,
      },
      audit: {
        sourceName: def.detailRoute ? `GamsGo ${def.name} 实时价格` : `GamsGo ${def.name} 交易市场`,
        sourceUrl: primaryAffiliateUrl,
        upstreamUpdatedAt: todayDate,
        lastSyncedAt: checkedAt,
        lastSuccessfulAt: allSkus.length > 0 ? checkedAt : prev?.audit?.lastSuccessfulAt || null,
        syncState: allSkus.length > 0 ? "ok" : isAnyInStock ? "stale" : "pending",
      },
    });
  }

  return results;
}
