import intelFeedData from "../../data/intel-feed.json";
import type { IntelFeedDocument } from "../../data/upgrade-contracts";
import { PageShell } from "../components/SiteChrome";
import IntelFeedClient from "../components/IntelFeedClient";
import { formatCnTime } from "../components/AccessBadge";

const feed = intelFeedData as IntelFeedDocument;
const basePath = "";

export const metadata = {
  title: "今日情报｜羊毛优惠与 AI 前沿",
  description: "每 2 小时自动巡检多源官方博客、免费额度更新流与中文社区公开镜像，只留筛过的羊毛优惠和 AI 模型前沿。",
  alternates: { canonical: `${basePath}/intel/` },
};

export default function IntelPage() {
  const activeItems = feed.items.filter((i) => i.status !== "已过期");
  const activeDeals = activeItems.filter((i) => i.category === "deal");
  const activeFrontier = activeItems.filter((i) => i.category === "ai-frontier");
  const noCardDeals = activeDeals.filter((i) => i.dealMeta?.noCardRequired).length;
  const sources = feed.sourceHealth || [];
  const okSources = sources.filter((s) => s.state === "ok").length;

  return (
    <PageShell>
      <div className="a3-wrap">
        <section className="a3-hero-split">
          <div>
            <span className="a3-kicker">
              <span className="a3-kicker-dot" aria-hidden="true" />
              多源每 2 小时自动巡检 · 羊毛优惠 + AI 前沿
            </span>
            <h1 className="a3-h1">
              不用天天翻群找帖，
              <br />
              <em>直接看筛过的干货。</em>
            </h1>
            <p className="a3-lead">
              自动汇总各大 AI 厂商官方博客、Hugging Face、OpenRouter 实时免费池、核验羊毛流与 LINUX DO / NodeSeek 公开镜像，自动过滤二手交易、卖号广告与杂乱社会新闻。每条都写明来源、核验时间、绑卡门槛与风险提醒。
            </p>
            <div className="a3-actions">
              <a className="a3-btn a3-btn-primary" href="#intel-stream">直接看最新情报 ↓</a>
              <a className="a3-btn a3-btn-ghost" href="#source-pipeline">查看接入数据源</a>
            </div>
          </div>

          <aside className="a3-card" style={{ padding: 22, display: "grid", gap: 14 }} aria-label="今日情报自动巡检概览">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <span className="a3-pill a3-pill-ok"><i aria-hidden="true" />定时去重合并 · 阅读不乱跳</span>
              <span style={{ fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>仅留两类高价值信息</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }} className="tabular">
              <div style={{ padding: "14px 16px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>活跃羊毛优惠</small>
                <strong style={{ fontSize: 28, fontWeight: 850, color: "var(--amber)" }}>{activeDeals.length}</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>官方核验 + 社区实测线索</small>
              </div>
              <div style={{ padding: "14px 16px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>AI 前沿动态</small>
                <strong style={{ fontSize: 28, fontWeight: 850, color: "var(--sky)" }}>{activeFrontier.length}</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>新模型、开源与额度变化</small>
              </div>
              <div style={{ padding: "12px 16px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>免绑卡直接领</small>
                <strong style={{ fontSize: 24, fontWeight: 850, color: "var(--emerald)" }}>{noCardDeals}</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>零信用卡门槛免费额度</small>
              </div>
              <div style={{ padding: "12px 16px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>本轮在线渠道</small>
                <strong style={{ fontSize: 24, fontWeight: 850, color: "var(--indigo)" }}>
                  {okSources}/{sources.length || 12}
                </strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>官方 RSS / API / 公开镜像</small>
              </div>
            </div>

            <div style={{ padding: "11px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)", fontSize: 12.5, lineHeight: 1.6, color: "var(--ink-2)" }}>
              最近巡检：<strong>{formatCnTime(feed.lastSyncedAt)}</strong> · 非秒级实时，每 2 小时自动同步一次；遇源站反爬仅读公开源，不绕过验证；匿名公益站与单一社区线索均标明风险。
            </div>
          </aside>
        </section>

        <section className="a3-section" id="intel-stream">
          <IntelFeedClient feed={feed} basePath={basePath} />
        </section>
      </div>
    </PageShell>
  );
}
