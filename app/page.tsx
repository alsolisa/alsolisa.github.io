import Link from "next/link";
import syncStatus from "../data/sync-status.json";
import autoSync from "../data/auto-sync.json";
import intelFeedData from "../data/intel-feed.json";
import clientsData from "../data/clients-v2.json";
import type { IntelFeedDocument, PlatformClient } from "../data/upgrade-contracts";
import { PageShell } from "./components/SiteChrome";
import StructuredData from "./components/StructuredData";
import { formatCnTime } from "./components/AccessBadge";

const intelFeed = intelFeedData as IntelFeedDocument;
const clients = clientsData as PlatformClient[];
const basePath = "";
const publicSiteUrl = process.env.GITHUB_PAGES === "true" ? "https://alsolisa.github.io" : "http://localhost:3000";

export const metadata = { alternates: { canonical: `${basePath}/` } };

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

const networkDirectory: DirectoryItem[] = [
  {
    href: "/nodes",
    badge: "新手第一站",
    title: "机场与客户端",
    whatItIs: "挑稳定线路，并按设备装好免费开源代理客户端。",
    whatYouGet: "西部数据 & 奶昔平级对照 + 4 系统开源直链 + 6 步图文教程",
    accentBg: "var(--accent-soft)",
    accentFg: "var(--accent)",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 0 0 18M12 3a14 14 0 0 1 0 18" />
      </svg>
    ),
  },
  {
    href: "/speedtest",
    badge: "点开即测",
    title: "线路测速",
    whatItIs: "直接在浏览器测当前代理或宽带的真实下载、上传和延迟。",
    whatYouGet: "最高 2000 Mbps 仪表盘 + 本地记节点名横向对比 + 三平台对照",
    accentBg: "var(--sky-soft)",
    accentFg: "var(--sky)",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 14l4-4" />
        <path d="M3.34 19a10 10 0 1 1 17.32 0" />
      </svg>
    ),
  },
  {
    href: "/downloads",
    badge: "官方直链",
    title: "下载中心",
    whatItIs: "按电脑和手机系统汇总所有免费开源软件与官方正版入口。",
    whatYouGet: "Win / Mac / Android / iOS 最新版本号、直链与 SHA-256 校验值",
    accentBg: "var(--indigo-soft)",
    accentFg: "var(--indigo)",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
      </svg>
    ),
  },
  {
    href: "/apps",
    badge: "正版防坑",
    title: "常用应用",
    whatItIs: "YouTube、X、TikTok 正版下载、外区商店与首次上手设置。",
    whatYouGet: "官网与商店入口 + 美区/外区商店避坑 + 中文与隐私防封检查",
    accentBg: "var(--amber-soft)",
    accentFg: "var(--amber)",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1.8" />
        <rect x="14" y="3" width="7" height="7" rx="1.8" />
        <rect x="3" y="14" width="7" height="7" rx="1.8" />
        <rect x="14" y="14" width="7" height="7" rx="1.8" />
      </svg>
    ),
  },
];

const aiDirectory: DirectoryItem[] = [
  {
    href: "/subscriptions",
    badge: "实时低价",
    title: "AI 共享订阅",
    whatItIs: "用更低成本合租 ChatGPT、Claude、Gemini、Cursor 等主力会员。",
    whatYouGet: "10 款 AI 实时多月价格与库存 + 优惠码 RWSY8 + 外卡售后指南",
    accentBg: "var(--accent-soft)",
    accentFg: "var(--accent)",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
  },
  {
    href: "/benchmarks",
    badge: "自动追踪",
    title: "AI 榜单",
    whatItIs: "看当下全球最强 30 款大模型客观跑分与真人盲测排名，不盲目跟风。",
    whatYouGet: "Artificial Analysis 30 模型柱状图 + Arena 盲测榜 + 选型建议",
    accentBg: "var(--sky-soft)",
    accentFg: "var(--sky)",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 20V10M12 20V4M6 20v-6" />
      </svg>
    ),
  },
  {
    href: "/resources",
    badge: "5 款横评",
    title: "自由模型与生图",
    whatItIs: "对比 Unlid、Experiential、Venice AI、Modal 与 ImageFree 五款热门平台。",
    whatYouGet: "公司背景 + 按量 API / $1 验卡 / 会员规则 + 模型质量与真实口碑",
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
    href: "/intel",
    badge: "精选干货",
    title: "今日情报",
    whatItIs: "只留真正能省钱的免费额度羊毛与重磅 AI 发布，剔除凑数水文。",
    whatYouGet: "免费 API / 云算力额度线索 + 最新主力模型发布 + 实测避坑",
    accentBg: "var(--amber-soft)",
    accentFg: "var(--amber)",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />
      </svg>
    ),
  },
];

