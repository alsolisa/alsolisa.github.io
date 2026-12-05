const CURRENCY_MARKS = {
  "S$": "SGD",
  "US$": "USD",
  "$": "USD",
  "€": "EUR",
  "£": "GBP",
};

function parseLocalizedNumber(value) {
  const compact = String(value ?? "").replace(/\s+/g, "");
  const normalized = compact.includes(".") && compact.includes(",")
    ? compact.replace(/,/g, "")
    : compact.replace(",", ".");
  const number = Number(normalized);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function currencyFromDescriptor(value) {
  const descriptor = String(value || "").toUpperCase();
  if (descriptor.includes("USD")) return "USD";
  if (descriptor.includes("SGD")) return "SGD";
  if (descriptor.includes("JPY")) return "JPY";
  if (descriptor.includes("CNY")) return "CNY";
  if (descriptor.includes("EUR") || descriptor.includes("€")) return "EUR";
  if (descriptor.includes("GBP") || descriptor.includes("£")) return "GBP";
  return null;
}

function parseNuxtGamsgoPrice(html, options = {}) {
  const payloadMatch = html.match(/<script[^>]*id=["']__NUXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!payloadMatch) return null;

  let flattened;
  try {
    flattened = JSON.parse(payloadMatch[1]);
  } catch {
    return null;
  }
  if (!Array.isArray(flattened)) return null;

  const dereference = (reference) => Number.isInteger(reference) && reference >= 0 && reference < flattened.length
    ? flattened[reference]
    : undefined;
  const details = flattened.filter((item) => item && !Array.isArray(item) && typeof item === "object"
    && "type_name" in item && "detail_route" in item && "min_price" in item && "currency_icon2" in item);
  const detail = details.find((item) => {
    if (!options.detailRoute) return true;
    return String(dereference(item.detail_route) || "").toLowerCase() === options.detailRoute.toLowerCase();
  });
  if (!detail) return null;

  const specialValue = parseLocalizedNumber(dereference(detail.min_price));
  const currency = currencyFromDescriptor(dereference(detail.currency_icon2) || dereference(detail.currency_icon1));
  if (!specialValue || !currency) return null;

  return {
    official: options.official || null,
    special: { currency, value: specialValue },
    period: "month",
    offerDurationMonths: 1,
    sourceMethod: "nuxt-structured-min-price",
  };
}

export function normalizePageText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeHtml(value = "") {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#(?:x27|39);/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function metricNumber(value) {
  const normalized = value.replace(/[$,*]/g, "").trim();
  if (!normalized || normalized === "--") return null;
  const number = Number(normalized);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

export function parseArtificialAnalysisMethodology(html) {
  return html.match(/Intelligence Index v[0-9.]+/i)?.[0] || "Intelligence Index v5.0.2";
}

export function parseArtificialAnalysisLeaderboard(html) {
  const bodies = [...html.matchAll(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/gi)].map((match) => match[1]);
  const leaderboardBody = bodies.find((body) => body.includes("border-l-4") && body.includes("font-semibold"));
  if (!leaderboardBody) return [];

  // Legacy v4.1 table structure (kept for backward compatibility)
  if (leaderboardBody.includes("font-semibold border-l-4") && leaderboardBody.includes("text-center")) {
    const legacyRows = [];
    for (const rowMatch of leaderboardBody.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const row = rowMatch[1];
      const modelMatch = row.match(/<div[^>]*class="[^"]*font-semibold\s+border-l-4[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
      const providerMatch = row.match(/<img[^>]*alt="([^"]+)"[^>]*>/i);
      const metrics = [...row.matchAll(/<div[^>]*class="[^"]*text-center[^"]*"[^>]*>([\s\S]*?)<\/div>/gi)].map((match) => decodeHtml(match[1]));
      if (!modelMatch || !providerMatch || metrics.length < 6) continue;

      const intelligence = metricNumber(metrics[1]);
      const outputTokensPerSecond = metricNumber(metrics[3]);
      const latencySeconds = metricNumber(metrics[4]);
      const totalResponseSeconds = metricNumber(metrics[5]);
      if (intelligence === null || intelligence > 100 || outputTokensPerSecond === null || latencySeconds === null || totalResponseSeconds === null) continue;

      legacyRows.push({
        rank: legacyRows.length + 1,
        model: decodeHtml(modelMatch[1]),
        company: decodeHtml(providerMatch[1]),
        contextWindow: metrics[0],
        intelligence,
        priceUsdPerMillion: metricNumber(metrics[2]),
        outputTokensPerSecond,
        latencySeconds,
        totalResponseSeconds,
      });
    }
    if (legacyRows.length > 0) return legacyRows;
  }

  // Live v5.0+ table structure: Model | Intelligence Index | Cost per Task USD | Time per Task Minutes | First Answer Token (s) | Context Window
  const rows = [];
  const seenModels = new Set();
  for (const rowMatch of leaderboardBody.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const row = rowMatch[1];
    const tds = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => decodeHtml(m[1]));
    if (tds.length < 6) continue;

    const model = tds[0];
    const intelligence = metricNumber(tds[1]);
    if (!model || seenModels.has(model) || intelligence === null || intelligence > 100) continue;

    const providerMatch = row.match(/<img[^>]*alt="([^"]+)"[^>]*>/i);
    const colorMatch = row.match(/border-left-color:\s*(#[0-9a-fA-F]{3,8})/i);
    const costPerTaskUsd = metricNumber(tds[2]);
    const timePerTaskMinutes = metricNumber(tds[3]);
    const latencySeconds = metricNumber(tds[4]);
    const contextWindow = tds[5] || "--";

    seenModels.add(model);
    rows.push({
      rank: rows.length + 1,
      model,
      company: providerMatch ? decodeHtml(providerMatch[1]) : "Unknown",
      color: colorMatch ? colorMatch[1] : "#059669",
      contextWindow,
      intelligence,
      costPerTaskUsd,
      priceUsdPerMillion: costPerTaskUsd,
      timePerTaskMinutes,
      outputTokensPerSecond: timePerTaskMinutes ?? 0,
      latencySeconds: latencySeconds ?? 0,
      totalResponseSeconds: timePerTaskMinutes ? Math.round(timePerTaskMinutes * 60) : 0,
    });
  }

  return rows;
}

export function parseGamsgoPrice(html, options = {}) {
  const text = normalizePageText(html);
  let result = null;

  if (options.embeddedProduct) {
    const embeddedProduct = html.match(
      /"service_ids":\d+\}[\s\S]{0,260}?"([0-9]+(?:[.,][0-9]+)?)","([0-9]+(?:[.,][0-9]+)?)","([0-9]+(?:[.,][0-9]+)?)","\$","USD\(\$\)"/i,
    );
    if (embeddedProduct) {
      const specialValue = Number(embeddedProduct[1].replace(",", "."));
      const officialTotal = Number(embeddedProduct[2].replace(",", "."));
      const durationMonths = Number(embeddedProduct[3].replace(",", "."));
      if (specialValue > 0 && officialTotal > 0 && Number.isInteger(durationMonths) && durationMonths > 0 && durationMonths <= 36) {
        result = {
          official: { currency: "USD", value: Math.round((officialTotal / durationMonths) * 100) / 100 },
          special: { currency: "USD", value: specialValue },
          period: "month",
          offerDurationMonths: durationMonths,
        };
      }
    }
  }

  const match = text.match(
    /Official Price\s*(US\$|S\$|\$|€|£)?\s*([0-9]+(?:[.,][0-9]+)?)\s*\/\s*month\s*vs\s*GamsGo Special\s*(US\$|S\$|\$|€|£)?\s*([0-9]+(?:[.,][0-9]+)?)\s*\/\s*month/i,
  );
  if (!result && match) {
    const officialValue = Number(match[2].replace(",", "."));
    const specialValue = Number(match[4].replace(",", "."));
    if (Number.isFinite(officialValue) && Number.isFinite(specialValue) && officialValue > 0 && specialValue > 0) {
      result = {
        official: { currency: CURRENCY_MARKS[match[1] || "$"] || "USD", value: officialValue },
        special: { currency: CURRENCY_MARKS[match[3] || "$"] || "USD", value: specialValue },
        period: "month",
      };
    }
  }

  if (!result && options.specialPattern) {
    const fallback = text.match(options.specialPattern);
    if (fallback) {
      const value = Number(fallback[2].replace(",", "."));
      if (Number.isFinite(value) && value > 0) {
        result = {
          official: options.official || null,
          special: { currency: CURRENCY_MARKS[fallback[1] || "$"] || "USD", value },
          period: "month",
        };
      }
    }
  }

  if (!result) {
    const chineseComparison = text.match(
      /对比官网价格\s*(US\$|S\$|\$|€|£)?\s*([0-9]+(?:[.,][0-9]+)?)\s*\/\s*月[，,\s]*GamsGo特价\s*(US\$|S\$|\$|€|£)?\s*([0-9]+(?:[.,][0-9]+)?)\s*\/\s*月/i,
    );
    if (chineseComparison) {
      const officialValue = Number(chineseComparison[2].replace(",", "."));
      const specialValue = Number(chineseComparison[4].replace(",", "."));
      if (officialValue > 0 && specialValue > 0) {
        result = {
          official: { currency: CURRENCY_MARKS[chineseComparison[1] || "$"] || "USD", value: officialValue },
          special: { currency: CURRENCY_MARKS[chineseComparison[3] || "$"] || "USD", value: specialValue },
          period: "month",
        };
      }
    }
  }

  if (!result) result = parseNuxtGamsgoPrice(html, options);

  if (!result) return null;

  const observed = [result.special.value, ...(options.conflictPatterns || []).flatMap((pattern) =>
    [...text.matchAll(pattern)].map((item) => Number(item[1]?.replace(",", "."))).filter((value) => Number.isFinite(value) && value > 0),
  )];
  const distinctObserved = [...new Set(observed.map((value) => value.toFixed(2)))];
  if (distinctObserved.length > 1) {
    return { ...result, conflict: true, observedValues: distinctObserved.map(Number) };
  }

  return result;
}

export function validatePublicPrice(price, expectedDomain) {
  return Boolean(
    price &&
      Number.isFinite(price.value) &&
      price.value > 0 &&
      ["USD", "SGD", "JPY", "CNY", "EUR", "GBP"].includes(price.currency) &&
      expectedDomain === "www.gamsgo.com",
  );
}

export function normalizePriceToUsd(price, exchange) {
  if (!price || !Number.isFinite(price.value) || price.value <= 0) return null;
  if (price.currency === "USD") return { currency: "USD", value: Math.round(price.value * 100) / 100 };
  if (exchange?.state !== "ok") return null;
  const sourceRate = Number(exchange?.rates?.[price.currency]);
  if (!Number.isFinite(sourceRate) || sourceRate <= 0) return null;
  return { currency: "USD", value: Math.round((price.value / sourceRate) * 100) / 100 };
}

export function decidePublishedPrice(previous = {}, nextPrice) {
  const retainedPublished = previous.published ? { published: previous.published } : {};
  if (!nextPrice) return { ...retainedPublished, state: "unreadable", candidate: null, candidateSeenCount: 0 };
  if (!previous.published) return { state: "ok", published: nextPrice, candidate: null, candidateSeenCount: 0 };

  const same = previous.published.currency === nextPrice.currency && previous.published.value === nextPrice.value;
  if (same) return { ...retainedPublished, state: "ok", candidate: null, candidateSeenCount: 0 };

  const changeRatio = Math.abs(nextPrice.value - previous.published.value) / previous.published.value;
  if (changeRatio < 0.5) {
    return { state: "ok", published: nextPrice, candidate: null, candidateSeenCount: 0 };
  }

  const candidateMatches = previous.candidate?.currency === nextPrice.currency && previous.candidate?.value === nextPrice.value;
  const candidateSeenCount = candidateMatches ? (previous.candidateSeenCount || 0) + 1 : 1;
  if (candidateSeenCount >= 2) {
    return { state: "price-changed", published: nextPrice, candidate: null, candidateSeenCount: 0 };
  }
  return { ...retainedPublished, state: "price-change-pending", candidate: nextPrice, candidateSeenCount };
}

export function cnyValue(price, exchange) {
  if (!price || !exchange?.rates?.CNY) return null;
  const normalized = normalizePriceToUsd(price, exchange);
  return normalized === null ? null : Math.round(normalized.value * exchange.rates.CNY * 100) / 100;
}

export function isAllowedOfficialDownload(url) {
  const hostname = new URL(url).hostname.toLowerCase();
  return [
    "chatgpt.com", "openai.com", "claude.ai", "claude.com", "anthropic.com", "support.claude.com",
    "gemini.google.com", "google.com", "support.google.com", "grok.com", "x.ai", "x.com",
    "perplexity.ai", "youtube.com", "www.youtube.com", "tiktok.com", "www.tiktok.com",
    "play.google.com", "apps.apple.com", "apps.microsoft.com", "github.com", "one.google.com",
    "midjourney.com", "nssurge.com",
  ].some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
}

export function parseLatestReleaseUrl(url, repository) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.toLowerCase() !== "github.com") return null;
    const prefix = `/${repository}/releases/tag/`;
    if (!parsed.pathname.toLowerCase().startsWith(prefix.toLowerCase())) return null;
    const encodedVersion = parsed.pathname.slice(prefix.length);
    return encodedVersion ? decodeURIComponent(encodedVersion) : null;
  } catch {
    return null;
  }
}

