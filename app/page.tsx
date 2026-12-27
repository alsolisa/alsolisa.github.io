import Link from "next/link";
import syncStatus from "../data/sync-status.json";
import autoSync from "../data/auto-sync.json";
import { PageShell } from "./components/SiteChrome";
import StructuredData from "./components/StructuredData";
import { formatCnTime } from "./components/AccessBadge";

const basePath = "";
const publicSiteUrl = process.env.GITHUB_PAGES === "true" ? "https://alsolisa.github.io" : "http://localhost:3000";

export const metadata = { alternates: { canonical: `${basePath}/` } };

function cleanModelName(name: string) {
  return name.replace(/,\s*Default Fallback/i, "").trim();
}

type DirectoryItem = {
  href: string;
  badge: string;
  title: string;
  whatItIs: string;
  whatYouGet: string;
  accentBg: string;
  accentFg: string;
  icon: React.ReactNode;
};

const coreDirectory: DirectoryItem[] = [
  {
    href: "/benchmarks",
    badge: "自动追踪",
    title: "AI 模型排行榜",
    whatItIs: "看全球主流大模型客观跑分与真人盲测排名，不盲目跟风。",
    whatYouGet: "Artificial Analysis 30 模型柱状图 + Arena 盲测榜 + 选型解读",
    accentBg: "var(--sky-soft)",
    accentFg: "var(--sky)",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 20V10M12 20V4M6 20v-6" />
      </svg>
    ),
  },
  {
    href: "/subscriptions",
    badge: "实时低价",
    title: "AI 共享订阅",
    whatItIs: "对比 GamsGo 精选 AI 订阅方案，看清周期、交付方式与售后边界。",
    whatYouGet: "10 款主力 AI 实时价格与库存 + 优惠码 RWSY8 + 付款避坑说明",
    accentBg: "var(--accent-soft)",
    accentFg: "var(--accent)",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
  },
  {
    href: "/ai",
    badge: "新手教程",
    title: "AI 入门与对比",
    whatItIs: "用一件真实任务比较 5 款主流 AI，少走花冤枉钱的弯路。",
    whatYouGet: "ChatGPT / Claude / Gemini / Grok / Perplexity 优缺点与边界",
    accentBg: "var(--indigo-soft)",
    accentFg: "var(--indigo)",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3 2 9l10 6 10-6-10-6Z" />
        <path d="m2 15 10 6 10-6" />
      </svg>
    ),
  },
  {
    href: "/oracle",
    badge: "免费云工具",
    title: "永久免费云服务器",
    whatItIs: "客观科普 Oracle Always Free 免费额度、防扣费与 Linux 安全加固。",
    whatYouGet: "2 台 AMD + 2 核 12G ARM + PAYG 预授权说明 + 基础安全实践",
    accentBg: "var(--amber-soft)",
    accentFg: "var(--amber)",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="4" width="20" height="7" rx="2" />
        <rect x="2" y="13" width="20" height="7" rx="2" />
        <path d="M6 7.5h.01M6 16.5h.01" />
      </svg>
    ),
  },
];

const quickStartPath = [
  {
    step: "01",
    title: "先看客观榜单，挑对 AI 工具",
    desc: "分清智能指数、输出速度、延迟与 API 成本，别为用不到的参数买单。",
    href: "/benchmarks",
    cta: "看 AI 模型排行榜 →",
  },
  {
    step: "02",
    title: "按真实需求查教程或比订阅价",
    desc: "先看 5 款 AI 边界与 GamsGo 实时价，看清账号归属与风险提示再决定。",
    href: "/subscriptions",
    cta: "看 AI 共享订阅 →",
  },
  {
    step: "03",
    title: "学习免费云主机与安全防扣费",
    desc: "了解 Oracle Always Free 2026 最新额度与 $1 预算告警，合法合规练手。",
    href: "/oracle",
    cta: "看免费云服务器 →",
  },
];

function DirectoryCard({ item }: { item: DirectoryItem }) {
  return (
    <Link
      href={item.href}
      prefetch={false}
      className="a3-card a3-card-interactive"
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <span
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            background: item.accentBg,
            color: item.accentFg,
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
          }}
        >
          {item.icon}
        </span>
        <span className="a3-pill a3-pill-muted" style={{ fontSize: 11.5 }}>{item.badge}</span>
      </div>

      <div style={{ display: "grid", gap: 6 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <strong style={{ fontSize: 18, fontWeight: 850, letterSpacing: "-0.02em" }}>{item.title}</strong>
          <span style={{ fontSize: 14, fontWeight: 800, color: "var(--accent)" }}>→</span>
        </div>
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: "var(--ink-2)" }}>
          {item.whatItIs}
        </p>
      </div>

      <div
        style={{
          marginTop: "auto",
          paddingTop: 10,
          borderTop: "1px solid var(--border)",
          fontSize: 12,
          lineHeight: 1.55,
          color: "var(--ink-3)",
        }}
      >
        <strong style={{ color: "var(--ink-2)" }}>里面有：</strong>
        {item.whatYouGet}
      </div>
    </Link>
  );
}