const advancedDirectory: DirectoryItem[] = [
  {
    href: "/oracle",
    badge: "每月 10TB 流量",
    title: "永久免费云服务器",
    whatItIs: "手把手教你申请甲骨文 Always Free 永久免费云主机，搭专属备用网络看 4K 视频。",
    whatYouGet: "2 台 1C1G + 最高 4 核 24G ARM + 国内卡注册 + PAYG $100 预授权真相与 WireGuard 教程",
    accentBg: "var(--accent-soft)",
    accentFg: "var(--accent)",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="4" width="20" height="7" rx="2" />
        <rect x="2" y="13" width="20" height="7" rx="2" />
        <path d="M6 7.5h.01M6 16.5h.01" />
      </svg>
    ),
  },
  {
    href: "/muse",
    badge: "云端干活 · 300 亿机制",
    title: "Muse 助手与额度",
    whatItIs: "看懂 Meta Muse（Muse Wonder 50 分）云端浏览器自动干活玩法与最新防锁区注册法。",
    whatYouGet: "3 个震撼实战案例 + 美/加/新/日注册避坑 + 48 小时 10 亿与 300 亿邀请原理",
    accentBg: "var(--indigo-soft)",
    accentFg: "var(--indigo)",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2a7 7 0 0 0-7 7c0 2.7 1.5 5 3.8 6.2L9 19h6l.2-3.8C17.5 14 19 11.7 19 9a7 7 0 0 0-7-7Z" />
        <path d="M9 22h6" />
      </svg>
    ),
  },
];