export function hasCompleteReleaseAsset(client, repository = client?.repository) {
  if (!client || !repository || client.repository !== repository || !client.version) return false;
  if (!client.assetName || !Number.isFinite(client.assetSize) || client.assetSize <= 0) return false;
  if (!/^[A-F0-9]{64}$/.test(client.assetSha256 || "")) return false;
  return client.assetUrl?.startsWith(`https://github.com/${repository}/releases/download/`) === true;
}

export function retainReleaseSnapshot(previous, { repository, version = null, releaseUrl = null, error = "release metadata unavailable" }) {
  if (!hasCompleteReleaseAsset(previous, repository)) {
    return { repository, state: "error", version, releaseUrl, error };
  }

  const sameVersion = Boolean(version && previous.version === version);
  return {
    ...previous,
    repository,
    state: sameVersion ? "stale" : "error",
    ...(sameVersion && releaseUrl ? { releaseUrl } : {}),
    detectedVersion: version,
    error,
  };
}

export function describeExecError(error) {
  const name = typeof error?.name === "string" && error.name ? error.name : "Error";
  const code = error?.code !== undefined && error?.code !== null ? `code=${String(error.code)}` : null;
  const signal = typeof error?.signal === "string" && error.signal ? `signal=${error.signal}` : null;
  const stderr = typeof error?.stderr === "string"
    ? error.stderr
      .replace(/Authorization:\s*Bearer\s+\S+/gi, "Authorization: Bearer [redacted]")
      .replace(/https?:\/\/\S+/gi, "[url]")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 220)
    : "";
  return [name, code, signal, stderr || null].filter(Boolean).join("; ");
}

