import Link from "next/link";
import { commonApps } from "../../data/catalog";
import { getAppEditorialGuide } from "../../data/editorial-guides";
import { getLiveLinkStatus } from "../../data/live-verification";
import { BrandIcon, BrandNotice, PageShell, VerificationChip } from "../components/SiteChrome";

export const metadata = {
  title: "常用海外应用教程｜YouTube、X 与 TikTok 正版下载与上手指南",
  description: "一眼看懂 YouTube、X 与 TikTok 的用途差异，提供正版官方下载入口、外区应用商店攻略、首次 10 分钟中文设置与账号防封检查。",
  alternates: { canonical: `${process.env.GITHUB_PAGES === "true" ? "/digital-tools-guide" : ""}/apps/` },
};

const whatWeProvide = [
  {
    step: "01",
    title: "100% 正版官方直达入口",
    desc: "直指官网网页版、Apple App Store 与 Google Play，彻底避开搜索结果里的山寨打包站和破解版木马。",
  },
  {
    step: "02",
    title: "外区商店与地区差异拆解",
    desc: "把「应用商店搜不到」「账号能否注册」「功能受地区限制」三件事分开讲透，配齐外区商店教程。",
  },
  {
    step: "03",
    title: "首次 10 分钟中文与防封清单",
    desc: "点进每款应用都有官方高清界面导览、中文界面切换步骤、隐私设置以及常见报错排查。",
  },
];

const comparisonRows = [
  {
    product: "YouTube",
    focus: "长视频、系统课程、音乐与直播",
    bestFor: "系统学技能、追高质量长视频频道",
    risk: "算法推荐沉迷、误装第三方破解版客户端",
  },
  {
    product: "X (Twitter)",
    focus: "实时公开资讯与一手讨论",
    bestFor: "第一时间跟进 AI 大厂发布、行业动态",
    risk: "高仿假官方号、断章取义、私信钓鱼链接",
  },
  {
    product: "TikTok",
    focus: "国际短视频、热点与内容创作",
    bestFor: "海外短视频趋势发现与内容表达",
    risk: "地区与 SIM 限制、商店锁区、过度刷屏",
  },
];

const regionLayers = [
  {
    badge: "第一关 · 找软件",
    title: "应用商店能不能搜到",
    desc: "取决于你当前登录的 Apple ID 或 Google Play 账号所属国家/地区，和开不开代理是两回事。",
  },
  {
    badge: "第二关 · 建账号",
    title: "手机号/邮箱能不能注册",
    desc: "优先用常用海外邮箱（Gmail / Outlook）注册并开启二步验证，少用容易丢号的一次性接码。",
  },
  {
    badge: "第三关 · 日常使用",
    title: "登录后功能全不全",
    desc: "部分视频版权或地区内容会随节点 IP 变化，遇到内容不可见先核对网络出口地区，别盲目重装。",
  },
];

