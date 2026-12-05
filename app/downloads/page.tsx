import Link from "next/link";
import { allDownloads } from "../../data/catalog";
import clientsData from "../../data/clients-v2.json";
import type { PlatformClient } from "../../data/upgrade-contracts";
import { getLiveLinkStatus } from "../../data/live-verification";
import { PageShell } from "../components/SiteChrome";
import DownloadsHubClient, { type DownloadAppEntry } from "../components/DownloadsHubClient";

const clients = clientsData as PlatformClient[];
const basePath = process.env.GITHUB_PAGES === "true" ? "/digital-tools-guide" : "";

const brandIconPaths: Record<string, string> = {
  chatgpt: `${basePath}/brands/chatgpt.jpg`,
  claude: `${basePath}/brands/claude.jpg`,
  gemini: `${basePath}/brands/gemini.jpg`,
  grok: `${basePath}/brands/grok.jpg`,
  perplexity: `${basePath}/brands/perplexity.jpg`,
  midjourney: `${basePath}/brands/midjourney.jpg`,
  youtube: `${basePath}/brands/youtube.jpg`,
  x: `${basePath}/brands/x.jpg`,
  tiktok: `${basePath}/brands/tiktok.jpg`,
};

const clientIconPaths: Record<string, string> = {
  "clash-verge": `${basePath}/clients/clash-verge.png`,
  flclash: `${basePath}/clients/flclash.png`,
  hiddify: `${basePath}/clients/hiddify.svg`,
};

const downloadRules = [
  {
    step: "01",
    title: "先点你的系统，不看无关链接",
    desc: "普通 Windows 选 x64、Apple M 系列 Mac 选 aarch64、主流安卓选 arm64，切到对应标签一眼选对包。",
  },
  {
    step: "02",
    title: "100% 走官方发布页与正版商店",
    desc: "网络软件全部直连 GitHub 官方 Releases 并附 SHA-256 指纹；手机应用只给 App Store / Google Play 链接。",
  },
  {
    step: "03",
    title: "客户端免费开源，但需导入订阅",
    desc: "代理客户端本身完全免费且无广告，装好后导入你的机场订阅链接或自建节点配置才能正常联网。",
  },
];

function formatFileSize(size?: number | null) {
  if (!size) return "商店安装";
  return size >= 1024 * 1024 ? `${(size / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(size / 1024)} KB`;
}

export const metadata = {
  title: "官方下载中心｜四系统免费开源客户端与正版软件直达",
  description: "按 Windows、Mac、Android、iPhone/iPad 与网页版一键切换：精选免费开源网络客户端直链（附 SHA-256 指纹一键复制）及主流 AI、海外应用官网正版入口。",
  alternates: { canonical: `${basePath}/downloads/` },
};