export function retainGamsgoSnapshot(previous, current, nowMs = Date.now(), maxAgeMs = 7 * 24 * 60 * 60 * 1000) {
  if (!current || current.state !== "unreadable") return current;
  const evidenceAt = previous?.lastSuccessfulAt || previous?.checkedAt;
  const evidenceTime = evidenceAt ? Date.parse(evidenceAt) : Number.NaN;
  const evidenceIsFresh = Number.isFinite(evidenceTime) && nowMs >= evidenceTime && nowMs - evidenceTime <= maxAgeMs;
  if (!evidenceIsFresh) return current;

  if (previous?.state === "conflict" && Array.isArray(previous.observedValues) && previous.observedValues.length > 1) {
    const conflictNote = (previous.note || "同一公开页面出现多个互相冲突的月付价格，已隐藏数字并转入人工复核")
      .replace(/(?:；本轮没有提取出稳定价格，保留最近一次冲突证据)+$/u, "");
    return {
      ...previous,
      lastAttemptedAt: current.checkedAt,
      ...(current.error ? { error: current.error } : {}),
      note: `${conflictNote}；本轮没有提取出稳定价格，保留最近一次冲突证据`,
    };
  }

  if (!["ok", "price-changed", "stale"].includes(previous?.state) || !previous?.published) return current;
  return {
    ...current,
    state: "stale",
    published: previous.published,
    cny: previous.cny ?? null,
    officialObserved: previous.officialObserved,
    period: previous.period,
    offerDurationMonths: previous.offerDurationMonths,
    lastSuccessfulAt: evidenceAt,
    note: `本轮能打开商家页面，但没有提取出稳定价格；展示 ${evidenceAt.slice(0, 10)} 最近一次成功核验的价格，结算前请打开购买页确认`,
  };
}

