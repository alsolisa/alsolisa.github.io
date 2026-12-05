"use client";

import { useCallback, useEffect, useState } from "react";
import type { GamsGoCuratedOffer, GamsGoSkuOption } from "../../data/upgrade-contracts";

type CategoryFilter = "all" | "in-stock" | "chat" | "coding" | "search-and-market";
type LiveSyncStatus = "idle" | "syncing" | "live" | "fallback";

const PARTNER_CODE = "BTzCM";
const DETAIL_ROUTES: Record<string, string> = {
  chatgpt: "chatgpt",
  codex: "codex",
  perplexity: "perplexity_ai",
  "google-antigravity": "google-ai-ultra",
  gemini: "gemini",
  "gemini-recharge": "gemini-recharge",
  cursor: "cursor",
  grok: "grok",
  "grok-bot": "grok-bot",
};

const brandMonograms: Record<string, { label: string; bg: string; color: string }> = {
  chatgpt: { label: "GPT", bg: "#10a37f", color: "#fff" },
  codex: { label: "CX", bg: "#1f2937", color: "#fff" },
  claude: { label: "CL", bg: "#cc785c", color: "#fff" },
  perplexity: { label: "PX", bg: "#0f766e", color: "#fff" },
  "google-antigravity": { label: "AG", bg: "#2563eb", color: "#fff" },
  gemini: { label: "GM", bg: "#1a73e8", color: "#fff" },
  "gemini-recharge": { label: "GR", bg: "#0284c7", color: "#fff" },
  cursor: { label: "CU", bg: "#111827", color: "#fff" },
  grok: { label: "GK", bg: "#334155", color: "#fff" },
  "grok-bot": { label: "GB", bg: "#4f46e5", color: "#fff" },
};

function formatUsd(val: number) {
  return `$${val.toFixed(2).replace(/\.00$/, "")}`;
}

function detectCurrencyCode(label = "") {
  const upper = String(label || "").toUpperCase();
  if (upper.includes("USD") || upper === "$") return "USD";
  if (upper.includes("JPY")) return "JPY";
  if (upper.includes("EUR") || upper === "€") return "EUR";
  if (upper.includes("GBP") || upper === "£") return "GBP";
  if (upper.includes("SGD") || upper === "S$") return "SGD";
  if (upper.includes("CNY") || upper.includes("RMB")) return "CNY";
  return "USD";
}

function convertToUsdAndCny(rawAmount: unknown, currencyLabel: string, rates: Record<string, number>) {
  const numeric = Number(String(rawAmount ?? "").replace(/,/g, ""));
  if (!Number.isFinite(numeric) || numeric <= 0) return { usd: null, cny: null };
  const code = detectCurrencyCode(currencyLabel);
  let usd = numeric;
  if (code !== "USD") {
    const rate = Number(rates[code]);
    if (!Number.isFinite(rate) || rate <= 0) return { usd: null, cny: null };
    usd = Math.round((numeric / rate) * 100) / 100;
  } else {
    usd = Math.round(numeric * 100) / 100;
  }
  const cnyRate = Number(rates.CNY);
  const cny = Number.isFinite(cnyRate) && cnyRate > 0 ? Math.round(usd * cnyRate) : null;
  return { usd, cny };
}

function cleanSeatLabel(screenContent = "", seatType = "", slug = "") {
  const base = String(screenContent || "").trim();
  const seat = String(seatType || "").trim();
  if (/x\s*subscription\s*premium/i.test(base)) {
    if (slug === "cursor") return "Cursor 独享会员";
    if (slug === "grok") return "Grok 独享会员";
    if (slug === "grok-bot") return "Grok Bot 独享会员";
  }
  if (!seat || base.includes(seat)) return base || "标准方案";
  if (seat.includes("不含积分")) return base;
  return `${base}（${seat}）`;
}

interface RawGamsgoScreen {
  screen_id?: number;
  screen_content?: string;
  seat_type?: string;
  sale_price?: string | number;
  average_price?: string | number;
  currency_icon2?: string;
  currency_icon1?: string;
}

interface RawGamsgoMonth {
  month?: number;
  month_content?: string;
  screen?: RawGamsgoScreen[];
}

interface RawGamsgoSkuPayload {
  code?: number;
  data?: {
    show_status?: number;
    plan?: { month?: RawGamsgoMonth[] };
    repayment?: { month?: RawGamsgoMonth[] };
  };
}

