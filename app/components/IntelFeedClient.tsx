"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { IntelCategory, IntelFeedDocument, IntelItem } from "../../data/upgrade-contracts";
import { SyncStatusPill, formatCnTime } from "./AccessBadge";
import { CopyCodeButton } from "./CopyCodeButton";

type CategoryFilter = "all" | IntelCategory;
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
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [customDate, setCustomDate] = useState("");
  const [keyword, setKeyword] = useState("");
  const [showExpired, setShowExpired] = useState(false);

  const checkForUpdates = useCallback(async (manual = false) => {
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
  }, [basePath, feed.feedVersion]);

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

  const expiredCount = useMemo(
    () => feed.items.filter((item) => item.status === "已过期").length,
    [feed.items],
  );

  const filteredItems = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const isSearchingOrFilteringDate = Boolean(q || dateFilter !== "all");
    return feed.items
      .filter((item) => {
        if (!showExpired && !isSearchingOrFilteringDate && item.status === "已过期") return false;
        if (category !== "all" && item.category !== category) return false;
        if (dateFilter === "today" && item.publishedDate !== todayStr) return false;
        if (dateFilter === "yesterday" && item.publishedDate !== yesterdayStr) return false;
        if (dateFilter === "7days" && item.publishedDate < sevenDaysAgoStr) return false;
        if (dateFilter === "custom" && customDate && item.publishedDate !== customDate) return false;
        if (q) {
          const hay = `${item.title} ${item.summary} ${item.dealMeta?.productName || ""} ${item.frontierTag || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.publishedDate > a.publishedDate ? 1 : b.publishedDate < a.publishedDate ? -1 : 0));
  }, [feed.items, category, dateFilter, customDate, keyword, showExpired, todayStr, yesterdayStr, sevenDaysAgoStr]);

  const grouped = useMemo(() => {
    const map = new Map<string, IntelItem[]>();
    for (const item of filteredItems) {
      const list = map.get(item.publishedDate) || [];
      list.push(item);
      map.set(item.publishedDate, list);
    }
    return Array.from(map.entries());
  }, [filteredItems]);

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {feed.syncState !== "ok" && (
        <div className="a3-callout warn" role="status">
          <strong>本次同步失败，当前展示为历史快照（最近成功同步：{formatCnTime(feed.lastSyncedAt)}）</strong>
          <p>我们保留了上一次核验通过的内容，不会用旧内容冒充刚刚发生，也不会让页面空白。</p>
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
            <strong>有新内容（版本 {pendingFeed.feedVersion}），不会打断你现在的阅读位置</strong>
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

      <div className="a3-toolbar" aria-label="情报筛选栏">
        <div className="a3-chips" role="group" aria-label="按分类筛选">
          {(
            [
              ["all", "全部"],
              ["deal", "羊毛优惠"],
              ["ai-frontier", "AI 前沿"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="a3-chip"
              aria-pressed={category === id}
              onClick={() => setCategory(id)}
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

        <input
          type="search"
          className="a3-input"
          style={{ flex: "1 1 200px", minWidth: 160 }}
          placeholder="搜索产品名、优惠码或关键词…"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />

        {expiredCount > 0 && (
          <button
            type="button"
            className="a3-chip"
            aria-pressed={showExpired}
            onClick={() => setShowExpired((prev) => !prev)}
          >
            {showExpired ? "隐藏已过期归档" : `显示已过期归档 (${expiredCount})`}
          </button>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto", flexWrap: "wrap" }}>
          <SyncStatusPill state={feed.syncState} />
          <small style={{ fontSize: 12, color: "var(--ink-3)" }}>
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

      {grouped.length === 0 ? (
        <div className="a3-card" style={{ padding: 28, textAlign: "center" }}>
          <strong style={{ display: "block", fontSize: 16, marginBottom: 6 }}>当前条件下还没有记录</strong>
          <p style={{ margin: "0 0 14px", fontSize: 14, color: "var(--ink-2)" }}>
            试试切回“全部日期”或清空关键词；新通过核验的羊毛优惠与 AI 前沿会按天归档到这里。
          </p>
          <button
            type="button"
            className="a3-btn a3-btn-ghost a3-btn-sm"
            onClick={() => {
              setCategory("all");
              setDateFilter("all");
              setCustomDate("");
              setKeyword("");
            }}
          >
            重置筛选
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

              return (
                <article className="a3-card" id={item.id} key={item.id} style={{ padding: 22, display: "grid", gap: 12 }}>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                    <span className={`a3-pill ${item.category === "deal" ? "a3-pill-warn" : "a3-pill-ok"}`}>
                      {item.category === "deal" ? "羊毛优惠" : `AI 前沿${item.frontierTag ? ` · ${item.frontierTag}` : ""}`}
                    </span>
                    <span className={`a3-pill ${item.status === "进行中" ? "a3-pill-ok" : item.status === "已过期" ? "a3-pill-muted" : "a3-pill-info"}`}>
                      {item.status}
                    </span>
                    <span className="a3-pill a3-pill-muted">{item.credibility}</span>
                    <small style={{ marginLeft: "auto", fontSize: 12, color: "var(--ink-3)" }} className="tabular">
                      核验于 {item.lastVerifiedAt}
                    </small>
                  </div>

                  <h3 style={{ margin: 0, fontSize: "clamp(18px, 1.9vw, 22px)", fontWeight: 800, lineHeight: 1.35 }}>
                    {item.title}
                  </h3>

                  <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.72, color: "var(--ink-2)" }}>{item.summary}</p>

                  {item.dealMeta && (
                    <div style={{ padding: "14px 16px", borderRadius: 14, background: "var(--bg-subtle)", border: "1px solid var(--border)", display: "grid", gap: 8, fontSize: 13.5 }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px" }}>
                        <span><strong>适用产品：</strong>{item.dealMeta.productName}</span>
                        <span><strong>优惠/额度：</strong>{item.dealMeta.priceOrQuota}</span>
                        <span><strong>时间窗口：</strong>{item.dealMeta.windowText}</span>
                      </div>
                      <div style={{ color: "var(--ink-2)" }}>
                        <strong>使用条件：</strong>{item.dealMeta.requirements} · {item.dealMeta.needsInviteOrNewAccount}
                      </div>
                      {item.dealMeta.couponCode && (
                        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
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

                  {item.riskNote && (
                    <div className="a3-callout warn">
                      <p>提醒：{item.riskNote}</p>
                    </div>
                  )}

                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, fontSize: 12.5, color: "var(--ink-3)" }}>
                    <span>原站时间：{item.upstreamPublishedAt}</span>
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

                  {/* Deal short feedback ONLY on deal cards (no comments on AI Frontier) */}
                  {item.category === "deal" && (
                    <div style={{ marginTop: 4, paddingTop: 14, borderTop: "1px dashed var(--border-strong)", display: "grid", gap: 12 }}>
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
