import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import type { DownloadLink, OfficialScreenshot, RiskLevel, VerificationStatus } from "../../data/catalog";
import PrimaryNavigation from "./PrimaryNavigation";
import StructuredData from "./StructuredData";

const officialIcons: Record<string, string> = {
  chatgpt: "/brands/chatgpt.jpg",
  claude: "/brands/claude.jpg",
  gemini: "/brands/gemini.jpg",
  grok: "/brands/grok.jpg",
  perplexity: "/brands/perplexity.jpg",
  midjourney: "/brands/midjourney.jpg",
  youtube: "/brands/youtube.jpg",
  x: "/brands/x.jpg",
  tiktok: "/brands/tiktok.jpg",
  "clash-verge": "/clients/clash-verge.png",
  v2rayn: "/clients/v2rayn.png",
  flclash: "/clients/flclash.png",
  hiddify: "/clients/hiddify.svg",
  shadowrocket: "/clients/shadowrocket.jpg",
  "quantumult-x": "/clients/quantumult-x.jpg",
  stash: "/clients/stash.jpg",
  surge: "/clients/surge.jpg",
};

function publicAsset(path: string) {
  return `${""}${path}`;
}

const navItems = [
  ["首页", "/"],
  ["机场与客户端", "/nodes"],
  ["线路测速", "/speedtest"],
  ["AI 与订阅", "/subscriptions", ["/ai", "/resources", "/oracle", "/muse", "/apps", "/downloads"]],
  ["AI 榜单", "/benchmarks"],
  ["今日情报", "/intel"],
] as const;

export function SiteHeader() {
  return (
    <>
      <a className="skip-link" href="#main-content">跳到主要内容</a>
      <PrimaryNavigation items={navItems} />
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="a3-footer">
      <div className="a3-wrap">
        <div className="a3-footer-grid">
          <div>
            <Link className="a3-brand" href="/" prefetch={false}>
              <span className="a3-brand-badge">数</span>
              <span className="a3-brand-text">
                <strong>数字工具指南</strong>
                <small>少而精 · 看明白再用</small>
              </span>
            </Link>
            <p style={{ margin: "14px 0 0", fontSize: 13.5, lineHeight: 1.7, color: "var(--ink-2)", maxWidth: 320 }}>
              面向新手的中文产品库、上手教程与持续更新清单。不堆杂项、不瞎猜价格，把来源、风险和下一步一次说清楚。
            </p>
          </div>

          <div className="a3-footer-col">
            <strong>网络与工具</strong>
            <Link href="/nodes" prefetch={false}>机场与四系统客户端</Link>
            <Link href="/speedtest" prefetch={false}>当前线路测速</Link>
            <Link href="/oracle" prefetch={false}>永久免费云服务器</Link>
            <Link href="/downloads" prefetch={false}>官方下载说明</Link>
          </div>

          <div className="a3-footer-col">
            <strong>AI 与情报</strong>
            <Link href="/subscriptions" prefetch={false}>AI 共享订阅（GamsGo）</Link>
            <Link href="/resources" prefetch={false}>自由模型与生图</Link>
            <Link href="/benchmarks" prefetch={false}>AI 模型排行榜</Link>
            <Link href="/intel" prefetch={false}>今日情报（羊毛 + AI 前沿）</Link>
            <Link href="/muse" prefetch={false}>Muse 助手与额度指南</Link>
          </div>

          <div className="a3-footer-col">
            <strong>公开与说明</strong>
            <Link href="/standards" prefetch={false}>编辑标准</Link>
            <Link href="/feedback" prefetch={false}>纠错与反馈</Link>
            <Link href="/privacy" prefetch={false}>隐私说明</Link>
            <Link href="/disclosure" prefetch={false}>商业与链接说明</Link>
          </div>
        </div>

        <div className="a3-footer-bottom">
          <div>本站不代收款，不保存你的账号密码、订阅链接、测速历史或银行卡信息。</div>
          <div>© 2026 数字工具指南 · 本站自身尽量保证中国大陆可正常访问，外部产品是否需要登录或特殊网络均逐项单独标注；部分外部入口可能包含推广关系，最终价格、权益与售后以对应官方或结算页为准。</div>
        </div>
      </div>
    </footer>
  );
}