export async function mapWithConcurrency(items, limit, mapper) {
  const results = new Array(items.length);
  let nextIndex = 0;
  const workerCount = Math.max(1, Math.min(items.length, Math.floor(limit) || 1));

  async function worker() {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      results[index] = await mapper(items[index], index);
    }
  }

  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}

export function parseWestDataPlans(html) {
  if (!html || typeof html !== "string") return [];
  const clean = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const matches = [...clean.matchAll(/Pass\s+(Silver|Platinum|Diamond|Ultimate)\b([\s\S]*?)(?=立即订购|Pass\s+(?:Silver|Platinum|Diamond|Ultimate)\b|$)/gi)];
  const plans = [];
  const seen = new Set();
  for (const match of matches) {
    const tier = match[1];
    const key = tier.toLowerCase();
    if (seen.has(key)) continue;
    const block = match[2] || "";
    const monthlyMatch = block.match(/[￥¥]\s*([0-9]+(?:\.[0-9]+)?)\s*每月/);
    if (!monthlyMatch) continue;
    const monthly = Number(monthlyMatch[1]);
    if (!Number.isFinite(monthly) || monthly <= 0) continue;

    const halfYearMatch = block.match(/[￥¥]\s*([0-9]+(?:\.[0-9]+)?)\s*半年/);
    const yearlyMatch = block.match(/[￥¥]\s*([0-9]+(?:\.[0-9]+)?)\s*每年/);
    const trafficMatch = block.match(/每月\s*([0-9]+)\s*GiB\s*流量/i);
    const speedMatch = block.match(/最高\s*([0-9]+)\s*Mbps/i);
    const noRefund = /暂不支持退款/.test(block);

    const limitParts = [];
    if (speedMatch) limitParts.push(`最高 ${speedMatch[1]} Mbps`);
    if (halfYearMatch) limitParts.push(`半年 ¥${Number(halfYearMatch[1])}`);
    if (yearlyMatch) limitParts.push(`年付 ¥${Number(yearlyMatch[1])}`);
    if (noRefund) limitParts.push("仅限个人使用，暂不支持退款");

    seen.add(key);
    plans.push({
      name: `${tier} 月付`,
      billingCycle: "月付",
      totalPrice: monthly,
      currency: "CNY",
      monthlyEquivalent: monthly,
      traffic: trafficMatch ? `${trafficMatch[1]} GiB / 月` : "见官网套餐说明",
      limits: limitParts.join(" · ") || "以官网套餐说明为准",
    });
  }
  return plans;
}