export default function DownloadsPage() {
  const appEntries: DownloadAppEntry[] = allDownloads
    .filter((d): d is typeof d & { category: "AI" | "常用应用" } => d.category === "AI" || d.category === "常用应用")
    .map((d) => ({
      platform: d.platform,
      product: d.product,
      slug: d.slug,
      category: d.category,
      label: d.label,
      url: d.url,
      source: d.source,
      verified: getLiveLinkStatus([d.url]) === "verified",
      iconSrc: brandIconPaths[d.slug] || null,
    }));

  return (
    <PageShell>
      <div className="a3-wrap">
        {/* Flagship Hero */}
        <section className="a3-hero-split">
          <div>
            <span className="a3-kicker">
              <span className="a3-kicker-dot" aria-hidden="true" />
              官方下载中心 · 拒绝山寨打包与破解木马
            </span>
            <h1 className="a3-h1">
              先选你的设备，
              <br />
              <em>只下官方正版与开源包。</em>
            </h1>
            <p className="a3-lead">
              不再把几十个杂乱链接堆成一长页——在下方点一下你手里的设备系统，直接拿到最新同步的免费开源网络客户端（附 <strong>SHA-256 一键复制校验</strong>）以及主流 AI 和常用海外应用的正版官方入口。
            </p>
            <div className="a3-actions">
              <a className="a3-btn a3-btn-primary" href="#download-hub">选设备立即下载 ↓</a>
              <Link className="a3-btn a3-btn-dark" href="/nodes#downloads" prefetch={false}>
                客户端导入教程 →
              </Link>
              <Link className="a3-btn a3-btn-ghost" href="/stores" prefetch={false}>
                外区应用商店攻略
              </Link>
            </div>
          </div>

          {/* Right Clean 3-Rule Trust Card */}
          <aside
            className="a3-card"
            style={{ padding: 24, display: "grid", gap: 14, boxShadow: "var(--shadow-md)" }}
            aria-label="下载前三条安全原则"
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <strong style={{ fontSize: 16 }}>下载前记住这 3 条，绝不踩坑</strong>
              <span className="a3-pill a3-pill-ok tabular" style={{ fontSize: 11.5 }}>6 小时自动同步版本</span>
            </div>

            <div style={{ display: "grid", gap: 10 }}>
              {downloadRules.map((rule) => (
                <div
                  key={rule.step}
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
                    {rule.step}
                  </span>
                  <div>
                    <strong style={{ display: "block", fontSize: 14.5, marginBottom: 3 }}>{rule.title}</strong>
                    <span style={{ fontSize: 12.5, lineHeight: 1.55, color: "var(--ink-2)" }}>{rule.desc}</span>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </section>

        {/* Section 01: Interactive Device-First Download Console */}
        <section className="a3-section" id="download-hub">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">01 / 按设备一键筛出可用安装包</span>
              <h2>点一下你正在用的系统，直接下官方包</h2>
            </div>
            <p>每个系统只展示你真正用得上的开源主力客户端与官方正版应用，彻底告别满屏重复链接。</p>
          </div>

          <DownloadsHubClient clients={clients} apps={appEntries} clientIcons={clientIconPaths} />
        </section>

        {/* Section 02: Bird's-Eye Version Matrix for All 4 Systems */}
        <section className="a3-section" id="clients">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">02 / 全平台开源版本速查表</span>
              <h2>四系统 5 款开源主力最新同步版本一览</h2>
            </div>
            <p>适合多设备用户一次核对最新版本号、安装包大小与官方仓库入口。</p>
          </div>

          <div className="a3-card" style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 680, fontSize: 13.5 }} className="tabular">
              <thead>
                <tr style={{ background: "var(--bg-subtle)", borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                  <th style={{ padding: "13px 16px", fontWeight: 800 }}>平台</th>
                  <th style={{ padding: "13px 16px", fontWeight: 800 }}>免费开源客户端</th>
                  <th style={{ padding: "13px 16px", fontWeight: 800 }}>当前版本</th>
                  <th style={{ padding: "13px 16px", fontWeight: 800 }}>推荐包 / 大小</th>
                  <th style={{ padding: "13px 16px", fontWeight: 800 }}>官方直达</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((client, idx) => (
                  <tr
                    key={`summary-${client.id}`}
                    style={{ borderBottom: idx < clients.length - 1 ? "1px solid var(--border)" : "none" }}
                  >
                    <td style={{ padding: "13px 16px", fontWeight: 750, whiteSpace: "nowrap" }}>{client.platformLabel}</td>
                    <td style={{ padding: "13px 16px", fontWeight: 800, color: "var(--ink)" }}>{client.name}</td>
                    <td style={{ padding: "13px 16px" }}>
                      <span className="a3-pill a3-pill-ok" style={{ fontSize: 11.5 }}>{client.version || "最新"}</span>
                    </td>
                    <td style={{ padding: "13px 16px", color: "var(--ink-2)" }}>
                      {client.directAssetName ? `${client.directAssetName} (${formatFileSize(client.directAssetSizeBytes)})` : "Apple App Store 官方版"}
                    </td>
                    <td style={{ padding: "13px 16px", whiteSpace: "nowrap" }}>
                      {client.directDownloadUrl ? (
                        <a
                          href={client.directDownloadUrl}
                          style={{ color: "var(--accent)", fontWeight: 750, marginRight: 12 }}
                        >
                          直接下载 ↓
                        </a>
                      ) : null}
                      {client.officialReleaseUrl && (
                        <a
                          href={client.officialReleaseUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "var(--ink-2)", fontWeight: 700 }}
                        >
                          发布页 / 商店 ↗
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="a3-callout" style={{ marginTop: 18, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
            <div>
              <strong>苹果 App Store 搜不到软件，或需要准备美区 / 外区商店账号？</strong>
              <p>查看我们单独整理的外区 Apple ID 与 Google Play 合规切换指南，避免误登 iCloud 造成锁机风险。</p>
            </div>
            <Link className="a3-btn a3-btn-primary a3-btn-sm" href="/stores" prefetch={false}>
              查看外区应用商店教程 →
            </Link>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
