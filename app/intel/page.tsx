import intelFeedData from "../../data/intel-feed.json";
import type { IntelFeedDocument } from "../../data/upgrade-contracts";
import { PageShell } from "../components/SiteChrome";
import IntelFeedClient from "../components/IntelFeedClient";
import { formatCnTime } from "../components/AccessBadge";

const feed = intelFeedData as IntelFeedDocument;
const basePath = process.env.GITHUB_PAGES === "true" ? "/digital-tools-guide" : "";

export const metadata = {
  title: "今日情报｜羊毛优惠与 AI 前沿",
  description: "只留羊毛优惠和 AI 前沿，不做杂乱全球新闻；按天倒序整理，支持关键词搜索与羊毛快捷短反馈。",
  alternates: { canonical: `${basePath}/intel/` },
};

export default function IntelPage() {
  const dealCount = feed.items.filter((i) => i.category === "deal").length;
  const frontierCount = feed.items.filter((i) => i.category === "ai-frontier").length;

  return (
    <PageShell>
      <div className="a3-wrap">
        <section className="a3-hero-split">
          <div>
            <span className="a3-kicker">
              <span className="a3-kicker-dot" aria-hidden="true" />
              今日情报 · 羊毛优惠 + AI 前沿
            </span>
            <h1 className="a3-h1">
              省得天天翻群，
              <br />
              <em>只看筛过的重点。</em>
            </h1>
            <p className="a3-lead">
              这里不塞杂乱的全球新闻，只留<strong>羊毛优惠</strong>和<strong>AI 前沿</strong>两类动态。每条都写明来源、核验时间和注意点；羊毛下面可以点“还能用 / 已失效 / 已领到”或补一句实测经验。
            </p>
            <div className="a3-actions">
              <a className="a3-btn a3-btn-primary" href="#intel-stream">开始看今日情报 ↓</a>
            </div>
          </div>

          <aside className="a3-card" style={{ padding: 22, display: "grid", gap: 14 }} aria-label="今日情报收录概览">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <span className="a3-pill a3-pill-ok"><i aria-hidden="true" />定时去重筛查 · 无刷屏跳转</span>
              <span style={{ fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>仅留两类高价值信息</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }} className="tabular">
              <div style={{ padding: "14px 16px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>当前羊毛优惠</small>
                <strong style={{ fontSize: 28, fontWeight: 850, color: "var(--accent)" }}>{dealCount}</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>附带可用状态快捷反馈</small>
              </div>
              <div style={{ padding: "14px 16px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>AI 前沿动态</small>
                <strong style={{ fontSize: 28, fontWeight: 850, color: "var(--sky)" }}>{frontierCount}</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>新模型、降价与功能更新</small>
              </div>
            </div>
            <div style={{ padding: "11px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)", fontSize: 12.5, color: "var(--ink-2)" }}>
              最近同步：<strong>{formatCnTime(feed.lastSyncedAt)}</strong> · 页面后台定时比对公开 <code>feed.json</code>，有新内容只弹温和提示条，不打断阅读。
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
