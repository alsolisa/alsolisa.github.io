import { mkdir, readFile, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { cnyValue, decidePublishedPrice, describeExecError, mapWithConcurrency, normalizePriceToUsd, parseArtificialAnalysisLeaderboard, parseArtificialAnalysisMethodology, parseGamsgoPrice, retainGamsgoSnapshot, validatePublicPrice } from "./sync-utils.mjs";
import { syncGamsgoAiCatalog } from "./sync-gamsgo-ai.mjs";

const execFileAsync = promisify(execFile);
const curl = process.platform === "win32" ? "curl.exe" : "curl";
const nullDevice = process.platform === "win32" ? "NUL" : "/dev/null";
const GAMSGO_HOST = "www.gamsgo.com";
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const dataDirectory = new URL("../data/", import.meta.url);
const autoSyncPath = new URL("../data/auto-sync.json", import.meta.url);
const syncStatusPath = new URL("../data/sync-status.json", import.meta.url);
const leaderboardHistoryPath = new URL("../data/leaderboard-history.json", import.meta.url);
const gamsgoV2Path = new URL("../data/gamsgo-v2.json", import.meta.url);
const promotionManifest = JSON.parse(await readFile(new URL("../data/promotion-links.json", import.meta.url), "utf8"));
const promotionLinks = promotionManifest.links;

const staticLinks = [
  { id: "arena", url: "https://arena.ai/leaderboard", kind: "benchmark" },
  { id: "artificial-analysis", url: "https://artificialanalysis.ai/leaderboards/models", kind: "benchmark" },
  { id: "oracle-free-tier", url: "https://www.oracle.com/cloud/free/", kind: "official" },
  { id: "oracle-always-free-docs", url: "https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm", kind: "official" },
];

const gamsgoOffers = [
  {
    slug: "chatgpt-recharge",
    url: "https://www.gamsgo.com/details/chatgpt",
    parseOptions: {
      embeddedProduct: true,
      detailRoute: "chatgpt",
      official: { currency: "USD", value: 20 },
    },
  },
  { slug: "claude", url: "https://www.gamsgo.com/zh/accounts/claude", parseOptions: { embeddedProduct: true } },
  { slug: "gemini", url: "https://www.gamsgo.com/details/gemini", parseOptions: { embeddedProduct: true, detailRoute: "gemini" } },
  {
    slug: "grok",
    url: "https://www.gamsgo.com/details/grok",
    parseOptions: {
      embeddedProduct: true,
      detailRoute: "grok",
      conflictPatterns: [/GamsGo SuperGrok\s*\$\s*([0-9]+(?:[.,][0-9]+)?)\s*\/\s*月/gi, /GamsGo 购买的价格为\s*([0-9]+(?:[.,][0-9]+)?)\s*美元\s*\/\s*月/gi],
    },
  },
  {
    slug: "perplexity",
    url: "https://www.gamsgo.com/details/Perplexity_AI",
    parseOptions: {
      embeddedProduct: true,
      detailRoute: "perplexity_ai",
      specialPattern: /(?:in\s+)?GamsGo(?:\s+only)?\s*(US\$|S\$|\$|€|£)?\s*([0-9]+(?:[.,][0-9]+)?)\s*(?:per month|\/\s*month)/i,
      official: { currency: "USD", value: 16.66 },
    },
  },
  { slug: "midjourney", url: "https://www.gamsgo.com/details/midjourney_official/partner/2MGZTK", parseOptions: { embeddedProduct: true, detailRoute: "midjourney_official" } },
];

async function loadSubscriptionPurchaseLinks() {
  const pricing = JSON.parse(await readFile(new URL("../data/subscription-pricing.json", import.meta.url), "utf8"));
  const items = Object.entries(pricing.offers || {}).flatMap(([slug, offer]) =>
    (offer.options || []).map((option, index) => ({
      id: `subscription-${slug}-${index + 1}`,
      url: option.url,
      kind: "subscription-purchase",
    })),
  );
  return [...new Map(items.map((item) => [item.url, item])).values()];
}

async function curlText(args, maxBuffer = 5 * 1024 * 1024, timeout = 55_000) {
  const { stdout } = await execFileAsync(curl, args, { encoding: "utf8", timeout, maxBuffer });
  return stdout;
}

async function checkLink(item) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const result = await curlText(["--http1.1", "-L", "--connect-timeout", "8", "--max-time", "30", "-A", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36", "-H", "Accept-Language: zh-CN,zh;q=0.9,en;q=0.7", "-o", nullDevice, "-sS", "-w", "%{http_code}\t%{url_effective}", item.url]);
      const [statusText, finalUrl] = result.trim().split("\t");
      const status = Number(statusText);
      if ((status === 429 || status >= 500) && attempt < 2) {
        await wait(750 * (2 ** attempt));
        continue;
      }
      const protectedPage = [401, 403, 429].includes(status);
      const state = status >= 200 && status < 400 ? "ok" : protectedPage ? "protected" : "error";
      let trackingState;
      if (item.tracking) {
        const sourceUrl = new URL(item.url);
        const sourceCodePresent = item.tracking.sourceParameter
          ? sourceUrl.searchParams.get(item.tracking.sourceParameter) === item.tracking.value
          : sourceUrl.pathname.includes(`/partner/${item.tracking.sourcePathCode}`);
        const final = finalUrl ? new URL(finalUrl) : null;
        const finalCodePresent = !item.tracking.requireOnFinalUrl
          || (final && final.searchParams.get(item.tracking.finalParameter || item.tracking.sourceParameter) === item.tracking.value);
        trackingState = sourceCodePresent && finalCodePresent ? "verified" : sourceCodePresent && state === "protected" ? "source-only" : "error";
      }
      return { ...item, state, status, finalUrl, ...(trackingState ? { trackingState } : {}) };
    } catch (error) {
      lastError = error;
      if (attempt < 2) await wait(750 * (2 ** attempt));
    }
  }
  return { ...item, state: "error", status: null, finalUrl: null, error: describeExecError(lastError) };
}