export default function AppsIndexPage() {
  return (
    <PageShell>
      <div className="a3-wrap">
        {/* Flagship Hero */}
        <section className="a3-hero-split">
          <div>
            <span className="a3-kicker">
              <span className="a3-kicker-dot" aria-hidden="true" />
              常用海外应用 · 正版入口与新手上手
            </span>
            <h1 className="a3-h1">
              装海外应用不踩坑，
              <br />
              <em>正版渠道与防封一次配齐。</em>
            </h1>
            <p className="a3-lead">
              连上网之后，大家最常装的就是 <strong>YouTube</strong>、<strong>X</strong> 和 <strong>TikTok</strong>。这页先帮你分清三款应用各自适合做什么，再把正版官方入口、外区商店下载、中文设置和防封要点整理成完整分步教程。
            </p>
            <div className="a3-actions">
              <a className="a3-btn a3-btn-primary" href="#apps-list">直接挑应用看教程 ↓</a>
              <Link className="a3-btn a3-btn-dark" href="/stores" prefetch={false}>
                外区应用商店教程 →
              </Link>
              <a className="a3-btn a3-btn-ghost" href="#apps-compare">三款横向对比</a>
            </div>
          </div>

          {/* Right Value Card: Crystal Clear What We Provide */}
          <aside
            className="a3-card"
            style={{ padding: 24, display: "grid", gap: 14, boxShadow: "var(--shadow-md)" }}
            aria-label="本页为你提供的核心帮助"
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <strong style={{ fontSize: 16 }}>这一页是干什么的？我们为你提供 3 项</strong>
              <span className="a3-pill a3-pill-ok" style={{ fontSize: 11.5 }}>全免费核验</span>
            </div>

            <div style={{ display: "grid", gap: 10 }}>
              {whatWeProvide.map((item) => (
                <div
                  key={item.step}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "32px minmax(0, 1fr)",
                    gap: 12,
                    alignItems: "start",
                    padding: "12px 14px",
                    borderRadius: 12,
                    background: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <span
                    className="tabular"
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 9,
                      background: "var(--accent-soft)",
                      color: "var(--accent)",
                      fontSize: 12.5,
                      fontWeight: 850,
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    {item.step}
                  </span>
                  <div>
                    <strong style={{ display: "block", fontSize: 14.5, marginBottom: 3 }}>{item.title}</strong>
                    <span style={{ fontSize: 12.5, lineHeight: 1.55, color: "var(--ink-2)" }}>{item.desc}</span>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </section>

        {/* Section 01: Three Flagship App Cards */}
        <section className="a3-section" id="apps-list">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">01 / 点选你想装的应用</span>
              <h2>三款最高频海外应用完整教程</h2>
            </div>
            <p>每张卡片点进去都有官方直达入口、界面图解、首次 10 分钟设置和常见打不开排查，无需自己四处搜零碎攻略。</p>
          </div>

          <BrandNotice />

          <div className="a3-grid-3">
            {commonApps.map((app) => (
              <article
                className="a3-card a3-card-interactive"
                key={app.slug}
                style={{ padding: 24, display: "flex", flexDirection: "column", gap: 15 }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                    <BrandIcon slug={app.slug} name={app.name} size="default" />
                    <div style={{ minWidth: 0 }}>
                      <span style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: "var(--ink-3)" }}>
                        {app.company}
                      </span>
                      <h3 style={{ margin: 0, fontSize: 22, fontWeight: 850, letterSpacing: "-0.02em" }}>{app.name}</h3>
                    </div>
                  </div>
                  <VerificationChip status={getLiveLinkStatus(app.downloads)} />
                </div>

                <p style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: "var(--ink)", lineHeight: 1.5 }}>
                  {app.tagline}
                </p>

                <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.65 }}>
                  {getAppEditorialGuide(app.slug)?.verdict || app.summary}
                </p>

                {/* Concise Deliverables inside this guide */}
                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: 12,
                    background: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                    display: "grid",
                    gap: 6,
                    fontSize: 12.5,
                    color: "var(--ink-2)",
                  }}
                >
                  <strong style={{ fontSize: 11.5, color: "var(--ink-3)" }}>教程内包含：</strong>
                  <span>✓ 官方网页版、App Store 与 Google Play 正版直链</span>
                  <span>✓ 首次打开 10 分钟中文界面与隐私设置</span>
                  <span>✓ 打不开 / 登录异常 / 防封避坑排查清单</span>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: "auto" }}>
                  {app.downloads.map((download) => (
                    <span className="a3-pill a3-pill-muted" key={download.platform} style={{ fontSize: 11.5 }}>
                      {download.platform}
                    </span>
                  ))}
                </div>

                <Link
                  className="a3-btn a3-btn-primary"
                  href={`/apps/${app.slug}`}
                  prefetch={false}
                  style={{ width: "100%" }}
                >
                  进入 {app.name} 完整教程 →
                </Link>
              </article>
            ))}
          </div>
        </section>

        {/* Section 02: Crisp Comparison Table */}
        <section className="a3-section" id="apps-compare">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">02 / 横向速览</span>
              <h2>三款应用不是互相替代：按内容形态选</h2>
            </div>
            <p>明确各自擅长的场景和新手最容易踩的坑，只装你真正用得上的那一款。</p>
          </div>

          <div className="a3-card" style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640, fontSize: 14 }}>
              <thead>
                <tr style={{ background: "var(--bg-subtle)", borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                  <th style={{ padding: "14px 18px", fontWeight: 800, color: "var(--ink)" }}>应用名称</th>
                  <th style={{ padding: "14px 18px", fontWeight: 800, color: "var(--ink)" }}>核心内容形态</th>
                  <th style={{ padding: "14px 18px", fontWeight: 800, color: "var(--ink)" }}>最适合做什么</th>
                  <th style={{ padding: "14px 18px", fontWeight: 800, color: "var(--ink)" }}>新手主要避坑点</th>
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((row, index) => (
                  <tr
                    key={row.product}
                    style={{ borderBottom: index < comparisonRows.length - 1 ? "1px solid var(--border)" : "none" }}
                  >
                    <td style={{ padding: "15px 18px", fontWeight: 850, color: "var(--ink)", whiteSpace: "nowrap" }}>
                      {row.product}
                    </td>
                    <td style={{ padding: "15px 18px", color: "var(--ink-2)" }}>{row.focus}</td>
                    <td style={{ padding: "15px 18px", color: "var(--ink-2)" }}>{row.bestFor}</td>
                    <td style={{ padding: "15px 18px", color: "var(--amber)", fontWeight: 600 }}>{row.risk}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 03: Region & Store Guide */}
        <section className="a3-section">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">03 / 下载前必看</span>
              <h2>搜不到、注册不了、内容打不开，其实分属三关</h2>
            </div>
            <p>很多新手连上代理后还是在商店搜不到软件，原因几乎都卡在下面这三层里。</p>
          </div>

          <div className="a3-grid-3" style={{ marginBottom: 18 }}>
            {regionLayers.map((layer) => (
              <article className="a3-card" key={layer.badge} style={{ padding: 20, display: "grid", gap: 8 }}>
                <span className="a3-pill a3-pill-info" style={{ width: "fit-content" }}>{layer.badge}</span>
                <h3 style={{ margin: 0, fontSize: 17.5, fontWeight: 800 }}>{layer.title}</h3>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.68, color: "var(--ink-2)" }}>{layer.desc}</p>
              </article>
            ))}
          </div>

          <div className="a3-callout safe" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
            <div>
              <strong>需要切美区 / 外区 Apple ID 或配 Google Play？</strong>
              <p>我们已经把苹果和安卓两套外区商店的合规切换要点和防锁号注意事项单独整理好了。</p>
            </div>
            <Link className="a3-btn a3-btn-primary a3-btn-sm" href="/stores" prefetch={false}>
              查看 Apple 与 Google 商店教程 →
            </Link>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