export function PageShell({ children }: { children: ReactNode; staticNavigation?: boolean }) {
  return (
    <>
      <div aria-hidden="true" style={{ height: 0, overflow: "hidden" }} />
      <SiteHeader />
      <main className="a3-main" id="main-content">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  const siteUrl = process.env.GITHUB_PAGES === "true" ? "https://alsolisa.github.io" : "http://localhost:3000";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      item: item.href ? `${siteUrl}${item.href === "/" ? "" : item.href}` : undefined,
    })),
  };
  return (
    <>
      <StructuredData data={jsonLd} />
      <nav className="breadcrumbs" aria-label="当前位置">
        {items.map((item, index) => (
          <span key={`${item.label}-${index}`}>
            {index > 0 && <i aria-hidden="true">/</i>}
            {item.href ? <Link href={item.href}>{item.label}</Link> : <strong aria-current="page">{item.label}</strong>}
          </span>
        ))}
      </nav>
    </>
  );
}

export function PageIntro({ eyebrow, title, lead, aside, artwork }: { eyebrow: string; title: string; lead: string; aside?: ReactNode; artwork?: { src: string; alt: string; caption: string } }) {
  return (
    <section className={`page-intro${artwork ? " page-intro-with-art" : ""}`}>
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{lead}</p>
      </div>
      {aside && <aside>{aside}</aside>}
      {artwork && (
        <figure className="page-intro-art">
          <Image src={publicAsset(artwork.src)} alt={artwork.alt} width={1536} height={1024} sizes="(max-width: 700px) 100vw, 46vw" priority unoptimized />
          <figcaption>{artwork.caption}</figcaption>
        </figure>
      )}
    </section>
  );
}

export function SectionHeading({ index, title, lead }: { index?: string; title: string; lead?: string }) {
  return (
    <div className="content-heading">
      {index && <span>{index}</span>}
      <div>
        <h2>{title}</h2>
        {lead && <p>{lead}</p>}
      </div>
    </div>
  );
}

