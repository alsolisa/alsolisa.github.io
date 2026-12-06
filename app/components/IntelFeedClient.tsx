"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { IntelCategory, IntelFeedDocument, IntelItem } from "../../data/upgrade-contracts";
import { SyncStatusPill, formatCnTime } from "./AccessBadge";
import { CopyCodeButton } from "./CopyCodeButton";

type CategoryFilter = "all" | IntelCategory;
type DealSubFilter = "all" | "verified" | "no-card" | "community";
type FrontierSubFilter = "all" | "model-open" | "pricing-quota" | "feature-update";
type DateFilter = "all" | "today" | "yesterday" | "7days" | "custom";
type QuickTag = "还能用" | "已失效" | "已领到";

interface LocalFeedbackStore {
  votes: Record<string, { stillWorks: number; expired: number; claimed: number; myVote?: QuickTag }>;
  notes: Record<string, { id: string; tag: QuickTag; text: string; createdAt: string }[]>;
}

const FEEDBACK_KEY = "dtg_deal_short_feedback_v2";
const FEEDBACK_EVENT = "dtg-feedback-storage";
const EMPTY_STORE_JSON = '{"votes":{},"notes":{}}';
const MAX_NOTE_LEN = 140;

function subscribeFeedback(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(FEEDBACK_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(FEEDBACK_EVENT, callback);
  };
}

function getFeedbackSnapshot() {
  try {
    return window.localStorage.getItem(FEEDBACK_KEY) || EMPTY_STORE_JSON;
  } catch {
    return EMPTY_STORE_JSON;
  }
}

function getServerFeedbackSnapshot() {
  return EMPTY_STORE_JSON;
}

function hasForbiddenMarkupOrLink(input: string) {
  return /(https?:\/\/|www\.|<[^>]+>|!\[[^\]]*\]|\[[^\]]+\]\([^)]+\))/i.test(input);
}

function getDateStrOffset(daysAgo: number) {
  const now = new Date();
  now.setDate(now.getDate() - daysAgo);
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" }).format(now);
}