function parseBrowserSkuPayload(
  offer: GamsGoCuratedOffer,
  payload: RawGamsgoSkuPayload,
  inStock: boolean,
  rates: Record<string, number>,
): GamsGoSkuOption[] {
  const data = payload?.data;
  if (!data || data.show_status === 6) return [];
  const detailRoute = DETAIL_ROUTES[offer.slug];
  if (!detailRoute) return [];
  const buyUrl = `https://www.gamsgo.com/details/${detailRoute}/partner/${PARTNER_CODE}`;
  const out: GamsGoSkuOption[] = [];
  const seen = new Set<string>();

  const collect = (monthList: RawGamsgoMonth[] | undefined, billingLabel: string, prefix: string) => {
    for (const m of monthList || []) {
      const months = Number(m.month) || 1;
      const durationLabel = m.month_content || `${months}个月`;
      for (const s of m.screen || []) {
        const variantLabel = cleanSeatLabel(s.screen_content, s.seat_type, offer.slug);
        const curLabel = s.currency_icon2 || s.currency_icon1 || "USD";
        const total = convertToUsdAndCny(s.sale_price, curLabel, rates);
        if (!total.usd) continue;
        const avg = convertToUsdAndCny(s.average_price, curLabel, rates);
        const monthlyUsd = avg.usd || Math.round((total.usd / months) * 100) / 100;
        const key = `${months}|${variantLabel}|${billingLabel}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({
          id: `live-${prefix}-${offer.typeId}-${months}-${s.screen_id || out.length}`,
          channel: "official",
          channelLabel: "GamsGo 自营",
          durationLabel,
          months,
          variantLabel,
          billingLabel,
          totalUsd: total.usd,
          monthlyUsd,
          totalCny: total.cny,
          inStock,
          buyUrl,
        });
      }
    }
  };

  collect(data.repayment?.month, "自动续费价", "repay");
  collect(data.plan?.month, "单次购买", "once");
  out.sort((a, b) => a.months - b.months || a.totalUsd - b.totalUsd);
  return out;
}

function ProductCard({ offer }: { offer: GamsGoCuratedOffer }) {
  const officialSkus = offer.skus.filter((s) => s.channel === "official");
  const marketSkus = offer.skus.filter((s) => s.channel === "marketplace");
  const hasBothChannels = officialSkus.length > 0 && marketSkus.length > 0;

  const defaultChannel: "official" | "marketplace" =
    officialSkus.length > 0 && (offer.inStock || marketSkus.length === 0) ? "official" : "marketplace";

  const [channelOverride, setChannelOverride] = useState<"official" | "marketplace" | null>(null);
  const channel = channelOverride ?? defaultChannel;
  const activePool = channel === "official" ? officialSkus : marketSkus;

  const dedupedPool: GamsGoSkuOption[] = (() => {
    if (channel === "official") return activePool;
    const seen = new Set<string>();
    return activePool
      .filter((sku) => {
        const key = `${sku.months}|${sku.totalUsd}|${sku.variantLabel.slice(0, 14)}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 3);
  })();

  const durations = [...new Map(dedupedPool.map((s) => [s.months, s.durationLabel])).entries()];
  const [selectedSkuId, setSelectedSkuId] = useState<string>("");
  const [showCaution, setShowCaution] = useState(false);

  const defaultSku =
    dedupedPool.length > 0
      ? [...dedupedPool].sort((a, b) => a.totalUsd - b.totalUsd)[0]
      : null;
  const selectedSku = dedupedPool.find((s) => s.id === selectedSkuId) || defaultSku;
  const sameDurationSkus = selectedSku ? dedupedPool.filter((s) => s.months === selectedSku.months) : [];
  const variantsForDuration = [...new Set(sameDurationSkus.map((s) => s.variantLabel))];
  const billingsForSelection = selectedSku
    ? sameDurationSkus.filter((s) => s.variantLabel === selectedSku.variantLabel)
    : [];

  const handleChannelChange = (next: "official" | "marketplace") => {
    setChannelOverride(next);
    setSelectedSkuId("");
  };

  const handleDurationClick = (months: number) => {
    const candidates = dedupedPool.filter((s) => s.months === months);
    const matched =
      candidates.find(
        (s) =>
          selectedSku &&
          s.variantLabel === selectedSku.variantLabel &&
          s.billingLabel === selectedSku.billingLabel,
      ) ||
      candidates.find((s) => selectedSku && s.variantLabel === selectedSku.variantLabel) ||
      candidates[0];
    if (matched) setSelectedSkuId(matched.id);
  };

  const handleVariantClick = (variantLabel: string) => {
    const candidates = sameDurationSkus.filter((s) => s.variantLabel === variantLabel);
    const matched =
      candidates.find((s) => selectedSku && s.billingLabel === selectedSku.billingLabel) ||
      candidates[0];
    if (matched) setSelectedSkuId(matched.id);
  };

  const mono = brandMonograms[offer.slug] || { label: offer.name.slice(0, 2).toUpperCase(), bg: "#059669", color: "#fff" };
  const ctaUrl = selectedSku?.buyUrl || offer.links.affiliateUrl || offer.links.officialUrl;
  const isAvailableNow = selectedSku ? selectedSku.inStock : offer.inStock || Boolean(offer.hasMarketplaceFallback);

  return (
    <article
      className="a3-card a3-card-interactive"
      id={`offer-${offer.slug}`}
      style={{ padding: 22, display: "flex", flexDirection: "column", gap: 16 }}
    >
      {/* 1. Crisp Header Row */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
          <span
            aria-hidden="true"
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: mono.bg,
              color: mono.color,
              display: "grid",
              placeItems: "center",
              fontSize: 13.5,
              fontWeight: 850,
              letterSpacing: "-0.02em",
              flexShrink: 0,
              boxShadow: "0 4px 12px rgba(15, 23, 42, 0.12)",
            }}
          >
            {mono.label}
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <h3 style={{ margin: 0, fontSize: 20, fontWeight: 850, letterSpacing: "-0.02em" }}>{offer.name}</h3>
              {offer.badge && (
                <span className="a3-pill a3-pill-muted" style={{ padding: "2px 8px", fontSize: 11 }}>
                  {offer.badge}
                </span>
              )}
            </div>
            <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "var(--ink-3)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {offer.tagline}
            </p>
          </div>
        </div>

        <span
          className={`a3-pill ${
            offer.inStock ? "a3-pill-ok" : offer.hasMarketplaceFallback ? "a3-pill-info" : "a3-pill-muted"
          }`}
          style={{ flexShrink: 0, fontSize: 11.5 }}
        >
          <i aria-hidden="true" />
          {offer.inStock ? "现货秒发" : offer.hasMarketplaceFallback ? "商城现货" : "暂缺货"}
        </span>
      </div>

      {/* 2. Dynamic Live Price Stage */}
      {selectedSku && (
        <div
          style={{
            padding: "14px 16px",
            borderRadius: 14,
            background: "var(--bg-subtle)",
            border: "1px solid var(--border)",
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }} className="tabular">
            <strong style={{ fontSize: 28, fontWeight: 850, letterSpacing: "-0.03em", color: "var(--accent)", lineHeight: 1 }}>
              {formatUsd(selectedSku.totalUsd)}
            </strong>
            <span style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-2)" }}>
              / {selectedSku.durationLabel}
            </span>
            {selectedSku.totalCny !== null && (
              <span style={{ fontSize: 12.5, color: "var(--ink-3)", fontWeight: 600 }}>
                ≈ ¥{selectedSku.totalCny}
              </span>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            {selectedSku.months > 1 && (
              <span className="a3-pill a3-pill-ok tabular" style={{ padding: "2px 8px", fontSize: 11.5 }}>
                折合 {formatUsd(selectedSku.monthlyUsd)}/月
              </span>
            )}
            <span className="a3-pill a3-pill-muted" style={{ padding: "2px 8px", fontSize: 11.5 }}>
              {selectedSku.billingLabel}
            </span>
          </div>
        </div>
      )}

      {/* 3. Channel Switch */}
      {hasBothChannels && (
        <div className="a3-chips" role="group" aria-label={`${offer.name} 购买渠道`}>
          <button
            type="button"
            className="a3-chip"
            aria-pressed={channel === "official"}
            onClick={() => handleChannelChange("official")}
            style={{ fontSize: 12, minHeight: 32, padding: "4px 12px" }}
          >
            GamsGo 自营{offer.inStock ? "" : "（暂缺）"}
          </button>
          <button
            type="button"
            className="a3-chip"
            aria-pressed={channel === "marketplace"}
            onClick={() => handleChannelChange("marketplace")}
            style={{ fontSize: 12, minHeight: 32, padding: "4px 12px" }}
          >
            第三方商城（{offer.marketplaceCount || marketSkus.length}+ 现货）
          </button>
        </div>
      )}

      {/* 4. Interactive Duration, Type & Billing Picker */}
      {channel === "official" ? (
        <div style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "grid", gap: 6 }}>
            <small style={{ fontSize: 11.5, fontWeight: 750, color: "var(--ink-3)" }}>选择时长（实时价）</small>
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(3, Math.max(2, durations.length))}, minmax(0, 1fr))`, gap: 8 }}>
              {durations.map(([months, label]) => {
                const isSelected = selectedSku?.months === months;
                const cheapestForMonth = dedupedPool
                  .filter((s) => s.months === months)
                  .sort((a, b) => a.totalUsd - b.totalUsd)[0];
                return (
                  <button
                    key={`${offer.slug}-m-${months}`}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleDurationClick(months)}
                    className="tabular"
                    style={{
                      padding: "9px 10px",
                      borderRadius: 12,
                      border: isSelected ? "1.5px solid var(--accent)" : "1px solid var(--border-strong)",
                      background: isSelected ? "var(--accent-soft)" : "var(--surface)",
                      color: "var(--ink)",
                      cursor: "pointer",
                      display: "grid",
                      gap: 2,
                      textAlign: "left",
                      transition: "border-color 0.15s ease, background 0.15s ease",
                    }}
                  >
                    <strong style={{ fontSize: 13.5, color: isSelected ? "var(--accent)" : "var(--ink)" }}>{label}</strong>
                    {cheapestForMonth && (
                      <small style={{ fontSize: 11.5, color: "var(--ink-2)" }}>
                        {formatUsd(cheapestForMonth.totalUsd)}
                        {cheapestForMonth.months > 1 ? ` · ${formatUsd(cheapestForMonth.monthlyUsd)}/月` : ""}
                      </small>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {variantsForDuration.length > 1 && (
            <div style={{ display: "grid", gap: 5 }}>
              <small style={{ fontSize: 11.5, fontWeight: 750, color: "var(--ink-3)" }}>选择类型</small>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {variantsForDuration.map((variantLabel) => {
                  const active = selectedSku?.variantLabel === variantLabel;
                  const sample = sameDurationSkus.find((s) => s.variantLabel === variantLabel);
                  return (
                    <button
                      key={`${offer.slug}-var-${variantLabel}`}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleVariantClick(variantLabel)}
                      className="a3-chip tabular"
                      style={{ fontSize: 12, minHeight: 32, padding: "4px 12px" }}
                    >
                      {variantLabel}
                      {sample ? ` · ${formatUsd(sample.totalUsd)}` : ""}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {billingsForSelection.length > 1 && (
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
              <small style={{ fontSize: 11.5, fontWeight: 700, color: "var(--ink-3)", marginRight: 2 }}>付费方式：</small>
              {billingsForSelection.map((sku) => {
                const active = selectedSku?.id === sku.id;
                return (
                  <button
                    key={sku.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedSkuId(sku.id)}
                    className="a3-chip tabular"
                    style={{ fontSize: 11.5, minHeight: 28, padding: "2px 10px" }}
                  >
                    {sku.billingLabel} ({formatUsd(sku.totalUsd)})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gap: 6 }}>
          <small style={{ fontSize: 11.5, fontWeight: 750, color: "var(--ink-3)" }}>
            商城热门现货（共 {offer.marketplaceCount || dedupedPool.length} 款，点选直达）
          </small>
          <div style={{ display: "grid", gap: 6 }}>
            {dedupedPool.map((sku) => {
              const active = selectedSku?.id === sku.id;
              return (
                <button
                  key={sku.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedSkuId(sku.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    padding: "9px 12px",
                    borderRadius: 11,
                    border: active ? "1.5px solid var(--accent)" : "1px solid var(--border)",
                    background: active ? "var(--accent-soft)" : "var(--bg-subtle)",
                    color: "var(--ink)",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {sku.variantLabel}
                  </span>
                  <strong className="tabular" style={{ fontSize: 13.5, color: "var(--accent)", flexShrink: 0 }}>
                    {formatUsd(sku.totalUsd)}
                  </strong>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Strictly 2 Short Scannable Checkmark Bullets */}
      <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 5, fontSize: 13, color: "var(--ink-2)", lineHeight: 1.5 }}>
        {offer.highlights.slice(0, 2).map((line) => (
          <li key={line} style={{ display: "flex", alignItems: "flex-start", gap: 7 }}>
            <span aria-hidden="true" style={{ color: "var(--accent)", fontWeight: 800, flexShrink: 0 }}>✓</span>
            <span>{line}</span>
          </li>
        ))}
      </ul>

      {/* 6. Primary Affiliate Purchase CTA */}
      <div style={{ marginTop: "auto", display: "grid", gap: 8, paddingTop: 4 }}>
        <a
          className={`a3-btn ${isAvailableNow ? "a3-btn-primary" : "a3-btn-dark"}`}
          style={{ width: "100%" }}
          href={ctaUrl}
          target="_blank"
          rel="sponsored noopener"
        >
          {isAvailableNow && selectedSku
            ? `前往 GamsGo 付款（${formatUsd(selectedSku.totalUsd)} / ${selectedSku.durationLabel}）↗`
            : "前往 GamsGo 查看实时补货 ↗"}
        </a>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, fontSize: 12, color: "var(--ink-3)" }}>
          <button
            type="button"
            onClick={() => setShowCaution((v) => !v)}
            style={{ border: 0, background: "transparent", padding: 0, cursor: "pointer", fontSize: 12, fontWeight: 650, color: "var(--ink-2)" }}
          >
            {showCaution ? "收起购买注意" : "查看购买注意"}
          </button>
          <a href={offer.links.officialUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--ink-3)" }}>
            产品官网 ↗
          </a>
        </div>

        {showCaution && (
          <p style={{ margin: 0, padding: "9px 11px", borderRadius: 10, background: "var(--amber-soft)", fontSize: 12, lineHeight: 1.55, color: "var(--ink-2)" }}>
            {offer.cautionNote}
          </p>
        )}
      </div>
    </article>
  );
}

export default function GamsGoCatalogClient({
  offers,
  exchangeRates,
}: {
  offers: GamsGoCuratedOffer[];
  exchangeRates: Record<string, number>;
}) {
  const [liveOffers, setLiveOffers] = useState<GamsGoCuratedOffer[]>(offers);
  const [filter, setFilter] = useState<CategoryFilter>("all");
  const [syncStatus, setSyncStatus] = useState<LiveSyncStatus>("idle");
  const [regionLabel, setRegionLabel] = useState<string>("");

  const fetchLiveFromBrowser = useCallback(
    async (signal?: AbortSignal) => {
      setSyncStatus("syncing");
      try {
        const postGamsgo = async (path: string, body: Record<string, unknown>) => {
          const res = await fetch(`https://api.gamsgo2.com${path}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal,
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        };

        const [ipRes, spuRes] = await Promise.all([
          postGamsgo("/api/index/ipInfo", {}).catch(() => null),
          postGamsgo("/api/index/getSpuList", { lang: "zh", show_currency: "USD" }).catch(() => null),
        ]);

        if (signal?.aborted) return;

        const ipData = ipRes?.data;
        if (ipData?.country_name || ipData?.show_currency) {
          setRegionLabel([ipData.country_name, ipData.show_currency].filter(Boolean).join(" · "));
        }

        const spuMap = new Map<number, { lock_status?: number }>();
        for (const item of spuRes?.data?.list || []) {
          spuMap.set(Number(item.id), item);
        }

        const skuTargets = offers.filter((o) => typeof o.typeId === "number");
        const skuResponses = await Promise.allSettled(
          skuTargets.map(async (offer) => {
            const payload = (await postGamsgo("/api/index/getSkuList", {
              type_id: offer.typeId,
              language: "zh",
              show_currency: "USD",
              type: 1,
              source: 1,
            })) as RawGamsgoSkuPayload;
            return { slug: offer.slug, payload };
          }),
        );

        if (signal?.aborted) return;

        const payloadBySlug = new Map<string, RawGamsgoSkuPayload>();
        for (const res of skuResponses) {
          if (res.status === "fulfilled") payloadBySlug.set(res.value.slug, res.value.payload);
        }

        let updatedCount = 0;
        const merged = offers.map((offer) => {
          if (typeof offer.typeId !== "number") return offer;
          const spu = spuMap.get(offer.typeId);
          const liveInStock = spu ? Number(spu.lock_status) === 0 : offer.inStock;
          const payload = payloadBySlug.get(offer.slug);
          const liveOfficialSkus = payload
            ? parseBrowserSkuPayload(offer, payload, liveInStock, exchangeRates)
            : [];

          if (liveOfficialSkus.length === 0) return offer;
          updatedCount += 1;

          const marketSkus = offer.skus.filter((s) => s.channel === "marketplace");
          const nextSkus = [...liveOfficialSkus, ...marketSkus];
          const avail = nextSkus.filter((s) => s.inStock);
          const pool = avail.length > 0 ? avail : nextSkus;
          const minMonthlyUsd = pool.length > 0 ? Math.min(...pool.map((s) => s.monthlyUsd)) : offer.minMonthlyUsd;
          const cnyRate = Number(exchangeRates.CNY);
          const minMonthlyCny = minMonthlyUsd && Number.isFinite(cnyRate) ? Math.round(minMonthlyUsd * cnyRate) : offer.minMonthlyCny;

          return {
            ...offer,
            inStock: liveInStock,
            minMonthlyUsd,
            minMonthlyCny,
            skus: nextSkus,
          };
        });

        if (updatedCount > 0) {
          setLiveOffers(merged);
          setSyncStatus("live");
        } else {
          setSyncStatus("fallback");
        }
      } catch {
        if (!signal?.aborted) setSyncStatus("fallback");
      }
    },
    [offers, exchangeRates],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void fetchLiveFromBrowser(controller.signal);
    }, 80);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [fetchLiveFromBrowser]);

  const inStockCount = liveOffers.filter((o) => o.inStock || o.hasMarketplaceFallback).length;

  const visibleOffers = liveOffers.filter((offer) => {
    if (filter === "all") return true;
    if (filter === "in-stock") return offer.inStock || Boolean(offer.hasMarketplaceFallback);
    return offer.category === filter;
  });

  const tabs: { id: CategoryFilter; label: string }[] = [
    { id: "all", label: `全部 AI 订阅 (${liveOffers.length})` },
    { id: "in-stock", label: `当前有货 (${inStockCount})` },
    { id: "chat", label: "AI 对话" },
    { id: "coding", label: "AI 编程" },
    { id: "search-and-market", label: "AI 搜索" },
  ];

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div className="a3-chips" role="group" aria-label="按类别筛选 AI 订阅">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="a3-chip"
              aria-pressed={filter === tab.id}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span
            className={`a3-pill ${
              syncStatus === "live" ? "a3-pill-ok" : syncStatus === "syncing" ? "a3-pill-info" : "a3-pill-muted"
            }`}
            style={{ fontSize: 11.5 }}
          >
            <i aria-hidden="true" />
            {syncStatus === "live"
              ? `已实时同步官网（${regionLabel || "当前地区"}）`
              : syncStatus === "syncing"
                ? "正在同步你当前地区的实时月数与价格…"
                : "展示定时快照 · 实付以官网为准"}
          </span>
          <button
            type="button"
            className="a3-btn a3-btn-ghost a3-btn-sm"
            style={{ minHeight: 28, padding: "0 10px", fontSize: 11.5 }}
            disabled={syncStatus === "syncing"}
            onClick={() => void fetchLiveFromBrowser()}
          >
            {syncStatus === "syncing" ? "同步中…" : "刷新实时价"}
          </button>
        </div>
      </div>

      {/* Node Region Tip for Viewing ChatGPT & Full Durations */}
      <div
        style={{
          padding: "11px 16px",
          borderRadius: 12,
          background: "var(--sky-soft)",
          border: "1px solid rgba(2, 132, 199, 0.2)",
          fontSize: 13,
          lineHeight: 1.6,
          color: "var(--ink-2)",
        }}
      >
        <strong style={{ color: "var(--ink)" }}>访问节点提示：</strong>
        进 GamsGo 查看或下单 ChatGPT 时，建议把代理切到 <strong>日本</strong> 或 <strong>美国</strong> 节点（香港节点或直连可能看不到 ChatGPT 商品）。
      </div>

      <div className="a3-grid-2">
        {visibleOffers.map((offer) => (
          <ProductCard key={offer.slug} offer={offer} />
        ))}
      </div>
    </div>
  );
}