async function readExchange(previousExchange) {
  const sourceUrl = "https://api.frankfurter.app/latest?from=USD&to=CNY,SGD,JPY,EUR,GBP";
  try {
    const body = await curlText(["-fLsS", "--connect-timeout", "8", "--max-time", "30", sourceUrl]);
    const data = JSON.parse(body);
    const requiredCurrencies = ["CNY", "SGD", "JPY", "EUR", "GBP"];
    const valid = requiredCurrencies.every((currency) => Number(data.rates?.[currency]) > 0);
    if (!valid) throw new Error("invalid exchange response");
    return { state: "ok", date: data.date, base: "USD", rates: Object.fromEntries(requiredCurrencies.map((currency) => [currency, data.rates[currency]])), sourceUrl };
  } catch {
    return { ...previousExchange, state: "error", error: "暂时无法读取最新汇率；人民币参考价会明确标记为待核验" };
  }
}

async function fetchGamsgoPage(url) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await curlText([
        "-fLsS",
        "--compressed",
        "--http1.1",
        "--connect-timeout", "10",
        "--max-time", "45",
        "-A", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36",
        "-H", "Accept-Language: zh-CN,zh;q=0.9,en;q=0.7",
        url,
      ], 15 * 1024 * 1024, 55_000);
    } catch (error) {
      lastError = error;
      if (attempt < 2) await wait(1_500 * (2 ** attempt));
    }
  }
  throw lastError || new Error("GamsGo page fetch failed");
}

async function readGamsgoOffer(item, previous, exchange) {
  const { parseOptions, ...publicItem } = item;
  const previousPublic = { ...(previous || {}) };
  const checkedAt = new Date().toISOString();
  delete previousPublic.parseOptions;
  try {
    const html = await fetchGamsgoPage(item.url);
    const parsed = parseGamsgoPrice(html, parseOptions);
    if (parsed?.conflict) {
      return {
        ...publicItem,
        state: "conflict",
        published: null,
        candidate: null,
        candidateSeenCount: 0,
        checkedAt,
        observedValues: parsed.observedValues,
        note: "同一公开页面出现多个互相冲突的月付价格，已隐藏数字并转入人工复核",
      };
    }
    const normalizedPrice = parsed && validatePublicPrice(parsed.special, new URL(item.url).hostname)
      ? normalizePriceToUsd(parsed.special, exchange)
      : null;
    if (!parsed || !normalizedPrice) {
      return { ...publicItem, ...decidePublishedPrice(previousPublic, null), checkedAt, note: "公开页未稳定展示可校验的月付价格" };
    }

    const decision = decidePublishedPrice(previousPublic, normalizedPrice);
    const currencyNote = parsed.special.currency === "USD"
      ? ""
      : `；商家页面以 ${parsed.special.currency} 显示，已按 ${exchange.date} 的公开汇率换算为美元`;
    return {
      ...publicItem,
      ...decision,
      checkedAt,
      lastSuccessfulAt: decision.state === "price-change-pending"
        ? (previousPublic.lastSuccessfulAt || previousPublic.checkedAt)
        : checkedAt,
      officialObserved: parsed.official || undefined,
      sourceObserved: parsed.special,
      sourceMethod: parsed.sourceMethod || "page-copy",
      period: parsed.period,
      offerDurationMonths: parsed.offerDurationMonths || 1,
      cny: decision.published ? cnyValue(decision.published, exchange) : null,
      note: decision.state === "price-change-pending" ? "价格变化超过50%，等待下一次读取一致后发布" : `公开购买页${parsed.offerDurationMonths > 1 ? `${parsed.offerDurationMonths}个月方案折算的` : ""}月付起价${currencyNote}；具体交付方式与结算价以下单页为准`,
    };
  } catch (error) {
    return { ...publicItem, ...decidePublishedPrice(previousPublic, null), checkedAt, error: describeExecError(error), note: "页面读取失败，隐藏具体数字并提示以购买页为准" };
  }
}

