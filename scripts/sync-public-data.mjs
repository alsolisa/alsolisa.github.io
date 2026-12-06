import { mkdir, readFile, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { cnyValue, decidePublishedPrice, describeExecError, isAllowedOfficialDownload, mapWithConcurrency, normalizePriceToUsd, parseArtificialAnalysisLeaderboard, parseArtificialAnalysisMethodology, parseGamsgoPrice, parseLatestReleaseUrl, parseWestDataPlans, retainGamsgoSnapshot, retainReleaseSnapshot, validatePublicPrice } from "./sync-utils.mjs";
import { syncGamsgoAiCatalog } from "./sync-gamsgo-ai.mjs";
import { syncIntelFeed } from "./sync-intel-feed.mjs";

const execFileAsync = promisify(execFile);
const curl = process.platform === "win32" ? "curl.exe" : "curl";
const nullDevice = process.platform === "win32" ? "NUL" : "/dev/null";
const GAMSGO_HOST = "www.gamsgo.com";
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const dataDirectory = new URL("../data/", import.meta.url);
const autoSyncPath = new URL("../data/auto-sync.json", import.meta.url);
const syncStatusPath = new URL("../data/sync-status.json", import.meta.url);
const leaderboardHistoryPath = new URL("../data/leaderboard-history.json", import.meta.url);
const airportsV2Path = new URL("../data/airports-v2.json", import.meta.url);
const gamsgoV2Path = new URL("../data/gamsgo-v2.json", import.meta.url);
const intelFeedPath = new URL("../data/intel-feed.json", import.meta.url);
const publicFeedPath = new URL("../public/feed.json", import.meta.url);
const promotionManifest = JSON.parse(await readFile(new URL("../data/promotion-links.json", import.meta.url), "utf8"));
const promotionLinks = promotionManifest.links;

const staticLinks = [
  { id: "arena", url: "https://arena.ai/leaderboard", kind: "benchmark" },
  { id: "artificial-analysis", url: "https://artificialanalysis.ai/leaderboards/models", kind: "benchmark" },
  { id: "oracle-free-tier", url: "https://www.oracle.com/cloud/free/", kind: "official" },
  { id: "oracle-always-free-docs", url: "https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm", kind: "official" },
  { id: "unlid", url: "https://unlid.ai/", kind: "official" },
  { id: "experiential", url: "https://platform.experientiallabs.ai/models", kind: "official" },
  { id: "venice", url: "https://venice.ai/", kind: "official" },
  { id: "modal", url: "https://modal.com/", kind: "official" },
  { id: "imagefree", url: "https://imagefree.net/zh", kind: "official" },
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

const clientsV2Path = new URL("../data/clients-v2.json", import.meta.url);
const repositories = [
  { repository: "clash-verge-rev/clash-verge-rev", assetPattern: "^Clash\\.Verge_[0-9.]+_x64-setup\\.exe$" },
  { repository: "concord-net/FlClash", assetPattern: "^FlClash-[0-9.]+-android-arm64(?:\\.apk|-v8a\\.apk)$" },
  { repository: "MetaCubeX/ClashMetaForAndroid", assetPattern: "^cmfa-[0-9.]+-meta-arm64-v8a-release\\.apk$" },
  { repository: "hiddify/hiddify-app", assetPattern: "^Hiddify-Windows-Setup-x64(?:-v?[0-9.]+)?\\.exe$" },
];

async function loadCatalogOfficialLinks() {
  const source = await readFile(new URL("../data/catalog.ts", import.meta.url), "utf8");
  const urls = [...source.matchAll(/(?:url|officialUrl):\s*"(https?:\/\/[^"\s]+)"/g)].map((match) => match[1]);
  return [...new Set(urls)]
    .filter((url) => isAllowedOfficialDownload(url))
    .map((url, index) => ({ id: `catalog-official-${index + 1}`, url, kind: "download-source" }));
}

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

async function checkRelease(config, previous) {
  const { repository, assetPattern } = config;
  const releaseApiUrl = `https://api.github.com/repos/${repository}/releases/latest`;
  const latestReleaseUrl = `https://github.com/${repository}/releases/latest`;
  const headers = ["-H", "Accept: application/vnd.github+json"];
  const githubToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (githubToken) headers.push("-H", `Authorization: Bearer ${githubToken}`);
  try {
    const body = await curlText(["-fLsS", "--connect-timeout", "8", "--max-time", "30", "-A", "DigitalToolsGuide-ReleaseMonitor/1.0", ...headers, releaseApiUrl]);
    const release = JSON.parse(body);
    const asset = assetPattern ? release.assets?.find((item) => new RegExp(assetPattern, "i").test(item.name)) : null;
    if (assetPattern && (!asset?.browser_download_url || !asset?.size)) throw new Error("required release asset missing");
    return {
      repository,
      state: "ok",
      version: release.tag_name,
      releaseUrl: release.html_url,
      assets: (release.assets || []).map((a) => ({
        name: a.name,
        size: a.size,
        url: a.browser_download_url,
        sha256: a.digest?.startsWith("sha256:") ? a.digest.slice("sha256:".length).toUpperCase() : null,
      })),
      assetName: asset?.name || null,
      assetSize: asset?.size || null,
      assetUrl: asset?.browser_download_url || null,
      assetSha256: asset?.digest?.startsWith("sha256:") ? asset.digest.slice("sha256:".length).toUpperCase() : null,
      assetVerifiedAt: new Date().toISOString(),
    };
  } catch (error) {
    let version = null;
    let releaseUrl = null;
    try {
      const result = await curlText(["-L", "--connect-timeout", "8", "--max-time", "30", "-A", "DigitalToolsGuide-ReleaseMonitor/1.0", "-o", nullDevice, "-sS", "-w", "%{http_code}\t%{url_effective}", latestReleaseUrl]);
      const [statusText, finalUrl] = result.trim().split("\t");
      const status = Number(statusText);
      version = parseLatestReleaseUrl(finalUrl, repository);
      releaseUrl = status >= 200 && status < 400 ? finalUrl : null;
    } catch {}
    return retainReleaseSnapshot(previous, {
      repository,
      version,
      releaseUrl,
      error: `${error.name || "Error"}: official release asset metadata unavailable`,
    });
  }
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

async function readWestDataPlans() {
  const url = "https://wd-gold.net/cart.php";
  try {
    const html = await curlText(["-fLsS", "--compressed", "--connect-timeout", "8", "--max-time", "20", "-A", "Mozilla/5.0 DigitalToolsGuide-PriceMonitor/2.0", url], 4 * 1024 * 1024);
    const plans = parseWestDataPlans(html);
    if (plans.length >= 2) return { state: "ok", url, plans };
    return { state: "stale", url, plans: [] };
  } catch {
    return { state: "stale", url, plans: [] };
  }
}

let previousAutoSync = { exchange: null, gamsgo: [], history: [] };
try {
  previousAutoSync = JSON.parse(await readFile(autoSyncPath, "utf8"));
} catch {}

let previousSyncStatus = { clients: [] };
try {
  previousSyncStatus = JSON.parse(await readFile(syncStatusPath, "utf8"));
} catch {}

const exchange = await readExchange(previousAutoSync.exchange);
const catalogOfficialLinks = await loadCatalogOfficialLinks();
const subscriptionPurchaseLinks = await loadSubscriptionPurchaseLinks();
const allLinks = [...new Map([...staticLinks, ...catalogOfficialLinks, ...subscriptionPurchaseLinks, ...promotionLinks].map((item) => [item.url, item])).values()];
const gamsgoLinks = allLinks.filter((item) => new URL(item.url).hostname.toLowerCase() === GAMSGO_HOST);
const otherLinks = allLinks.filter((item) => new URL(item.url).hostname.toLowerCase() !== GAMSGO_HOST);
const [otherLinkResults, clientResults, artificialAnalysisLeaderboard, westDataLive] = await Promise.all([
  mapWithConcurrency(otherLinks, 12, checkLink),
  Promise.all(repositories.map((config) => checkRelease(config, previousSyncStatus.clients?.find((client) => client.repository === config.repository)))),
  readArtificialAnalysisLeaderboard(previousAutoSync.artificialAnalysisLeaderboard),
  readWestDataPlans(),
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
const unreadableGamsgoResults = rawGamsgoResults.filter((item) => item.state === "unreadable");
if (unreadableGamsgoResults.length > 0) {
  console.warn(`${unreadableGamsgoResults.length} 个 GamsGo 商品页没有提取出稳定价格；最多保留7天内最近一次可信价格，并在页面明确标记。`);
  for (const result of unreadableGamsgoResults) console.warn(`- ${result.slug}: ${result.error || result.note || "price parser returned no result"}`);
}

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

// Sync latest release versions & direct download assets straight into data/clients-v2.json
const releaseByRepo = new Map(clientResults.map((r) => [r.repository, r]));
let updatedClientsV2 = null;
try {
  const currentClients = JSON.parse(await readFile(clientsV2Path, "utf8"));
  updatedClientsV2 = currentClients.map((client) => {
    const live = client.repository ? releaseByRepo.get(client.repository) : null;
    if (!live || live.state !== "ok") return client;
    const matchedAsset = client.assetPattern && Array.isArray(live.assets)
      ? live.assets.find((a) => new RegExp(client.assetPattern, "i").test(a.name))
      : null;
    return {
      ...client,
      version: live.version || client.version,
      lastCheckedAt: checkedAt,
      ...(matchedAsset ? {
        directDownloadUrl: matchedAsset.url,
        directAssetName: matchedAsset.name,
        directAssetSizeBytes: matchedAsset.size,
        directAssetSha256: matchedAsset.sha256 || client.directAssetSha256,
      } : {}),
    };
  });
} catch {
  updatedClientsV2 = null;
}

// Sync live WestData public store plans & Nexitally login-gated metadata into data/airports-v2.json
let updatedAirportsV2 = null;
try {
  const currentAirports = JSON.parse(await readFile(airportsV2Path, "utf8"));
  updatedAirportsV2 = currentAirports.map((airport) => {
    if (airport.id === "westdata" && westDataLive.state === "ok" && westDataLive.plans.length >= 2) {
      const nextAudit = {
        ...airport.pricingAudit,
        sourceName: "WestData 官方公开购买页",
        sourceUrl: westDataLive.url,
        upstreamUpdatedAt: todayDate,
        lastSyncedAt: checkedAt,
        lastSuccessfulAt: checkedAt,
        syncState: "ok",
      };
      delete nextAudit.failureNote;
      return {
        ...airport,
        links: {
          ...airport.links,
          pricingSourceUrl: westDataLive.url,
          lastCheckedAt: checkedAt,
          accessCondition: "mainland-direct",
          accessNote: "公开购买页通常可直接查看套餐；注册下单时按结算页提示完成即可。",
        },
        pricingAudit: nextAudit,
        plans: westDataLive.plans,
      };
    }
    if (airport.id === "nexitally") {
      const nextAudit = {
        ...airport.pricingAudit,
        lastSyncedAt: checkedAt,
        syncState: "login-gated",
      };
      delete nextAudit.failureNote;
      return {
        ...airport,
        links: {
          ...airport.links,
          lastCheckedAt: checkedAt,
          accessCondition: "proxy-likely",
          accessNote: "官网启用了人机验证与登录门槛，且不同地区网络连通性不同，请以登录后页面实时套餐为准。",
        },
        pricingAudit: nextAudit,
      };
    }
    return airport;
  });
} catch {
  updatedAirportsV2 = null;
}

// Sync full 10-product GamsGo AI catalog with multi-duration SKUs & BTzCM affiliate links into data/gamsgo-v2.json
let updatedGamsgoV2 = null;
try {
  const currentGamsgo = JSON.parse(await readFile(gamsgoV2Path, "utf8"));
  updatedGamsgoV2 = await syncGamsgoAiCatalog(currentGamsgo, exchange, checkedAt, todayDate);
} catch {
  updatedGamsgoV2 = null;
}

const cleanClientResults = clientResults.map((item) => {
  const copy = { ...item };
  delete copy.assets;
  return copy;
});

const autoOutput = { checkedAt, exchange, gamsgo: gamsgoResults, benchmarks: benchmarkResults, artificialAnalysisLeaderboard, history: history.slice(-100) };

// Live multi-source intel feed sync (deals + AI frontier only; retains last-good snapshot on total failure)
let previousIntelFeed = null;
try {
  previousIntelFeed = JSON.parse(await readFile(intelFeedPath, "utf8"));
} catch {}
let updatedIntelFeed = null;
try {
  updatedIntelFeed = await syncIntelFeed({
    previousFeed: previousIntelFeed,
    autoSyncData: autoOutput,
    githubToken: process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "",
  });
} catch (error) {
  console.warn(`今日情报同步异常，已保留上次成功快照：${error?.message || error}`);
}

const statusOutput = {
  checkedAt,
  policy: { publicLinks: "automatic-2h-host-aware-throttling", promotionTracking: "automatic-before-publish", clientReleases: "automatic-2h-with-direct-assets", publicPrices: "automatic-2h-sequential-retry-with-7d-last-good-snapshot", benchmarkLeaderboard: "automatic-2h-with-daily-history-snapshot", intelFeed: "automatic-2h-multi-source-public-rss-api-and-mirror", exchange: "automatic-2h", loginRequiredPrices: "manual-review" },
  links: linkResults,
  clients: cleanClientResults,
};

const serializedIntel = updatedIntelFeed ? `${JSON.stringify(updatedIntelFeed, null, 2)}\n` : null;

await mkdir(dataDirectory, { recursive: true });
await Promise.all([
  writeFile(new URL("../data/sync-status.json", import.meta.url), `${JSON.stringify(statusOutput, null, 2)}\n`, "utf8"),
  writeFile(autoSyncPath, `${JSON.stringify(autoOutput, null, 2)}\n`, "utf8"),
  writeFile(leaderboardHistoryPath, `${JSON.stringify(leaderboardHistory, null, 2)}\n`, "utf8"),
  updatedClientsV2 ? writeFile(clientsV2Path, `${JSON.stringify(updatedClientsV2, null, 2)}\n`, "utf8") : Promise.resolve(),
  updatedAirportsV2 ? writeFile(airportsV2Path, `${JSON.stringify(updatedAirportsV2, null, 2)}\n`, "utf8") : Promise.resolve(),
  updatedGamsgoV2 ? writeFile(gamsgoV2Path, `${JSON.stringify(updatedGamsgoV2, null, 2)}\n`, "utf8") : Promise.resolve(),
  serializedIntel
    ? Promise.all([writeFile(intelFeedPath, serializedIntel, "utf8"), writeFile(publicFeedPath, serializedIntel, "utf8")])
    : readFile(intelFeedPath, "utf8").then((raw) => writeFile(publicFeedPath, raw, "utf8")).catch(() => {}),
]);

const hardFailures = linkResults.filter((item) => item.state === "error").length + clientResults.filter((item) => item.state === "error").length;
const readablePrices = gamsgoResults.filter((item) => ["ok", "price-changed", "stale"].includes(item.state) && item.published).length;
const intelCount = updatedIntelFeed?.items?.length || previousIntelFeed?.items?.length || 0;
console.log(`同步完成：${linkResults.length} 个公开入口，${clientResults.length} 个客户端项目，${readablePrices}/${gamsgoResults.length} 项保留当前或7日内最近可信价格证据，Artificial Analysis 读取 ${artificialAnalysisLeaderboard.rows?.length || 0} 个模型，今日情报收录 ${intelCount} 条。`);
if (hardFailures > 0) console.warn(`${hardFailures} 个入口或客户端版本检查失败，页面会保留异常标记。`);