const quickStartPath = [
  {
    step: "01",
    title: "先打通网络并测出最快节点",
    desc: "选一家靠谱线路 + 下官方免费开源客户端，连上后立刻在站内测网速。",
    href: "/nodes",
    cta: "去机场与客户端 →",
  },
  {
    step: "02",
    title: "挑顺手 AI，或省钱买共享会员",
    desc: "先看 30 款模型榜单定位强弱，再用 GamsGo 实时价或 5 款自由模型按需上车。",
    href: "/subscriptions",
    cta: "看 AI 共享订阅 →",
  },
  {
    step: "03",
    title: "进阶白嫖云主机与云端智能体",
    desc: "花半小时搞定每月 10TB 免费云服务器，或领 Meta Muse 新号 10 亿免费 Token。",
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
  const benchmarkModels = autoSync.artificialAnalysisLeaderboard?.rows?.length || 0;
  const activeIntel = intelFeed.items.filter((i) => i.status !== "已过期");
  const topVerifiedDeals = activeIntel
    .filter((i) => i.category === "deal" && (i.credibility === "官方确认" || i.credibility === "多来源印证"))
    .slice(0, 2);
  const topFrontier = activeIntel
    .filter((i) => i.category === "ai-frontier" && i.credibility === "官方确认")
    .slice(0, 2);
  const latestIntel = [...topVerifiedDeals, ...topFrontier].slice(0, 4);
  const winClient = clients.find((c) => c.platformId === "windows");
  const androidClient = clients.find((c) => c.platformId === "android");
  const iosClient = clients.find((c) => c.platformId === "ios");

  const allDirectory = [...networkDirectory, ...aiDirectory, ...advancedDirectory];
  const routeListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "数字工具指南全站目录",
    itemListElement: allDirectory.map((mod, idx) => ({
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
        {/* Flagship First-Impression Hero */}
        <section className="a3-hero-split" aria-labelledby="home-title">
          <div>
            <span className="a3-kicker">
              <span className="a3-kicker-dot" aria-hidden="true" />
              实测整理 · 全站 10 个栏目一目了然
            </span>
            <h1 id="home-title" className="a3-h1">
              海外网络与 AI 实用指南，
              <br />
              <em>进门就能看懂每页干什么。</em>
            </h1>
            <p className="a3-lead">
              从连上网、测网速、装正版开源软件，到看大模型榜单、低价买 AI 共享会员、横评自由模型，再到白嫖永久免费云服务器。每一页都按真实体验写清用途、价格和避坑要点，新手也能直接照着做。
            </p>

            <div className="a3-actions">
              <a className="a3-btn a3-btn-primary" href="#site-directory">
                直接看全站栏目目录 ↓
              </a>
              <Link className="a3-btn a3-btn-dark" href="/nodes" prefetch={false}>
                新手第一步：先连上网 →
              </Link>
              <Link className="a3-btn a3-btn-ghost" href="/subscriptions" prefetch={false}>
                AI 共享低价订阅
              </Link>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                marginTop: 18,
              }}
              className="tabular"
            >
              <span className="a3-pill a3-pill-ok"><i aria-hidden="true" />2 家实测机场</span>
              <span className="a3-pill a3-pill-muted">4 系统免费开源客户端</span>
              <span className="a3-pill a3-pill-muted">10 款 AI 实时价</span>
              <span className="a3-pill a3-pill-muted">{benchmarkModels} 款模型自动榜</span>
            </div>
          </div>

          {/* Right Studio Quick-Start Card */}
          <aside
            className="a3-card"
            style={{
              padding: 24,
              display: "grid",
              gap: 14,
              boxShadow: "var(--shadow-md)",
            }}
            aria-label="新手三步快速上手路线"
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <div>
                <strong style={{ display: "block", fontSize: 16 }}>第一次来？照这 3 步最快上手</strong>
                <small style={{ fontSize: 12, color: "var(--ink-3)" }}>从基础通网到进阶白嫖，按顺序点开即可</small>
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

        {/* Full Visual Directory — Everything in the Site at a Glance */}
        <section className="a3-section" id="site-directory" aria-labelledby="dir-title">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">全站导航地图 · 一眼知道每个栏目干什么</span>
              <h2 id="dir-title">按你的目的直接挑，不用到处翻菜单</h2>
            </div>
            <p>所有核心功能都按「连网装软件 → 选 AI 与省钱 → 白嫖云主机与助手」三大块排好，点任意卡片直达。</p>
          </div>

          <div style={{ display: "grid", gap: 28 }}>
            {/* Group 1: Network & Apps */}
            <div style={{ display: "grid", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="a3-pill a3-pill-ok tabular">01</span>
                  <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>连网、测速与正版软件</h3>
                </div>
                <span style={{ fontSize: 13, color: "var(--ink-3)" }}>解决打不开、网速慢、软件去哪下</span>
              </div>
              <div className="a3-bento-4">
                {networkDirectory.map((item) => (
                  <DirectoryCard key={item.href} item={item} />
                ))}
              </div>
            </div>

            {/* Group 2: AI, Subscriptions & Intel */}
            <div style={{ display: "grid", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="a3-pill a3-pill-info tabular">02</span>
                  <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>AI 选型、省钱订阅与前沿情报</h3>
                </div>
                <span style={{ fontSize: 13, color: "var(--ink-3)" }}>解决哪个 AI 最强、怎么便宜买、有哪些免费额度</span>
              </div>
              <div className="a3-bento-4">
                {aiDirectory.map((item) => (
                  <DirectoryCard key={item.href} item={item} />
                ))}
              </div>
            </div>

            {/* Group 3: Advanced Cloud & Muse */}
            <div style={{ display: "grid", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="a3-pill a3-pill-indigo tabular">03</span>
                  <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>进阶白嫖与云端自动化</h3>
                </div>
                <span style={{ fontSize: 13, color: "var(--ink-3)" }}>适合愿意花半小时折腾、换长期免费高配资源的人</span>
              </div>
              <div className="a3-grid-2">
                {advancedDirectory.map((item) => (
                  <DirectoryCard key={item.href} item={item} />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Bento: Latest High-Signal Intel + Transparency & Sync Summary */}
        <section className="a3-section" aria-labelledby="changes-title">
          <div className="a3-bento-home">
            <div className="a3-card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <div>
                  <span className="a3-pill a3-pill-warn">今日变化</span>
                  <h2 id="changes-title" style={{ margin: "8px 0 0", fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em" }}>
                    最新筛出的硬核羊毛与 AI 动态
                  </h2>
                </div>
                <Link className="a3-btn a3-btn-ghost a3-btn-sm" href="/intel" prefetch={false}>
                  看全部 {intelFeed.items.length} 条 →
                </Link>
              </div>

              <div style={{ display: "grid", gap: 10 }}>
                {latestIntel.map((item) => (
                  <Link
                    key={item.id}
                    href={`/intel#${item.id}`}
                    prefetch={false}
                    style={{
                      padding: "14px 16px",
                      borderRadius: 14,
                      background: "var(--bg-subtle)",
                      border: "1px solid var(--border)",
                      display: "grid",
                      gap: 6,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span className={`a3-pill ${item.category === "deal" ? "a3-pill-warn" : "a3-pill-ok"}`} style={{ fontSize: 11.5 }}>
                        {item.category === "deal" ? "羊毛优惠" : "AI 前沿"}
                      </span>
                      <span className="a3-pill a3-pill-muted" style={{ fontSize: 11.5 }}>{item.status}</span>
                      <small style={{ marginLeft: "auto", fontSize: 12, color: "var(--ink-3)" }} className="tabular">
                        {item.publishedDate}
                      </small>
                    </div>
                    <strong style={{ fontSize: 15, lineHeight: 1.45 }}>{item.title}</strong>
                    <span style={{ fontSize: 13, lineHeight: 1.55, color: "var(--ink-2)" }}>{item.summary}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div style={{ display: "grid", gap: 16 }}>
              <div className="a3-card" style={{ padding: 22, display: "grid", gap: 14 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span className="a3-pill a3-pill-ok"><i aria-hidden="true" />定时自动同步中</span>
                  <small style={{ fontSize: 12, color: "var(--ink-3)" }} className="tabular">
                    每 2 小时检查
                  </small>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
                  <div style={{ padding: 12, borderRadius: 14, background: "var(--bg-subtle)" }}>
                    <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)" }}>电脑客户端</small>
                    <strong className="tabular" style={{ display: "block", fontSize: 17.5, marginTop: 4 }}>
                      {winClient?.version || "v2.5.10"}
                    </strong>
                    <small style={{ fontSize: 11, color: "var(--ink-3)" }}>Win / Mac</small>
                  </div>
                  <div style={{ padding: 12, borderRadius: 14, background: "var(--bg-subtle)" }}>
                    <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)" }}>手机客户端</small>
                    <strong className="tabular" style={{ display: "block", fontSize: 17.5, marginTop: 4 }}>
                      {androidClient?.version || "v0.9.5"}
                    </strong>
                    <small style={{ fontSize: 11, color: "var(--ink-3)" }}>iOS {iosClient?.version || "v5.9.15"}</small>
                  </div>
                  <div style={{ padding: 12, borderRadius: 14, background: "var(--bg-subtle)" }}>
                    <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)" }}>榜单与入口</small>
                    <strong className="tabular" style={{ display: "block", fontSize: 17.5, marginTop: 4 }}>
                      {benchmarkModels}
                    </strong>
                    <small style={{ fontSize: 11, color: "var(--ink-3)" }}>可用入口 {verifiedLinks}</small>
                  </div>
                </div>

                <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.62, color: "var(--ink-2)" }}>
                  开源软件版本、汇率、模型榜单和公开套餐价格定时核对；抓不到就保留上次记录，绝不瞎编。最近刷新：{formatCnTime(intelFeed.lastSyncedAt)}。
                </p>
              </div>

              <div className="a3-card" style={{ padding: 22, display: "grid", gap: 10 }}>
                <span className="a3-pill a3-pill-info" style={{ width: "fit-content" }}>透明原则与访问说明</span>
                <div style={{ display: "grid", gap: 8, fontSize: 13.5, lineHeight: 1.62, color: "var(--ink-2)" }}>
                  <div>
                    <strong style={{ color: "var(--ink)" }}>本站自己：</strong>尽量保证中国大陆直接打开，看教程、挑软件、翻情报不用先挂工具；本站不代收款、不存你的账号密码。
                  </div>
                  <div>
                    <strong style={{ color: "var(--ink)" }}>站外链接：</strong>哪个需要代理、哪个需要登录或外卡，都在每张卡片里单独写明，绝不藏着掖着。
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