export default function Home() {
  const verifiedLinks = syncStatus.links.filter((link) => link.state === "ok").length;
  const leaderboardRows = autoSync.artificialAnalysisLeaderboard?.rows || [];
  const benchmarkModels = leaderboardRows.length;
  const topThreeModels = leaderboardRows.slice(0, 3);

  const routeListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "数字工具指南全站目录",
    itemListElement: coreDirectory.map((mod, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: mod.title,
      url: `${publicSiteUrl}${mod.href}`,
    })),
  };

  return (
    <PageShell>
      <StructuredData data={routeListJsonLd} />
      <div className="a3-wrap">
        <section className="a3-hero-split" aria-labelledby="home-title">
          <div>
            <span className="a3-kicker">
              <span className="a3-kicker-dot" aria-hidden="true" />
              实测整理 · 少而精、看明白再用
            </span>
            <h1 id="home-title" className="a3-h1">
              AI 工具与云资源指南，
              <br />
              <em>进门就能看懂每页干什么。</em>
            </h1>
            <p className="a3-lead">
              专注做好 4 件事：追踪 30 款大模型客观跑分榜、整理 10 款主流 AI 共享订阅实时价格与避坑边界、编写 5 款 AI 零基础教程，以及客观科普永久免费云服务器额度与安全加固常识。
            </p>

            <div className="a3-actions">
              <a className="a3-btn a3-btn-primary" href="#site-directory">
                直接看全站栏目目录 ↓
              </a>
              <Link className="a3-btn a3-btn-dark" href="/benchmarks" prefetch={false}>
                看 AI 模型排行榜 →
              </Link>
              <Link className="a3-btn a3-btn-ghost" href="/subscriptions" prefetch={false}>
                AI 共享低价订阅
              </Link>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 18 }} className="tabular">
              <span className="a3-pill a3-pill-ok"><i aria-hidden="true" />{benchmarkModels} 款模型自动榜</span>
              <span className="a3-pill a3-pill-muted">10 款 AI 实时订阅价</span>
              <span className="a3-pill a3-pill-muted">5 款 AI 入门教程</span>
              <span className="a3-pill a3-pill-muted">免费云安全科普</span>
            </div>
          </div>

          <aside
            className="a3-card"
            style={{ padding: 24, display: "grid", gap: 14, boxShadow: "var(--shadow-md)" }}
            aria-label="新手三步快速上手路线"
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <div>
                <strong style={{ display: "block", fontSize: 16 }}>第一次来？照这 3 步最快上手</strong>
                <small style={{ fontSize: 12, color: "var(--ink-3)" }}>从选对模型到看清价格与安全边界</small>
              </div>
              <span className="a3-pill a3-pill-ok" style={{ fontSize: 11.5 }}>全站免费看</span>
            </div>

            <div style={{ display: "grid", gap: 10 }}>
              {quickStartPath.map((item) => (
                <Link
                  key={item.step}
                  href={item.href}
                  prefetch={false}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "34px minmax(0, 1fr)",
                    gap: 12,
                    alignItems: "start",
                    padding: "13px 14px",
                    borderRadius: 14,
                    background: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <span
                    className="tabular"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 10,
                      background: "var(--surface)",
                      border: "1px solid var(--border-strong)",
                      color: "var(--accent)",
                      fontSize: 13,
                      fontWeight: 850,
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    {item.step}
                  </span>
                  <div style={{ display: "grid", gap: 4 }}>
                    <strong style={{ fontSize: 14.5, lineHeight: 1.35 }}>{item.title}</strong>
                    <span style={{ fontSize: 12.5, lineHeight: 1.55, color: "var(--ink-2)" }}>{item.desc}</span>
                    <span style={{ fontSize: 12, fontWeight: 750, color: "var(--accent)", marginTop: 2 }}>{item.cta}</span>
                  </div>
                </Link>
              ))}
            </div>
          </aside>
        </section>

        <section className="a3-section" id="site-directory" aria-labelledby="dir-title">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">全站导航地图 · 4 个精选核心栏目</span>
              <h2 id="dir-title">按你的目的直接挑，不用到处翻菜单</h2>
            </div>
            <p>所有功能精简聚焦在 AI 评测、订阅比价、入门教程与免费云工具科普，干净直达。</p>
          </div>

          <div className="a3-bento-4">
            {coreDirectory.map((item) => (
              <DirectoryCard key={item.href} item={item} />
            ))}
          </div>
        </section>

        <section className="a3-section" aria-labelledby="live-proof-title">
          <div className="a3-bento-home">
            <div className="a3-card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <div>
                  <span className="a3-pill a3-pill-info">自动榜单快照</span>
                  <h2 id="live-proof-title" style={{ margin: "8px 0 0", fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em" }}>
                    当前 AI 综合智力榜前三强
                  </h2>
                </div>
                <Link className="a3-btn a3-btn-ghost a3-btn-sm" href="/benchmarks" prefetch={false}>
                  看完整 {benchmarkModels} 款榜单 →
                </Link>
              </div>

              <div style={{ display: "grid", gap: 10 }}>
                {topThreeModels.map((row) => {
                  const displayName = cleanModelName(row.model);
                  return (
                    <Link
                      key={displayName}
                      href="/benchmarks"
                      prefetch={false}
                      style={{
                        padding: "14px 16px",
                        borderRadius: 14,
                        background: "var(--bg-subtle)",
                        border: "1px solid var(--border)",
                        display: "grid",
                        gridTemplateColumns: "36px minmax(0, 1fr) auto",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      <span
                        className="tabular"
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 10,
                          background: row.rank === 1 ? "var(--accent-soft)" : "var(--surface)",
                          border: "1px solid var(--border-strong)",
                          color: row.rank === 1 ? "var(--accent)" : "var(--ink)",
                          fontSize: 14,
                          fontWeight: 850,
                          display: "grid",
                          placeItems: "center",
                        }}
                      >
                        #{row.rank}
                      </span>
                      <div style={{ display: "grid", gap: 3, minWidth: 0 }}>
                        <strong style={{ fontSize: 15, lineHeight: 1.35, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {displayName}
                        </strong>
                        <small style={{ fontSize: 12.5, color: "var(--ink-2)" }}>
                          {row.company} · 上下文 {row.contextWindow} · {row.outputTokensPerSecond} tok/s
                        </small>
                      </div>
                      <div style={{ textAlign: "right" }} className="tabular">
                        <strong style={{ display: "block", fontSize: 20, fontWeight: 850, color: "var(--accent)" }}>
                          {row.intelligence}
                        </strong>
                        <small style={{ fontSize: 11, color: "var(--ink-3)" }}>智力分</small>
                      </div>
                    </Link>
                  );
                })}
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginTop: "auto", paddingTop: 4 }}>
                <small style={{ fontSize: 12, color: "var(--ink-3)" }}>
                  数据自动同步自 Artificial Analysis，站内同时提供 Arena 真人盲测对比。
                </small>
                <Link className="a3-btn a3-btn-primary a3-btn-sm" href="/subscriptions" prefetch={false}>
                  去选对应 AI 低价订阅 →
                </Link>
              </div>
            </div>

            <div style={{ display: "grid", gap: 16 }}>
              <div className="a3-card" style={{ padding: 22, display: "grid", gap: 14 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span className="a3-pill a3-pill-ok"><i aria-hidden="true" />定时自动同步中</span>
                  <small style={{ fontSize: 12, color: "var(--ink-3)" }} className="tabular">
                    每 6 小时检查
                  </small>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
                  <div style={{ padding: 12, borderRadius: 14, background: "var(--bg-subtle)" }}>
                    <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)" }}>模型榜单</small>
                    <strong className="tabular" style={{ display: "block", fontSize: 17.5, marginTop: 4 }}>
                      {benchmarkModels}
                    </strong>
                    <small style={{ fontSize: 11, color: "var(--ink-3)" }}>AA 自动追踪</small>
                  </div>
                  <div style={{ padding: 12, borderRadius: 14, background: "var(--bg-subtle)" }}>
                    <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)" }}>订阅对比</small>
                    <strong className="tabular" style={{ display: "block", fontSize: 17.5, marginTop: 4 }}>
                      10
                    </strong>
                    <small style={{ fontSize: 11, color: "var(--ink-3)" }}>GamsGo 精选</small>
                  </div>
                  <div style={{ padding: 12, borderRadius: 14, background: "var(--bg-subtle)" }}>
                    <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)" }}>可用入口</small>
                    <strong className="tabular" style={{ display: "block", fontSize: 17.5, marginTop: 4 }}>
                      {verifiedLinks}
                    </strong>
                    <small style={{ fontSize: 11, color: "var(--ink-3)" }}>本轮检查正常</small>
                  </div>
                </div>

                <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.62, color: "var(--ink-2)" }}>
                  汇率、模型榜单和公开套餐价格定时核对；抓不到就保留上次记录，绝不瞎编。最近刷新：{formatCnTime(syncStatus.checkedAt)}。
                </p>
              </div>

              <div className="a3-card" style={{ padding: 22, display: "grid", gap: 10 }}>
                <span className="a3-pill a3-pill-info" style={{ width: "fit-content" }}>透明原则与合规声明</span>
                <div style={{ display: "grid", gap: 8, fontSize: 13.5, lineHeight: 1.62, color: "var(--ink-2)" }}>
                  <div>
                    <strong style={{ color: "var(--ink)" }}>本站定位：</strong>聚焦 AI 工具、客观跑分、订阅比价与免费云安全科普，不代收款、不存你的账号密码。
                  </div>
                  <div>
                    <strong style={{ color: "var(--ink)" }}>合规边界：</strong>部分外部入口包含推广关系并在卡片中单独标注；本站不提供任何网络代理或违规指导。
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