async function readArtificialAnalysisLeaderboard(previous) {
  const url = "https://artificialanalysis.ai/leaderboards/models";
  const checkedAt = new Date().toISOString();
  try {
    const html = await curlText(["-fLsS", "--compressed", "--connect-timeout", "8", "--max-time", "60", "-A", "Mozilla/5.0 DigitalToolsGuide-BenchmarkMonitor/2.0", url], 25 * 1024 * 1024);
    const rows = parseArtificialAnalysisLeaderboard(html).slice(0, 30);
    const methodologyVersion = parseArtificialAnalysisMethodology(html);
    if (rows.length < 10 || new Set(rows.map((row) => row.model)).size !== rows.length) throw new Error("invalid leaderboard rows");
    return {
      source: "Artificial Analysis",
      url,
      state: "ok",
      checkedAt,
      lastSuccessfulAt: checkedAt,
      methodologyVersion,
      rows,
    };
  } catch (error) {
    if (previous?.rows?.length >= 10) {
      return { ...previous, state: "stale", checkedAt, note: "本轮自动读取失败，当前展示上次成功快照", error: error.name };
    }
    return { source: "Artificial Analysis", url, state: "error", checkedAt, rows: [], note: "暂时无法读取榜单，页面不会发布可疑数字", error: error.name };
  }
}

let previousAutoSync = { exchange: null, gamsgo: [], history: [] };
try {
  previousAutoSync = JSON.parse(await readFile(autoSyncPath, "utf8"));
} catch {}

const exchange = await readExchange(previousAutoSync.exchange);
const subscriptionPurchaseLinks = await loadSubscriptionPurchaseLinks();
const allLinks = [...new Map([...staticLinks, ...subscriptionPurchaseLinks, ...promotionLinks].map((item) => [item.url, item])).values()];
const gamsgoLinks = allLinks.filter((item) => new URL(item.url).hostname.toLowerCase() === GAMSGO_HOST);
const otherLinks = allLinks.filter((item) => new URL(item.url).hostname.toLowerCase() !== GAMSGO_HOST);
const [otherLinkResults, artificialAnalysisLeaderboard] = await Promise.all([
  mapWithConcurrency(otherLinks, 8, checkLink),
  readArtificialAnalysisLeaderboard(previousAutoSync.artificialAnalysisLeaderboard),
]);
const gamsgoLinkResults = await mapWithConcurrency(gamsgoLinks, 2, async (item) => {
  const result = await checkLink(item);
  await wait(350);
  return result;
});
const linkResultByUrl = new Map([...otherLinkResults, ...gamsgoLinkResults].map((item) => [item.url, item]));
const linkResults = allLinks.map((item) => linkResultByUrl.get(item.url));
await wait(1_000);
const rawGamsgoResults = await mapWithConcurrency(gamsgoOffers, 1, async (item) => {
  const result = await readGamsgoOffer(item, previousAutoSync.gamsgo?.find((offer) => offer.slug === item.slug), exchange);
  await wait(750);
  return result;
});
const snapshotTime = Date.now();
const gamsgoResults = rawGamsgoResults.map((item) => retainGamsgoSnapshot(
  previousAutoSync.gamsgo?.find((offer) => offer.slug === item.slug),
  item,
  snapshotTime,
));

const checkedAt = new Date().toISOString();
const history = [...(previousAutoSync.history || [])];
for (const result of gamsgoResults) {
  const before = previousAutoSync.gamsgo?.find((offer) => offer.slug === result.slug)?.published;
  if (result.published && JSON.stringify(before) !== JSON.stringify(result.published)) {
    history.push({ changedAt: checkedAt, type: "gamsgo-price", slug: result.slug, before: before || null, after: result.published, sourceUrl: result.url });
  }
}

