"use client";

import { useState } from "react";
import { SyncStatusPill, formatCnTime } from "./AccessBadge";
import type { SyncState } from "../../data/upgrade-contracts";

export interface AaRow {
  rank: number;
  previousRank?: number | null;
  rankDelta?: number | null;
  model: string;
  company: string;
  color?: string;
  contextWindow: string;
  intelligence: number;
  costPerTaskUsd?: number | null;
  priceUsdPerMillion: number | null;
  timePerTaskMinutes?: number | null;
  outputTokensPerSecond: number;
  latencySeconds: number;
  totalResponseSeconds: number;
}

export interface ArenaRow {
  rank: number;
  model: string;
  organization: string;
  score: string;
  delta?: string | null;
  note: string;
}

function getBarColor(row: AaRow) {
  if (row.color && /^#[0-9a-f]{3,8}$/i.test(row.color)) return row.color;
  const c = row.company.toLowerCase();
  if (c.includes("anthropic")) return "#cc785c";
  if (c.includes("openai")) return "#1f242d";
  if (c.includes("google")) return "#2ea043";
  if (c.includes("meta") || c.includes("muse")) return "#0b7ef3";
  if (c.includes("minimax")) return "#e62965";
  if (c.includes("kimi") || c.includes("moonshot")) return "#1d4ed8";
  if (c.includes("alibaba") || c.includes("qwen")) return "#ff6a00";
  if (c.includes("z ai") || c.includes("zhipu")) return "#2563eb";
  if (c.includes("deepseek")) return "#3b82f6";
  if (c.includes("xai") || c.includes("spacex")) return "#7c63d6";
  if (c.includes("amazon")) return "#f59e0b";
  if (c.includes("nvidia")) return "#65a30d";
  return "#059669";
}

function shortenModelName(name: string) {
  return name
    .replace(/,\s*Default Fallback/i, "")
    .replace(/\(with fallback\)/i, "")
    .trim();
}

export function AaLeaderboardChart({
  aaRows,
  aaState,
  aaUpdatedAt,
  aaMethod,
}: {
  aaRows: AaRow[];
  aaState: SyncState;
  aaUpdatedAt: string | null;
  aaMethod: string;
}) {
  const [chartCount, setChartCount] = useState<15 | 30>(30);
  const [selectedModel, setSelectedModel] = useState<string>(aaRows[0]?.model || "");

  const isV5 = aaMethod.includes("5.");
  const chartRows = aaRows.slice(0, chartCount);
  const maxIntelligence = Math.max(...chartRows.map((r) => r.intelligence), 70);
  const activeDetail = aaRows.find((r) => r.model === selectedModel) || aaRows[0] || null;

  if (chartRows.length === 0) return null;

  return (
        <section className="a3-card" style={{ padding: 24, display: "grid", gap: 18 }} aria-label="Artificial Analysis 智力指数实时追踪柱状图">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 14 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span className="a3-pill a3-pill-ok"><i aria-hidden="true" />自动同步重绘 · 非静态截图</span>
                <span className="a3-pill a3-pill-muted">{aaMethod}</span>
                <SyncStatusPill state={aaState} />
              </div>
              <h3 style={{ margin: "10px 0 4px", fontSize: "clamp(20px, 2.3vw, 26px)", fontWeight: 850, letterSpacing: "-0.025em" }}>
                Artificial Analysis 人工智能分析指数总览图
              </h3>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.6 }}>
                每 6 小时自动同步原站公开榜单并用各厂商配色实时重绘，点击或划过任意一根柱子可看该模型的成本、速度、等待时间和上下文窗口。最近同步：{formatCnTime(aaUpdatedAt)}。
              </p>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              <div className="a3-chips" role="group" aria-label="显示模型数量">
                <button
                  type="button"
                  className="a3-chip"
                  aria-pressed={chartCount === 15}
                  onClick={() => setChartCount(15)}
                >
                  前 15 名
                </button>
                <button
                  type="button"
                  className="a3-chip"
                  aria-pressed={chartCount === 30}
                  onClick={() => setChartCount(30)}
                >
                  完整前 {Math.min(30, aaRows.length)} 名
                </button>
              </div>
              <a
                className="a3-btn a3-btn-ghost a3-btn-sm"
                href="https://artificialanalysis.ai/leaderboards/models"
                target="_blank"
                rel="noopener noreferrer"
              >
                去 AA 原站 ↗
              </a>
            </div>
          </div>

          {/* Scrollable Vertical Color Bar Chart (Zero horizontal page overflow on mobile!) */}
          <div
            style={{
              overflowX: "auto",
              WebkitOverflowScrolling: "touch",
              padding: "16px 8px 10px",
              borderRadius: 16,
              background: "var(--bg-subtle)",
              border: "1px solid var(--border)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: chartCount === 30 ? 8 : 12,
                minWidth: chartCount === 30 ? Math.max(820, chartRows.length * 36) : Math.max(560, chartRows.length * 46),
                height: 332,
                padding: "12px 18px 98px 54px",
                position: "relative",
              }}
            >
              {chartRows.map((row) => {
                const heightPct = Math.max(16, Math.round((row.intelligence / maxIntelligence) * 100));
                const barColor = getBarColor(row);
                const isSelected = activeDetail?.model === row.model;
                const shortName = shortenModelName(row.model);
                return (
                  <button
                    key={`vbar-${row.rank}-${row.model}`}
                    type="button"
                    onClick={() => setSelectedModel(row.model)}
                    onMouseEnter={() => setSelectedModel(row.model)}
                    aria-label={`#${row.rank} ${shortName}，${row.company}，智力指数 ${row.intelligence}`}
                    style={{
                      flex: "1 1 0",
                      minWidth: chartCount === 30 ? 28 : 38,
                      height: "100%",
                      padding: 0,
                      border: 0,
                      background: "transparent",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "flex-end",
                      position: "relative",
                    }}
                  >
                    <div
                      className="tabular"
                      style={{
                        width: "100%",
                        height: `${heightPct}%`,
                        borderRadius: "8px 8px 4px 4px",
                        background: barColor,
                        color: "#ffffff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: chartCount === 30 ? 11.5 : 13,
                        fontWeight: 800,
                        boxShadow: isSelected
                          ? "0 0 0 3px var(--surface), 0 0 0 5px var(--accent)"
                          : "0 4px 10px rgba(15, 23, 42, 0.12)",
                        transform: isSelected ? "translateY(-4px)" : "none",
                        transition: "transform 0.16s ease, box-shadow 0.16s ease",
                      }}
                    >
                      {row.intelligence}
                    </div>
                    <span
                      title={`${shortName} (${row.company})`}
                      style={{
                        position: "absolute",
                        top: "calc(100% + 8px)",
                        left: "50%",
                        transform: "translateX(-100%) rotate(-42deg)",
                        transformOrigin: "top right",
                        fontSize: 10.5,
                        fontWeight: isSelected ? 800 : 600,
                        color: isSelected ? "var(--ink)" : "var(--ink-2)",
                        whiteSpace: "nowrap",
                        maxWidth: 96,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        textAlign: "right",
                        pointerEvents: "none",
                      }}
                    >
                      {shortName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Inspector Bar for the hovered/clicked bar */}
          {activeDetail && (
            <div
              style={{
                padding: "14px 18px",
                borderRadius: 14,
                background: "var(--surface)",
                border: "1px solid var(--border-strong)",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "10px 20px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 4,
                    background: getBarColor(activeDetail),
                    flexShrink: 0,
                  }}
                />
                <strong style={{ fontSize: 15.5 }}>
                  #{activeDetail.rank} {shortenModelName(activeDetail.model)}
                </strong>
                <span className="a3-pill a3-pill-muted">{activeDetail.company}</span>
                {typeof activeDetail.rankDelta === "number" && activeDetail.rankDelta > 0 && (
                  <span className="a3-pill a3-pill-ok tabular">↑{activeDetail.rankDelta}</span>
                )}
                {typeof activeDetail.rankDelta === "number" && activeDetail.rankDelta < 0 && (
                  <span className="a3-pill a3-pill-alert tabular">↓{Math.abs(activeDetail.rankDelta)}</span>
                )}
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px", fontSize: 13.5 }} className="tabular">
                <span>
                  <small style={{ color: "var(--ink-3)" }}>智力指数 </small>
                  <strong style={{ color: "var(--accent)" }}>{activeDetail.intelligence}</strong>
                </span>
                <span>
                  <small style={{ color: "var(--ink-3)" }}>{isV5 ? "单任务成本 " : "API 单价 "}</small>
                  <strong>
                    {activeDetail.costPerTaskUsd !== undefined && activeDetail.costPerTaskUsd !== null
                      ? `$${activeDetail.costPerTaskUsd}`
                      : activeDetail.priceUsdPerMillion !== null
                        ? `$${activeDetail.priceUsdPerMillion}/M`
                        : "未公布"}
                  </strong>
                </span>
                <span>
                  <small style={{ color: "var(--ink-3)" }}>{isV5 ? "单任务耗时 " : "吐字速度 "}</small>
                  <strong>
                    {isV5 && activeDetail.timePerTaskMinutes !== undefined && activeDetail.timePerTaskMinutes !== null
                      ? `${activeDetail.timePerTaskMinutes} 分钟`
                      : `${activeDetail.outputTokensPerSecond} tok/s`}
                  </strong>
                </span>
                <span>
                  <small style={{ color: "var(--ink-3)" }}>首字等待 </small>
                  <strong>{activeDetail.latencySeconds}s</strong>
                </span>
                <span>
                  <small style={{ color: "var(--ink-3)" }}>上下文 </small>
                  <strong>{activeDetail.contextWindow}</strong>
                </span>
              </div>
            </div>
          )}

          <small style={{ fontSize: 12, color: "var(--ink-3)" }}>
            手机端可左右滑动上方图表查看全部 30 款模型；分数越高代表在 9 项标准化智力评测中表现越强，不同厂商颜色直接跟随原站配置。
          </small>
        </section>
  );
}

export function DualLeaderboardPanels({
  aaRows,
  aaState,
  aaMethod,
  arenaRows,
  arenaState,
  arenaUpdatedAt,
}: {
  aaRows: AaRow[];
  aaState: SyncState;
  aaMethod: string;
  arenaRows: ArenaRow[];
  arenaState: SyncState;
  arenaUpdatedAt: string | null;
}) {
  const [aaExpanded, setAaExpanded] = useState(false);
  const [arenaExpanded, setArenaExpanded] = useState(false);

  const isV5 = aaMethod.includes("5.");
  const visibleAa = aaExpanded ? aaRows.slice(0, 20) : aaRows.slice(0, 5);
  const visibleArena = arenaExpanded ? arenaRows.slice(0, 20) : arenaRows.slice(0, 5);

  return (
      <div className="a3-dual-boards">
        {/* Left: Artificial Analysis Top 5 / Top 20 */}
        <article className="a3-card" style={{ padding: 24, display: "grid", gap: 16 }} aria-label="Artificial Analysis 榜单明细">
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <div>
              <span className="a3-pill a3-pill-ok">统一考试 · 智力 / 成本 / 耗时</span>
              <h3 style={{ margin: "8px 0 4px", fontSize: 23, fontWeight: 850, letterSpacing: "-0.025em" }}>Artificial Analysis 明细</h3>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.6 }}>
                默认先看前 5 名，点下方按钮随时展开前 20 名对比。
              </p>
            </div>
            <SyncStatusPill state={aaState} />
          </div>

          <div style={{ display: "grid", gap: 8 }}>
            {visibleAa.map((row) => (
              <div className="a3-board-row" key={`${row.rank}-${row.model}`}>
                <span
                  className="a3-rank tabular"
                  style={{
                    background: row.rank <= 3 ? getBarColor(row) : undefined,
                    color: row.rank <= 3 ? "#fff" : undefined,
                    borderColor: row.rank <= 3 ? "transparent" : undefined,
                  }}
                >
                  {row.rank}
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                    <strong style={{ fontSize: 14.5, wordBreak: "break-word" }}>{shortenModelName(row.model)}</strong>
                    <small style={{ fontSize: 12, color: "var(--ink-3)" }}>{row.company}</small>
                    {typeof row.rankDelta === "number" && row.rankDelta > 0 && (
                      <span className="a3-pill a3-pill-ok tabular" style={{ padding: "2px 7px", fontSize: 11 }}>↑{row.rankDelta}</span>
                    )}
                    {typeof row.rankDelta === "number" && row.rankDelta < 0 && (
                      <span className="a3-pill a3-pill-alert tabular" style={{ padding: "2px 7px", fontSize: 11 }}>↓{Math.abs(row.rankDelta)}</span>
                    )}
                    {row.rankDelta === 0 && typeof row.previousRank === "number" && (
                      <span className="a3-pill a3-pill-muted" style={{ padding: "2px 7px", fontSize: 11 }}>持平</span>
                    )}
                    {row.previousRank === null && (
                      <span className="a3-pill a3-pill-indigo" style={{ padding: "2px 7px", fontSize: 11 }}>新上榜</span>
                    )}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "3px 12px", marginTop: 4, fontSize: 12, color: "var(--ink-2)" }} className="tabular">
                    <span>上下文 {row.contextWindow}</span>
                    <span>等待 {row.latencySeconds}s</span>
                    <span>
                      {isV5
                        ? `任务成本 ${row.costPerTaskUsd != null ? `$${row.costPerTaskUsd}` : "未公布"}`
                        : `API ${row.priceUsdPerMillion != null ? `$${row.priceUsdPerMillion}/M` : "未公布"}`}
                    </span>
                  </div>
                </div>
                <div style={{ textAlign: "right" }} className="tabular">
                  <strong style={{ display: "block", fontSize: 20, fontWeight: 850, color: "var(--accent)" }}>{row.intelligence}</strong>
                  <small style={{ fontSize: 11, color: "var(--ink-3)" }}>智力分</small>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, paddingTop: 4 }}>
            {aaRows.length > 5 && (
              <button type="button" className="a3-btn a3-btn-ghost a3-btn-sm" onClick={() => setAaExpanded((v) => !v)}>
                {aaExpanded ? "收起回 Top 5" : `展开前 ${Math.min(20, aaRows.length)} 名`}
              </button>
            )}
            <a
              className="a3-btn a3-btn-dark a3-btn-sm"
              style={{ marginLeft: "auto" }}
              href="https://artificialanalysis.ai/leaderboards/models"
              target="_blank"
              rel="noopener noreferrer"
            >
              原站完整榜 ↗
            </a>
          </div>
        </article>

        {/* Right: Arena */}
        <article className="a3-card" style={{ padding: 24, display: "grid", gap: 16 }} aria-label="Arena 榜单">
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <div>
              <span className="a3-pill a3-pill-info">真人盲测 · 真实聊天体验</span>
              <h3 style={{ margin: "8px 0 4px", fontSize: 23, fontWeight: 850, letterSpacing: "-0.025em" }}>Arena 竞技场</h3>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.6 }}>
                不告诉你模型是谁，让全球真实用户两两盲选更喜欢的回答。
              </p>
            </div>
            <SyncStatusPill state={arenaState} />
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <span className="a3-pill a3-pill-muted">分类：Text / Overall</span>
            <span className="a3-pill a3-pill-muted">核查：{formatCnTime(arenaUpdatedAt)}</span>
          </div>

          {visibleArena.length === 0 ? (
            <div style={{ display: "grid", gap: 12 }}>
              <div className="a3-callout warn">
                <strong>Arena 页面开启了浏览器验证，暂不抓取猜测名次</strong>
                <p>
                  本站绝不手动编造排名。请直接点下方按钮打开 Arena 官方完整排行榜查看实时 Elo 名次，我们保留入口状态定时检查。
                </p>
              </div>
              <div style={{ display: "grid", gap: 10, fontSize: 13.5, color: "var(--ink-2)" }}>
                <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                  <strong style={{ display: "block", color: "var(--ink)", marginBottom: 4 }}>在 Arena 重点看这三栏</strong>
                  先看 <strong>Rank（排名）</strong>，再看分数后面的 <strong>± 误差区间</strong>（如果两个模型区间重叠，说明真人实测几乎打平），最后看有没有标 <strong>Preliminary</strong>（刚发布票数还少）。
                </div>
                <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                  <strong style={{ display: "block", color: "var(--ink)", marginBottom: 4 }}>顺便能按场景切分榜</strong>
                  除了综合 Text 榜，点进去还能切 <strong>Coding（写代码）、Vision（识图）、Hard Prompts（难题）</strong> 等子榜，非常实用。
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {visibleArena.map((row) => (
                <div className="a3-board-row" key={`${row.rank}-${row.model}`}>
                  <span className={`a3-rank tabular ${row.rank <= 3 ? "top" : ""}`}>{row.rank}</span>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: 14.5 }}>{shortenModelName(row.model)}</strong>
                    <small style={{ display: "block", fontSize: 12, color: "var(--ink-3)" }}>{row.organization}</small>
                  </div>
                  <strong className="tabular" style={{ fontSize: 18 }}>{row.score}</strong>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, paddingTop: 4 }}>
            {arenaRows.length > 5 && (
              <button type="button" className="a3-btn a3-btn-ghost a3-btn-sm" onClick={() => setArenaExpanded((v) => !v)}>
                {arenaExpanded ? "收起回 Top 5" : `展开前 ${Math.min(20, arenaRows.length)} 名`}
              </button>
            )}
            <a
              className="a3-btn a3-btn-primary a3-btn-sm"
              style={{ marginLeft: "auto" }}
              href="https://arena.ai/leaderboard"
              target="_blank"
              rel="noopener noreferrer"
            >
              打开 Arena 完整榜单 ↗
            </a>
          </div>
        </article>
      </div>
  );
}

export default function DualLeaderboardView({
  aaRows,
  aaState,
  aaUpdatedAt,
  aaMethod,
  arenaRows,
  arenaState,
  arenaUpdatedAt,
}: {
  aaRows: AaRow[];
  aaState: SyncState;
  aaUpdatedAt: string | null;
  aaMethod: string;
  arenaRows: ArenaRow[];
  arenaState: SyncState;
  arenaUpdatedAt: string | null;
}) {
  return (
    <div style={{ display: "grid", gap: 26 }}>
      <AaLeaderboardChart aaRows={aaRows} aaState={aaState} aaUpdatedAt={aaUpdatedAt} aaMethod={aaMethod} />
      <DualLeaderboardPanels
        aaRows={aaRows}
        aaState={aaState}
        aaMethod={aaMethod}
        arenaRows={arenaRows}
        arenaState={arenaState}
        arenaUpdatedAt={arenaUpdatedAt}
      />
    </div>
  );
}