export default function IntelFeedClient({ feed: initialFeed, basePath = "" }: { feed: IntelFeedDocument; basePath?: string }) {
  const [feed, setFeed] = useState<IntelFeedDocument>(initialFeed);
  const [pendingFeed, setPendingFeed] = useState<IntelFeedDocument | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkHint, setCheckHint] = useState<string | null>(null);
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [dealSub, setDealSub] = useState<DealSubFilter>("all");
  const [frontierSub, setFrontierSub] = useState<FrontierSubFilter>("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [customDate, setCustomDate] = useState("");
  const [keyword, setKeyword] = useState("");
  const [showExpired, setShowExpired] = useState(false);
  const [showPipelineDetails, setShowPipelineDetails] = useState(false);

  const checkForUpdates = useCallback(
    async (manual = false) => {
      if (manual) {
        setChecking(true);
        setCheckHint(null);
      }
      try {
        const res = await fetch(`${basePath}/feed.json`, { cache: "no-store" });
        if (!res.ok) return;
        const latest = (await res.json()) as IntelFeedDocument;
        if (latest?.feedVersion && latest.feedVersion !== feed.feedVersion) {
          setPendingFeed(latest);
          if (manual) setCheckHint("发现新内容，点下方提示即可切换。");
        } else if (manual) {
          setCheckHint("当前已经是最新版本。");
        }
      } catch {
        if (manual) setCheckHint("暂时检查失败，请稍后再试。");
      } finally {
        if (manual) setChecking(false);
      }
    },
    [basePath, feed.feedVersion],
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      void checkForUpdates(false);
    }, 5 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [checkForUpdates]);

  const storeJson = useSyncExternalStore(subscribeFeedback, getFeedbackSnapshot, getServerFeedbackSnapshot);
  const store: LocalFeedbackStore = useMemo(() => {
    try {
      const parsed = JSON.parse(storeJson);
      if (parsed && typeof parsed === "object") {
        return { votes: parsed.votes || {}, notes: parsed.notes || {} };
      }
    } catch {
      // Ignore parse errors
    }
    return { votes: {}, notes: {} };
  }, [storeJson]);

  const [openComposerId, setOpenComposerId] = useState<string | null>(null);
  const [draftTag, setDraftTag] = useState<QuickTag>("还能用");
  const [draftText, setDraftText] = useState("");
  const [draftError, setDraftError] = useState<string | null>(null);
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});

  const persistStore = useCallback((next: LocalFeedbackStore) => {
    try {
      window.localStorage.setItem(FEEDBACK_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(FEEDBACK_EVENT));
    } catch {
      // Ignore quota error
    }
  }, []);

  function handleQuickVote(item: IntelItem, tag: QuickTag) {
    const existing = store.votes[item.id] || {
      stillWorks: item.initialQuickCounts?.stillWorks || 0,
      expired: item.initialQuickCounts?.expired || 0,
      claimed: item.initialQuickCounts?.claimed || 0,
    };
    if (existing.myVote === tag) return;

    const updated = { ...existing };
    if (existing.myVote === "还能用") updated.stillWorks = Math.max(0, updated.stillWorks - 1);
    if (existing.myVote === "已失效") updated.expired = Math.max(0, updated.expired - 1);
    if (existing.myVote === "已领到") updated.claimed = Math.max(0, updated.claimed - 1);

    if (tag === "还能用") updated.stillWorks += 1;
    if (tag === "已失效") updated.expired += 1;
    if (tag === "已领到") updated.claimed += 1;
    updated.myVote = tag;

    persistStore({
      ...store,
      votes: { ...store.votes, [item.id]: updated },
    });
  }

  function submitShortNote(itemId: string) {
    const trimmed = draftText.trim().replace(/\s+/g, " ");
    if (trimmed.length < 4) {
      setDraftError("至少写 4 个字，方便后来的人看懂情况。");
      return;
    }
    if (trimmed.length > MAX_NOTE_LEN) {
      setDraftError(`最多 ${MAX_NOTE_LEN} 字，精简一下再发吧。`);
      return;
    }
    if (hasForbiddenMarkupOrLink(trimmed)) {
      setDraftError("短反馈只允许纯文字，不能放网址、图片、HTML 或 Markdown。");
      return;
    }

    const createdAt = new Intl.DateTimeFormat("zh-CN", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date());

    const prev = store.notes[itemId] || [];
    const nextNotes = [
      { id: `${itemId}-note-${prev.length + 1}-${trimmed.slice(0, 6)}`, tag: draftTag, text: trimmed, createdAt },
      ...prev,
    ].slice(0, 20);

    persistStore({
      ...store,
      notes: { ...store.notes, [itemId]: nextNotes },
    });
    setDraftText("");
    setDraftError(null);
    setOpenComposerId(null);
  }

  const todayStr = getDateStrOffset(0);
  const yesterdayStr = getDateStrOffset(1);
  const sevenDaysAgoStr = getDateStrOffset(7);

  const counts = useMemo(() => {
    const active = feed.items.filter((i) => i.status !== "已过期");
    return {
      all: active.length,
      deal: active.filter((i) => i.category === "deal").length,
      frontier: active.filter((i) => i.category === "ai-frontier").length,
      expired: feed.items.filter((i) => i.status === "已过期").length,
    };
  }, [feed.items]);

  const filteredItems = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const isSearchingOrFilteringDate = Boolean(q || dateFilter !== "all");
    return feed.items
      .filter((item) => {
        if (!showExpired && !isSearchingOrFilteringDate && item.status === "已过期") return false;
        if (category !== "all" && item.category !== category) return false;

        if (category === "deal" || (category === "all" && dealSub !== "all")) {
          if (dealSub !== "all" && item.category !== "deal") return false;
          if (dealSub === "verified" && item.credibility !== "官方确认" && item.credibility !== "多来源印证") return false;
          if (dealSub === "no-card" && !item.dealMeta?.noCardRequired) return false;
          if (dealSub === "community" && item.originType !== "社区线索") return false;
        }

        if (category === "ai-frontier" && frontierSub !== "all") {
          if (frontierSub === "model-open" && item.frontierTag !== "新模型" && item.frontierTag !== "官方研究与开源") return false;
          if (frontierSub === "pricing-quota" && item.frontierTag !== "价格变化" && item.frontierTag !== "额度调整") return false;
          if (frontierSub === "feature-update" && item.frontierTag !== "能力上线" && item.frontierTag !== "版本更新") return false;
        }

        if (dateFilter === "today" && item.publishedDate !== todayStr) return false;
        if (dateFilter === "yesterday" && item.publishedDate !== yesterdayStr) return false;
        if (dateFilter === "7days" && item.publishedDate < sevenDaysAgoStr) return false;
        if (dateFilter === "custom" && customDate && item.publishedDate !== customDate) return false;

        if (q) {
          const hay = `${item.title} ${item.summary} ${item.vendor || ""} ${item.dealMeta?.productName || ""} ${item.dealMeta?.priceOrQuota || ""} ${item.frontierTag || ""} ${item.sources.map((s) => s.name).join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (b.publishedDate !== a.publishedDate) return b.publishedDate.localeCompare(a.publishedDate);
        return (b.upstreamPublishedAt || "").localeCompare(a.upstreamPublishedAt || "");
      });
  }, [feed.items, category, dealSub, frontierSub, dateFilter, customDate, keyword, showExpired, todayStr, yesterdayStr, sevenDaysAgoStr]);

  const grouped = useMemo(() => {
    const map = new Map<string, IntelItem[]>();
    for (const item of filteredItems) {
      const list = map.get(item.publishedDate) || [];
      list.push(item);
      map.set(item.publishedDate, list);
    }
    return Array.from(map.entries());
  }, [filteredItems]);

  const sourceHealth = feed.sourceHealth || [];
  const okSourceCount = sourceHealth.filter((s) => s.state === "ok").length;

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {feed.syncState !== "ok" && (
        <div className="a3-callout warn" role="status">
          <strong>本次同步未全部成功，当前展示历史核验快照（最近成功同步：{formatCnTime(feed.lastSyncedAt)}）</strong>
          <p>{feed.syncNote || "我们保留了上一次核验通过的内容，不会用旧内容冒充刚刚发生，也不会让页面空白。"}</p>
        </div>
      )}

      {pendingFeed && (
        <div
          className="a3-callout safe"
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}
          role="status"
          aria-live="polite"
        >
          <div>
            <strong>有新内容（共 {pendingFeed.items.length} 条），不会打断你现在的阅读位置</strong>
            <p>点右侧按钮即可把最新情报切到顶部查看。</p>
          </div>
          <button
            type="button"
            className="a3-btn a3-btn-primary a3-btn-sm"
            onClick={() => {
              setFeed(pendingFeed);
              setPendingFeed(null);
              setCheckHint(null);
            }}
          >
            点击查看新内容 ↑
          </button>
        </div>
      )}

      {/* Multi-Source Pipeline Transparency Bar */}
      {sourceHealth.length > 0 && (
        <div
          id="source-pipeline"
          className="a3-card"
          style={{ padding: "14px 18px", display: "grid", gap: 12, background: "var(--surface)" }}
          aria-label="多源自动巡检状态"
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span className="a3-pill a3-pill-ok" style={{ fontSize: 12 }}>
                <i aria-hidden="true" />
                {okSourceCount}/{sourceHealth.length} 公开数据源在线
              </span>
              <span style={{ fontSize: 13, color: "var(--ink-2)" }}>
                覆盖官方博客、Hugging Face、OpenRouter 免费 API、TokenMost / FreeLLMAPI 与 LINUX DO / NodeSeek 公开镜像
              </span>
            </div>
            <button
              type="button"
              className="a3-btn a3-btn-ghost a3-btn-sm"
              onClick={() => setShowPipelineDetails((v) => !v)}
            >
              {showPipelineDetails ? "收起源明细 ▲" : "展开 12 路源状态 ▼"}
            </button>
          </div>

          {showPipelineDetails && (
            <div style={{ display: "grid", gap: 10, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                  gap: 8,
                }}
              >
                {sourceHealth.map((src) => (
                  <div
                    key={src.id}
                    style={{
                      padding: "9px 12px",
                      borderRadius: 10,
                      background: "var(--bg-subtle)",
                      border: "1px solid var(--border)",
                      display: "grid",
                      gap: 3,
                      fontSize: 12,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                      <strong style={{ color: "var(--ink)", fontSize: 12.5 }}>{src.name}</strong>
                      <span
                        className={`a3-pill ${src.state === "ok" ? "a3-pill-ok" : src.state === "partial" ? "a3-pill-warn" : "a3-pill-muted"}`}
                        style={{ padding: "1px 7px", fontSize: 11 }}
                      >
                        {src.state === "ok" ? "正常" : src.state === "partial" ? "部分" : src.state === "blocked" ? "受限" : "跳过"}
                      </span>
                    </div>
                    <span style={{ color: "var(--ink-3)" }} className="tabular">
                      扫描 {src.fetchedCount} 条 → 筛出 {src.keptCount} 条
                    </span>
                    {src.note && <span style={{ color: "var(--ink-2)", fontSize: 11.5 }}>{src.note}</span>}
                  </div>
                ))}
              </div>
              <p style={{ margin: 0, fontSize: 12, color: "var(--ink-3)", lineHeight: 1.55 }}>
                边界说明：本页每 2 小时定时巡检一次（非秒级实时），仅读取官方公开 RSS/API 与公开频道预览，不绕过反爬/验证码，也不接入私人邮箱或未审核私密群。
              </p>
            </div>
          )}
        </div>
      )}

      {/* Primary Filter & Search Toolbar */}
      <div className="a3-toolbar" style={{ flexDirection: "column", alignItems: "stretch", gap: 12 }} aria-label="情报筛选栏">
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          <div className="a3-chips" role="group" aria-label="按分类筛选">
            {(
              [
                ["all", `全部 (${counts.all})`],
                ["deal", `羊毛优惠 (${counts.deal})`],
                ["ai-frontier", `AI 前沿 (${counts.frontier})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="a3-chip"
                aria-pressed={category === id}
                onClick={() => {
                  setCategory(id);
                  if (id === "ai-frontier") setDealSub("all");
                  if (id === "deal") setFrontierSub("all");
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="a3-chips" role="group" aria-label="按时间筛选">
            {(
              [
                ["all", "全部日期"],
                ["today", "今天"],
                ["yesterday", "昨天"],
                ["7days", "近 7 天"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="a3-chip"
                aria-pressed={dateFilter === id}
                onClick={() => {
                  setDateFilter(id);
                  setCustomDate("");
                }}
              >
                {label}
              </button>
            ))}
            <input
              type="date"
              aria-label="选择指定日期"
              className="a3-input"
              style={{ minHeight: 36, fontSize: 13 }}
              value={customDate}
              onChange={(e) => {
                setCustomDate(e.target.value);
                setDateFilter(e.target.value ? "custom" : "all");
              }}
            />
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          {/* Contextual Quick Sub-Filters */}
          {category !== "ai-frontier" && (
            <div className="a3-chips" role="group" aria-label="羊毛精细筛选">
              {(
                [
                  ["all", "不限门槛"],
                  ["no-card", "免绑卡优先"],
                  ["verified", "官方确认 / 多源"],
                  ["community", "社区实测线索"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className="a3-chip"
                  style={{ minHeight: 32, fontSize: 12.5 }}
                  aria-pressed={dealSub === id}
                  onClick={() => setDealSub(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {category === "ai-frontier" && (
            <div className="a3-chips" role="group" aria-label="AI 前沿精细筛选">
              {(
                [
                  ["all", "全部前沿"],
                  ["model-open", "新模型与开源"],
                  ["pricing-quota", "价格与额度调整"],
                  ["feature-update", "能力与榜单动态"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className="a3-chip"
                  style={{ minHeight: 32, fontSize: 12.5 }}
                  aria-pressed={frontierSub === id}
                  onClick={() => setFrontierSub(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <input
            type="search"
            className="a3-input"
            style={{ flex: "1 1 240px", minWidth: 210 }}
            placeholder="搜模型、平台或关键词（如 Qwen / 讯飞）"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />

          {counts.expired > 0 && (
            <button
              type="button"
              className="a3-chip"
              aria-pressed={showExpired}
              onClick={() => setShowExpired((prev) => !prev)}
            >
              {showExpired ? "隐藏已过期归档" : `显示已过期归档 (${counts.expired})`}
            </button>
          )}

          <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto", flexWrap: "wrap" }}>
            <SyncStatusPill state={feed.syncState} />
            <small style={{ fontSize: 12, color: "var(--ink-3)" }} className="tabular">
              同步：{formatCnTime(feed.lastSyncedAt)}
            </small>
            <button
              type="button"
              className="a3-btn a3-btn-ghost a3-btn-sm"
              disabled={checking}
              onClick={() => void checkForUpdates(true)}
            >
              {checking ? "检查中…" : "检查更新"}
            </button>
            {checkHint && <small style={{ fontSize: 12, color: "var(--accent)", fontWeight: 600 }}>{checkHint}</small>}
          </div>
        </div>
      </div>

      {/* Results Stream */}
      {grouped.length === 0 ? (
        <div className="a3-card" style={{ padding: 28, textAlign: "center" }}>
          <strong style={{ display: "block", fontSize: 16, marginBottom: 6 }}>当前条件下还没有记录</strong>
          <p style={{ margin: "0 0 14px", fontSize: 14, color: "var(--ink-2)" }}>
            试试切回“全部日期”或清空子筛选与关键词；新通过核验的羊毛优惠与 AI 前沿会按天自动归档到这里。
          </p>
          <button
            type="button"
            className="a3-btn a3-btn-ghost a3-btn-sm"
            onClick={() => {
              setCategory("all");
              setDealSub("all");
              setFrontierSub("all");
              setDateFilter("all");
              setCustomDate("");
              setKeyword("");
            }}
          >
            重置全部筛选
          </button>
        </div>
      ) : (
        grouped.map(([date, items]) => (
          <section key={date} style={{ display: "grid", gap: 14 }} aria-label={`${date} 情报`}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span className="a3-pill a3-pill-muted tabular" style={{ fontSize: 13 }}>
                {date === todayStr ? `今天 · ${date}` : date === yesterdayStr ? `昨天 · ${date}` : date}
              </span>
              <span style={{ flex: 1, height: 1, background: "var(--border)" }} />
              <small style={{ fontSize: 12, color: "var(--ink-3)" }}>{items.length} 条</small>
            </div>

            {items.map((item) => {
              const voteData = store.votes[item.id] || {
                stillWorks: item.initialQuickCounts?.stillWorks || 0,
                expired: item.initialQuickCounts?.expired || 0,
                claimed: item.initialQuickCounts?.claimed || 0,
              };
              const allNotes = [...(store.notes[item.id] || []), ...(item.initialShortNotes || [])];
              const isExpanded = Boolean(expandedNotes[item.id]);
              const visibleNotes = isExpanded ? allNotes : allNotes.slice(0, 3);
              const isExpired = item.status === "已过期";
              const isCommunityLead = item.originType === "社区线索";
              const accentBorder =
                item.category === "deal"
                  ? isCommunityLead
                    ? "4px solid var(--amber)"
                    : "4px solid var(--emerald)"
                  : "4px solid var(--sky)";
              const actionUrl = item.primaryActionUrl || item.sources[0]?.url;
              const isInternalAction = Boolean(actionUrl && actionUrl.startsWith("https://alsolisa.github.io/"));
              const internalHref = isInternalAction && actionUrl ? new URL(actionUrl).pathname : null;

              return (
                <article
                  className="a3-card"
                  id={item.id}
                  key={item.id}
                  style={{
                    padding: 22,
                    display: "grid",
                    gap: 12,
                    borderLeft: accentBorder,
                    opacity: isExpired ? 0.78 : 1,
                  }}
                >
                  {/* Top Metadata Row */}
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 7 }}>
                    <span className={`a3-pill ${item.category === "deal" ? "a3-pill-warn" : "a3-pill-info"}`}>
                      {item.category === "deal" ? "羊毛优惠" : `AI 前沿${item.frontierTag ? ` · ${item.frontierTag}` : ""}`}
                    </span>
                    {item.vendor && (
                      <span className="a3-pill a3-pill-muted" style={{ fontWeight: 750 }}>
                        {item.vendor}
                      </span>
                    )}
                    <span className={`a3-pill ${item.credibility === "官方确认" || item.credibility === "多来源印证" ? "a3-pill-ok" : "a3-pill-warn"}`}>
                      {item.credibility}
                    </span>
                    {item.dealMeta?.noCardRequired && (
                      <span className="a3-pill a3-pill-ok">免绑卡</span>
                    )}
                    <span className={`a3-pill ${item.status === "进行中" ? "a3-pill-muted" : item.status === "已过期" ? "a3-pill-muted" : "a3-pill-warn"}`}>
                      {item.status}
                    </span>
                    <small style={{ marginLeft: "auto", fontSize: 12, color: "var(--ink-3)" }} className="tabular">
                      核验于 {item.lastVerifiedAt}
                    </small>
                  </div>

                  {/* Title & Concise 2-Line Summary */}
                  <h3 style={{ margin: 0, fontSize: "clamp(17.5px, 1.85vw, 21px)", fontWeight: 820, lineHeight: 1.38 }}>
                    {item.title}
                  </h3>

                  <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.72, color: "var(--ink-2)" }}>{item.summary}</p>

                  {/* Structured 3-Cell Highlight Box for Deals */}
                  {item.dealMeta && (
                    <div
                      style={{
                        padding: "13px 15px",
                        borderRadius: 14,
                        background: "var(--bg-subtle)",
                        border: "1px solid var(--border)",
                        display: "grid",
                        gap: 10,
                        fontSize: 13.5,
                      }}
                    >
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10 }}>
                        <div>
                          <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)", fontWeight: 700 }}>核心额度 / 优惠</small>
                          <strong style={{ color: "var(--ink)", fontSize: 14 }}>{item.dealMeta.priceOrQuota}</strong>
                        </div>
                        <div>
                          <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)", fontWeight: 700 }}>门槛与账号要求</small>
                          <span style={{ color: "var(--ink-2)" }}>{item.dealMeta.requirements}</span>
                        </div>
                        <div>
                          <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)", fontWeight: 700 }}>时间窗口 / 限制</small>
                          <span style={{ color: "var(--ink-2)" }}>{item.dealMeta.windowText}</span>
                        </div>
                      </div>
                      {item.dealMeta.couponCode && (
                        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", paddingTop: 6, borderTop: "1px dashed var(--border)" }}>
                          <span>
                            <strong>参考优惠码：</strong>
                            <code style={{ fontWeight: 800, padding: "2px 8px", background: "var(--surface)", borderRadius: 6, border: "1px solid var(--border)" }}>
                              {item.dealMeta.couponCode}
                            </code>
                          </span>
                          <CopyCodeButton code={item.dealMeta.couponCode} />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Risk Warning Callout */}
                  {item.riskNote && (
                    <div className="a3-callout warn">
                      <p>提醒：{item.riskNote}</p>
                    </div>
                  )}

                  {/* Primary Action CTA + Attribution Sources */}
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, paddingTop: 2 }}>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                      {actionUrl &&
                        (internalHref ? (
                          <Link href={internalHref} prefetch={false} className="a3-btn a3-btn-primary a3-btn-sm">
                            {item.primaryActionLabel || "查看站内实测指南 →"}
                          </Link>
                        ) : (
                          <a
                            href={actionUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`a3-btn ${item.category === "deal" && !isCommunityLead ? "a3-btn-primary" : "a3-btn-ghost"} a3-btn-sm`}
                          >
                            {item.primaryActionLabel || (item.category === "deal" ? "直达领取入口 ↗" : "阅读官方原文 ↗")}
                          </a>
                        ))}

                      {item.benchmarkHref && (
                        <Link href={item.benchmarkHref} prefetch={false} className="a3-btn a3-btn-ghost a3-btn-sm">
                          去 AI 双榜对比排名 →
                        </Link>
                      )}
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, fontSize: 12.5, color: "var(--ink-3)" }}>
                      <span className="tabular">原站：{item.upstreamPublishedAt}</span>
                      <span>·</span>
                      <span>来源：</span>
                      {item.sources.map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "var(--accent)", fontWeight: 700, textDecoration: "underline" }}
                        >
                          {src.name} ↗
                        </a>
                      ))}
                    </div>
                  </div>

                  {/* Deal short feedback ONLY on deal cards (strictly no comments on AI Frontier) */}
                  {item.category === "deal" && (
                    <div style={{ marginTop: 2, paddingTop: 12, borderTop: "1px dashed var(--border-strong)", display: "grid", gap: 10 }}>
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--ink-3)" }}>实测反馈：</span>
                        {(
                          [
                            ["还能用", voteData.stillWorks],
                            ["已失效", voteData.expired],
                            ["已领到", voteData.claimed],
                          ] as const
                        ).map(([tag, count]) => (
                          <button
                            key={tag}
                            type="button"
                            className="a3-chip"
                            style={{ minHeight: 32, fontSize: 12.5 }}
                            aria-pressed={voteData.myVote === tag}
                            disabled={isExpired}
                            onClick={() => handleQuickVote(item, tag)}
                          >
                            {tag} {count > 0 ? `(${count})` : ""}
                          </button>
                        ))}
                        {!isExpired && (
                          <button
                            type="button"
                            className="a3-btn a3-btn-ghost a3-btn-sm"
                            style={{ minHeight: 32, marginLeft: "auto" }}
                            onClick={() => {
                              setOpenComposerId(openComposerId === item.id ? null : item.id);
                              setDraftError(null);
                            }}
                          >
                            {openComposerId === item.id ? "收起输入" : "补充一句"}
                          </button>
                        )}
                      </div>

                      {openComposerId === item.id && !isExpired && (
                        <div style={{ padding: 14, borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)", display: "grid", gap: 10 }}>
                          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                            <span style={{ fontSize: 12.5, fontWeight: 700 }}>状态：</span>
                            {(["还能用", "已领到", "已失效"] as const).map((t) => (
                              <button
                                key={t}
                                type="button"
                                className="a3-chip"
                                style={{ minHeight: 30, fontSize: 12 }}
                                aria-pressed={draftTag === t}
                                onClick={() => setDraftTag(t)}
                              >
                                {t}
                              </button>
                            ))}
                          </div>
                          <textarea
                            rows={2}
                            maxLength={MAX_NOTE_LEN}
                            className="a3-input"
                            style={{ padding: "10px 12px", resize: "vertical", minHeight: 68 }}
                            placeholder="领到了吗？有什么使用条件？简单说一句，帮后来的人少走弯路。"
                            value={draftText}
                            onChange={(e) => {
                              setDraftText(e.target.value);
                              setDraftError(null);
                            }}
                          />
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                            <small style={{ fontSize: 12, color: draftError ? "var(--rose)" : "var(--ink-3)" }}>
                              {draftError || `纯文字限 ${MAX_NOTE_LEN} 字（不发链接/图片/多级回复），当前 ${draftText.length}/${MAX_NOTE_LEN}`}
                            </small>
                            <button
                              type="button"
                              className="a3-btn a3-btn-primary a3-btn-sm"
                              onClick={() => submitShortNote(item.id)}
                            >
                              发布短反馈
                            </button>
                          </div>
                        </div>
                      )}

                      {visibleNotes.length > 0 && (
                        <div style={{ display: "grid", gap: 8 }}>
                          {visibleNotes.map((note) => (
                            <div
                              key={note.id}
                              style={{
                                display: "flex",
                                alignItems: "baseline",
                                gap: 8,
                                flexWrap: "wrap",
                                padding: "8px 12px",
                                borderRadius: 10,
                                background: "var(--bg-subtle)",
                                fontSize: 13,
                              }}
                            >
                              <span className="a3-pill a3-pill-muted" style={{ padding: "2px 8px", fontSize: 11.5 }}>{note.tag}</span>
                              <span style={{ flex: "1 1 200px" }}>{note.text}</span>
                              <small style={{ fontSize: 11.5, color: "var(--ink-3)" }}>{note.createdAt}</small>
                            </div>
                          ))}
                          {allNotes.length > 3 && (
                            <button
                              type="button"
                              className="a3-btn a3-btn-ghost a3-btn-sm"
                              style={{ width: "fit-content" }}
                              onClick={() => setExpandedNotes((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                            >
                              {isExpanded ? "收起更多" : `展开其余 ${allNotes.length - 3} 条`}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        ))
      )}
    </div>
  );
}