const previousTopModel = previousAutoSync.artificialAnalysisLeaderboard?.rows?.[0]?.model;
const currentTopModel = artificialAnalysisLeaderboard.rows?.[0]?.model;
if (currentTopModel && previousTopModel !== currentTopModel) {
  history.push({ changedAt: checkedAt, type: "artificial-analysis-leader", before: previousTopModel || null, after: currentTopModel, sourceUrl: artificialAnalysisLeaderboard.url });
}

const benchmarkResults = linkResults
  .filter((item) => item.kind === "benchmark")
  .map((item) => ({ source: item.id === "arena" ? "Arena" : "Artificial Analysis", url: item.url, state: item.state, checkedAt }));

const previousRows = previousAutoSync.artificialAnalysisLeaderboard?.rows || [];
const previousRankByModel = new Map(previousRows.map((row) => [row.model, row.rank]));
if (artificialAnalysisLeaderboard.rows?.length) {
  const sameDay = (previousAutoSync.artificialAnalysisLeaderboard?.lastSuccessfulAt || "").slice(0, 10) === (artificialAnalysisLeaderboard.lastSuccessfulAt || "").slice(0, 10);
  artificialAnalysisLeaderboard.rows = artificialAnalysisLeaderboard.rows.map((row) => {
    if (sameDay && typeof row.rankDelta === "number") return row;
    const prev = previousRankByModel.get(row.model);
    if (typeof prev === "number") {
      return { ...row, previousRank: prev, rankDelta: prev - row.rank };
    }
    return previousRows.length > 0 ? { ...row, previousRank: null, rankDelta: null } : row;
  });
}

let leaderboardHistory = [];
try {
  leaderboardHistory = JSON.parse(await readFile(leaderboardHistoryPath, "utf8"));
  if (!Array.isArray(leaderboardHistory)) leaderboardHistory = [];
} catch {
  leaderboardHistory = [];
}
const todayDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" }).format(new Date());
if (artificialAnalysisLeaderboard.state === "ok" && artificialAnalysisLeaderboard.rows?.length) {
  const snapshotEntry = {
    date: todayDate,
    checkedAt,
    source: "Artificial Analysis",
    methodologyVersion: artificialAnalysisLeaderboard.methodologyVersion || "Intelligence Index v4.1",
    top10: artificialAnalysisLeaderboard.rows.slice(0, 10).map((r) => ({
      rank: r.rank,
      model: r.model,
      company: r.company,
      intelligence: r.intelligence,
      rankDelta: r.rankDelta ?? null,
    })),
  };
  leaderboardHistory = [...leaderboardHistory.filter((item) => item.date !== todayDate), snapshotEntry].slice(-60);
}

let updatedGamsgoV2 = null;
try {
  const currentGamsgo = JSON.parse(await readFile(gamsgoV2Path, "utf8"));
  updatedGamsgoV2 = await syncGamsgoAiCatalog(currentGamsgo, exchange, checkedAt, todayDate);
} catch {
  updatedGamsgoV2 = null;
}

const autoOutput = { checkedAt, exchange, gamsgo: gamsgoResults, benchmarks: benchmarkResults, artificialAnalysisLeaderboard, history: history.slice(-100) };

const statusOutput = {
  checkedAt,
  policy: { publicLinks: "automatic-6h-host-aware-throttling", promotionTracking: "automatic-before-publish", publicPrices: "automatic-6h-sequential-retry-with-7d-last-good-snapshot", benchmarkLeaderboard: "automatic-6h-with-daily-history-snapshot", exchange: "automatic-6h", loginRequiredPrices: "manual-review" },
  links: linkResults,
  clients: [],
};

await mkdir(dataDirectory, { recursive: true });
await Promise.all([
  writeFile(syncStatusPath, `${JSON.stringify(statusOutput, null, 2)}\n`, "utf8"),
  writeFile(autoSyncPath, `${JSON.stringify(autoOutput, null, 2)}\n`, "utf8"),
  writeFile(leaderboardHistoryPath, `${JSON.stringify(leaderboardHistory, null, 2)}\n`, "utf8"),
  updatedGamsgoV2 ? writeFile(gamsgoV2Path, `${JSON.stringify(updatedGamsgoV2, null, 2)}\n`, "utf8") : Promise.resolve(),
]);

const hardFailures = linkResults.filter((item) => item.state === "error").length;
const readablePrices = gamsgoResults.filter((item) => ["ok", "price-changed", "stale"].includes(item.state) && item.published).length;
console.log(`同步完成：${linkResults.length} 个公开入口，${readablePrices}/${gamsgoResults.length} 项保留当前或7日内最近可信价格证据，Artificial Analysis 读取 ${artificialAnalysisLeaderboard.rows?.length || 0} 个模型。`);
if (hardFailures > 0) console.warn(`${hardFailures} 个入口检查失败，页面会保留异常标记。`);
