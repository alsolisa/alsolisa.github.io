"use client";

import Link from "next/link";
import { useState } from "react";
import type { PlatformClient } from "../../data/upgrade-contracts";

export interface DownloadAppEntry {
  platform: "Windows" | "macOS" | "Android" | "iOS" | "Web";
  product: string;
  slug: string;
  category: "AI" | "常用应用";
  label: string;
  url: string;
  source: "official" | "app-store" | "google-play" | "microsoft-store";
  verified: boolean;
  iconSrc?: string | null;
}

type DeviceTabId = "windows" | "macos" | "android" | "ios" | "web";

const deviceTabs: {
  id: DeviceTabId;
  label: string;
  shortLabel: string;
  platformKey: DownloadAppEntry["platform"];
  chipTip: string;
  warning: string;
  icon: React.ReactNode;
}[] = [
  {
    id: "windows",
    label: "Windows 电脑",
    shortLabel: "Windows",
    platformKey: "Windows",
    chipTip: "普通台式机与主流笔记本直接下 x64-setup.exe；高通骁龙 ARM 笔记本请点官方发布页选 arm64 安装包。",
    warning: "切勿下载网盘整合包、源码压缩包或陌生群里的所谓“破解增强版”。",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4" />
      </svg>
    ),
  },
  {
    id: "macos",
    label: "Mac 电脑",
    shortLabel: "Mac",
    platformKey: "macOS",
    chipTip: "点屏幕左上角苹果图标 →「关于本机」：Apple M1/M2/M3/M4 芯片直接下 aarch64.dmg；Intel 老款请点发布页选 x64.dmg。",
    warning: "开源软件首次打开若提示“无法验证开发者”，核对官方源后到「系统设置 → 隐私与安全性」允许即可。",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="4" width="20" height="13" rx="2" />
        <path d="M2 20h20" />
      </svg>
    ),
  },
  {
    id: "android",
    label: "Android 安卓",
    shortLabel: "Android",
    platformKey: "Android",
    chipTip: "近几年主流安卓手机直接下载 arm64 APK（无需 Google Play）；这里为你备齐 FlClash 与 Clash Meta 两款免费开源主力。",
    warning: "只认 GitHub 官方发布包，远离任何贴吧、网盘或私发“免配置魔改版” APK。",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="6" y="2" width="12" height="20" rx="2.5" />
        <path d="M10 18h4" />
      </svg>
    ),
  },
  {
    id: "ios",
    label: "iPhone / iPad",
    shortLabel: "iOS",
    platformKey: "iOS",
    chipTip: "苹果设备全部只走官方 App Store，免费开源 Hiddify 无广告且直接兼容 Clash / sing-box / V2Ray 订阅。",
    warning: "切换外区 Apple ID 时，仅在 App Store 商店内退出登录，绝不要在系统「设置 → iCloud」里登录他人共享号。",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="6" y="2" width="12" height="20" rx="3" />
        <path d="M11 5h2M12 18h.01" />
      </svg>
    ),
  },
  {
    id: "web",
    label: "网页直达（免安装）",
    shortLabel: "网页版",
    platformKey: "Web",
    chipTip: "不想装软件或临时借用别人电脑？下面全是主流 AI 与海外应用官方网页版入口，浏览器打开就能用。",
    warning: "首次使用建议把官方域名直接加浏览器书签，避免下次从搜索引擎点进高仿广告页。",
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 0 0 18M12 3a14 14 0 0 1 0 18" />
      </svg>
    ),
  },
];

const sourceBadgeMap: Record<DownloadAppEntry["source"], string> = {
  official: "官网正版",
  "app-store": "App Store",
  "google-play": "Google Play",
  "microsoft-store": "Microsoft Store",
};

function formatFileSize(size?: number | null) {
  if (!size) return "";
  return size >= 1024 * 1024 ? `${(size / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(size / 1024)} KB`;
}

function shortHash(hash: string) {
  if (hash.length <= 22) return hash;
  return `${hash.slice(0, 12)}…${hash.slice(-8)}`;
}