export function QuickSummary({ title, points, action }: { title: string; points: string[]; action?: { label: string; href: string } }) {
  return (
    <aside className="quick-summary" aria-label="30秒结论">
      <div>
        <span>30 秒先看这里</span>
        <h2>{title}</h2>
      </div>
      <ul>
        {points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      {action && (
        action.href.startsWith("http")
          ? <a href={action.href} target="_blank" rel="noopener noreferrer">{action.label} ↗</a>
          : <Link href={action.href}>{action.label} →</Link>
      )}
    </aside>
  );
}

export function EditorialAccountability({ reviewedAt, evidence, scope }: { reviewedAt: string; evidence: string; scope: string }) {
  return (
    <aside className="editorial-accountability" aria-label="本页整理与复核范围">
      <div className="editorial-accountability-intro">
        <span className="a3-pill a3-pill-muted">整理说明</span>
        <h2 style={{ margin: "10px 0 6px", fontSize: 19 }}>这页的资料从哪来、能说明到哪里</h2>
        <p style={{ margin: 0, fontSize: 14, color: "var(--ink-2)" }}>本站为个人独立整理项目，资料核对自公开页面，不代表品牌方背书。</p>
      </div>
      <dl style={{ margin: "14px 0 0", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, fontSize: 13.5 }}>
        <div><dt style={{ color: "var(--ink-3)", fontSize: 12 }}>复核依据</dt><dd style={{ margin: "4px 0 0" }}>{evidence}</dd></div>
        <div><dt style={{ color: "var(--ink-3)", fontSize: 12 }}>最近复核</dt><dd style={{ margin: "4px 0 0" }}>{reviewedAt}</dd></div>
        <div><dt style={{ color: "var(--ink-3)", fontSize: 12 }}>适用边界</dt><dd style={{ margin: "4px 0 0" }}>{scope}</dd></div>
      </dl>
    </aside>
  );
}

const verificationLabels: Record<VerificationStatus, string> = {
  verified: "已核对",
  automatic: "定时同步",
  stale: "历史快照",
  pending: "待复核",
  error: "读取异常",
  paused: "已暂停",
};

export function VerificationChip({ status }: { status: VerificationStatus }) {
  return <span className={`verify-chip ${status}`}>{verificationLabels[status]}</span>;
}

export function BrandIcon({ slug, name, size = "default" }: { slug: string; name: string; size?: "small" | "default" | "large" | "hero" }) {
  const src = officialIcons[slug];
  if (!src) return <span className={`brand-icon brand-icon-${size} brand-icon-fallback`} aria-hidden="true">{name.slice(0, 1)}</span>;
  return (
    <span className={`brand-icon brand-icon-${size}`} title={`${name} 图标`}>
      <Image src={publicAsset(src)} alt="" width={96} height={96} unoptimized />
    </span>
  );
}

export function BrandNotice() {
  return <p className="brand-notice">图标来自对应官方开源仓库或应用商店，仅用于帮助识别软件，不代表品牌合作。</p>;
}

export function EditorialCover({ slug, name, priority = false }: { slug: string; name: string; priority?: boolean }) {
  const src = publicAsset(`/editorial/${slug}.webp`);
  return (
    <figure className="a3-art-card">
      <a href={src} target="_blank" rel="noopener noreferrer" aria-label={`打开${name}高清视觉图`}>
        <Image src={src} alt={`${name}视觉图`} width={600} height={750} sizes="(max-width: 720px) 74vw, 430px" unoptimized priority={priority} />
      </a>
    </figure>
  );
}

export function EditorialCoverFeature({ slug, title, lead }: { slug: string; title: string; lead: string }) {
  const src = publicAsset(`/editorial/${slug}.webp`);
  return (
    <section className="content-section a3-grid-2" style={{ alignItems: "center" }}>
      <div>
        <span className="a3-pill a3-pill-ok">可保存参考图</span>
        <h2 style={{ margin: "12px 0 8px", fontSize: 26 }}>{title}</h2>
        <p style={{ margin: "0 0 16px", color: "var(--ink-2)" }}>{lead}</p>
        <a className="a3-btn a3-btn-ghost a3-btn-sm" href={src} target="_blank" rel="noopener noreferrer">打开原图 ↗</a>
      </div>
      <EditorialCover slug={slug} name={title} />
    </section>
  );
}

export function OfficialScreenshotGallery({ name, screenshots }: { name: string; screenshots: OfficialScreenshot[] }) {
  return (
    <div className="official-screenshot-grid">
      {screenshots.map((shot, index) => (
        <figure key={shot.src} className="a3-card" style={{ margin: 0, overflow: "hidden" }}>
          <a href={publicAsset(shot.src)} target="_blank" rel="noopener noreferrer" aria-label={`查看${name}第${index + 1}张官方截图`}>
            <Image src={publicAsset(shot.src)} alt={shot.alt} width={1179} height={2096} unoptimized />
          </a>
          <figcaption style={{ padding: 14 }}>
            <strong style={{ display: "block", fontSize: 15, marginBottom: 4 }}>{shot.title}</strong>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-2)" }}>{shot.caption}</p>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export function FeedbackLink({ label = "发现错误或入口失效？告诉我们" }: { label?: string }) {
  return <Link className="feedback-link" href="/feedback">{label} →</Link>;
}

export function RiskBadge({ level, children }: { level: RiskLevel; children: ReactNode }) {
  return <span className={`risk-badge risk-${level}`}>{children}</span>;
}

export function DownloadButtons({ downloads }: { downloads: DownloadLink[] }) {
  return (
    <div className="download-buttons">
      {downloads.map((download) => (
        <a href={download.url} key={`${download.platform}-${download.url}`} target="_blank" rel="noopener noreferrer">
          <span className="a3-pill a3-pill-muted" style={{ width: "fit-content" }}>{download.platform}</span>
          <strong>{download.label}</strong>
          <small style={{ color: "var(--ink-3)" }}>{download.source === "app-store" ? "Apple App Store" : download.source === "google-play" ? "Google Play" : download.source === "microsoft-store" ? "Microsoft Store" : "官方网站"} ↗</small>
        </a>
      ))}
    </div>
  );
}

export function SourceList({ sources }: { sources: { label: string; url: string }[] }) {
  return <ul className="source-list">{sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.label} ↗</a></li>)}</ul>;
}

export function Disclosure() {
  return <div className="disclosure"><strong>商业与链接说明</strong><p style={{ margin: "6px 0 0", fontSize: 14, color: "var(--ink-2)" }}>部分外部入口包含推广关系，但不会改变我们的介绍顺序或风险提示；最终价格与售后以官方或结算页为准。</p></div>;
}

export function RegionNotice({ children }: { children: ReactNode }) {
  return <div className="region-notice"><span className="a3-pill a3-pill-warn">网络与地区提示</span><p style={{ margin: "8px 0 0", fontSize: 14, color: "var(--ink-2)" }}>{children}</p></div>;
}

export function TutorialPath({ name, slug, steps }: { name: string; slug: string; steps: string[] }) {
  return (
    <div className="tutorial-path" aria-label={`${name}关键步骤`}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <BrandIcon slug={slug} name={name} size="small" />
        <strong>{name} · 快速上手步骤</strong>
      </div>
      <ol style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8, fontSize: 14, color: "var(--ink-2)" }}>
        {steps.slice(0, 4).map((step) => <li key={step}>{step}</li>)}
      </ol>
    </div>
  );
}