export default function DownloadsHubClient({
  clients,
  apps,
  clientIcons,
}: {
  clients: PlatformClient[];
  apps: DownloadAppEntry[];
  clientIcons: Record<string, string>;
}) {
  const [activeTab, setActiveTab] = useState<DeviceTabId>("windows");
  const [appFilter, setAppFilter] = useState<"all" | "AI" | "常用应用">("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedHashId, setExpandedHashId] = useState<string | null>(null);

  const currentTab = deviceTabs.find((t) => t.id === activeTab) || deviceTabs[0];
  const matchedClients = activeTab === "web" ? [] : clients.filter((c) => c.platformId === activeTab);
  const matchedAppsAll = apps.filter((a) => a.platform === currentTab.platformKey);
  const hasAiApps = matchedAppsAll.some((a) => a.category === "AI");
  const hasCommonApps = matchedAppsAll.some((a) => a.category === "常用应用");
  const showCategoryChips = hasAiApps && hasCommonApps;
  const matchedApps =
    !showCategoryChips || appFilter === "all"
      ? matchedAppsAll
      : matchedAppsAll.filter((a) => a.category === appFilter);

  async function copySha(clientId: string, sha: string) {
    try {
      await navigator.clipboard.writeText(sha);
      setCopiedId(clientId);
      setTimeout(() => setCopiedId((prev) => (prev === clientId ? null : prev)), 2200);
    } catch {
      setExpandedHashId(clientId);
    }
  }

  return (
    <div style={{ display: "grid", gap: 22 }}>
      {/* Unified 5-Device Segmented Switcher */}
      <div
        role="tablist"
        aria-label="选择你的设备系统"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
          gap: 8,
          padding: 6,
          borderRadius: 18,
          background: "var(--bg-subtle)",
          border: "1px solid var(--border)",
        }}
      >
        {deviceTabs.map((tab) => {
          const isSelected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className="a3-seg-btn"
              onClick={() => {
                setActiveTab(tab.id);
                setAppFilter("all");
              }}
              style={{ minHeight: 46, padding: "8px 12px" }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Contextual Architecture & Safety Banner for Selected Device */}
      <div
        className="a3-card"
        style={{
          padding: "16px 20px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(280px, 100%), 1fr))",
          gap: 14,
          background: "var(--surface)",
        }}
      >
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <span className="a3-pill a3-pill-ok" style={{ flexShrink: 0 }}>选包提示</span>
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.62, color: "var(--ink-2)" }}>{currentTab.chipTip}</p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <span className="a3-pill a3-pill-warn" style={{ flexShrink: 0 }}>避坑提醒</span>
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.62, color: "var(--ink-2)" }}>{currentTab.warning}</p>
        </div>
      </div>

      {/* Part A: Featured Open-Source Network Client(s) for This Device */}
      {matchedClients.length > 0 && (
        <div style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="a3-pill a3-pill-ok">主力网络客户端</span>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                {currentTab.label}免费开源推荐（{matchedClients.length} 款）
              </h3>
            </div>
            <Link href="/nodes#downloads" prefetch={false} style={{ fontSize: 13, fontWeight: 700, color: "var(--accent)" }}>
              不知道怎么导入订阅？看分步教程 →
            </Link>
          </div>

          <div className={matchedClients.length > 1 ? "a3-grid-2" : undefined} style={matchedClients.length === 1 ? { display: "grid" } : undefined}>
            {matchedClients.map((client) => {
              const iconUrl = client.iconSlug ? clientIcons[client.iconSlug] : null;
              const sha = client.directAssetSha256;
              const isHashExpanded = expandedHashId === client.id;

              return (
                <article
                  className="a3-card"
                  key={client.id}
                  style={{
                    padding: 24,
                    display: "flex",
                    flexDirection: "column",
                    gap: 16,
                    borderColor: "var(--accent-border)",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 14, minWidth: 0 }}>
                    <span className="brand-icon brand-icon-default" aria-hidden="true">
                      {iconUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={iconUrl} alt="" />
                      ) : (
                        <span className="brand-icon-fallback">{client.name.slice(0, 1)}</span>
                      )}
                    </span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <h4 style={{ margin: 0, fontSize: 20, fontWeight: 850, letterSpacing: "-0.02em" }}>
                          {client.name}
                        </h4>
                        <span className="a3-pill a3-pill-ok tabular" style={{ fontSize: 11.5 }}>
                          {client.version || "最新版"}
                        </span>
                        {client.license && (
                          <span className="a3-pill a3-pill-muted" style={{ fontSize: 11 }}>
                            免费开源 · {client.license}
                          </span>
                        )}
                      </div>
                      <small style={{ display: "block", marginTop: 4, fontSize: 12.5, color: "var(--ink-3)", lineHeight: 1.5 }}>
                        {client.systemRequirements}
                      </small>
                    </div>
                  </div>

                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.68, color: "var(--ink-2)" }}>
                    {client.summary}
                  </p>

                  {/* Sleek File + One-Click Copy SHA-256 Bar */}
                  {client.directAssetName && (
                    <div
                      style={{
                        padding: "11px 14px",
                        borderRadius: 12,
                        background: "var(--bg-subtle)",
                        border: "1px solid var(--border)",
                        display: "grid",
                        gap: 6,
                        fontSize: 12.5,
                      }}
                      className="tabular"
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                        <span style={{ fontWeight: 700, color: "var(--ink)", wordBreak: "break-all" }}>
                          {client.directAssetName}
                          {client.directAssetSizeBytes ? (
                            <span style={{ fontWeight: 600, color: "var(--ink-3)" }}>
                              {" "}· {formatFileSize(client.directAssetSizeBytes)}
                            </span>
                          ) : null}
                        </span>
                        {sha && (
                          <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                            <button
                              type="button"
                              className="a3-chip"
                              style={{ minHeight: 28, padding: "0 10px", fontSize: 11.5 }}
                              onClick={() => copySha(client.id, sha)}
                            >
                              {copiedId === client.id ? "✓ 已复制 SHA-256" : "复制 SHA-256"}
                            </button>
                            <button
                              type="button"
                              className="a3-chip"
                              style={{ minHeight: 28, padding: "0 10px", fontSize: 11.5 }}
                              onClick={() => setExpandedHashId(isHashExpanded ? null : client.id)}
                            >
                              {isHashExpanded ? "收起指纹" : "看完整指纹"}
                            </button>
                          </div>
                        )}
                      </div>
                      {sha && (
                        <div style={{ fontSize: 11.5, color: "var(--ink-3)", fontFamily: "var(--font-mono)", wordBreak: "break-all" }}>
                          SHA-256: {isHashExpanded ? sha : shortHash(sha)}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Primary Action Row */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: "auto", paddingTop: 2 }}>
                    {client.directDownloadUrl ? (
                      <a className="a3-btn a3-btn-primary" href={client.directDownloadUrl}>
                        直接下载官方包 ↓
                      </a>
                    ) : (
                      client.officialReleaseUrl && (
                        <a
                          className="a3-btn a3-btn-primary"
                          href={client.officialReleaseUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          前往 App Store 免费下载 ↗
                        </a>
                      )
                    )}
                    {client.directDownloadUrl && client.officialReleaseUrl && (
                      <a
                        className="a3-btn a3-btn-ghost"
                        href={client.officialReleaseUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        GitHub 官方发布页 ↗
                      </a>
                    )}
                    <Link className="a3-btn a3-btn-ghost" href="/nodes#downloads" prefetch={false}>
                      配置与导入步骤 →
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Part B: Clean Official AI & Common Apps for This Device */}
      <div style={{ display: "grid", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className="a3-pill a3-pill-info">常用软件与 AI</span>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
              {currentTab.shortLabel} 官方应用入口（{matchedApps.length} 项）
            </h3>
          </div>

          {showCategoryChips ? (
            <div className="a3-chips" role="group" aria-label="按应用分类筛选">
              {(["all", "AI", "常用应用"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className="a3-chip"
                  style={{ minHeight: 32, padding: "0 12px", fontSize: 12.5 }}
                  aria-pressed={appFilter === cat}
                  onClick={() => setAppFilter(cat)}
                >
                  {cat === "all" ? `全部 (${matchedAppsAll.length})` : cat}
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              className="a3-chip"
              style={{ minHeight: 32, padding: "0 12px", fontSize: 12.5 }}
              onClick={() => setActiveTab("web")}
            >
              YouTube / X / TikTok 电脑端走网页版 →
            </button>
          )}
        </div>

        <div className="a3-grid-3">
          {matchedApps.map((item) => (
            <article
              className="a3-card a3-card-interactive"
              key={`${item.platform}-${item.product}-${item.url}`}
              style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0 }}>
                  <span className="brand-icon brand-icon-small" aria-hidden="true">
                    {item.iconSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.iconSrc} alt="" />
                    ) : (
                      <span className="brand-icon-fallback">{item.product.slice(0, 1)}</span>
                    )}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ display: "block", fontSize: 15.5, lineHeight: 1.25 }}>{item.product}</strong>
                    <small style={{ fontSize: 12, color: "var(--ink-3)" }}>{item.category}</small>
                  </div>
                </div>
                <span className="a3-pill a3-pill-ok" style={{ fontSize: 11 }}>
                  {sourceBadgeMap[item.source]}
                </span>
              </div>

              <p style={{ margin: 0, fontSize: 13, color: "var(--ink-2)", lineHeight: 1.55, flex: 1 }}>
                {item.label}
              </p>

              <div style={{ display: "flex", gap: 8, paddingTop: 4 }}>
                <a
                  className="a3-btn a3-btn-primary a3-btn-sm"
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ flex: 1 }}
                >
                  官方入口 ↗
                </a>
                <Link
                  className="a3-btn a3-btn-ghost a3-btn-sm"
                  href={item.category === "AI" ? `/ai/${item.slug}` : `/apps/${item.slug}`}
                  prefetch={false}
                >
                  教程 →
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
