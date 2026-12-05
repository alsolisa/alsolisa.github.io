"use client";

import { useState } from "react";
import type { ClientPlatformId, PlatformClient } from "../../data/upgrade-contracts";
import { BrandIcon } from "./SiteChrome";
import { formatCnTime } from "./AccessBadge";

function formatFileSize(size?: number | null) {
  if (!size) return "";
  return size >= 1024 * 1024 ? `${(size / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(size / 1024)} KB`;
}

const platformTabs: { id: ClientPlatformId; label: string; badge: string }[] = [
  { id: "windows", label: "Windows", badge: "Win" },
  { id: "android", label: "Android", badge: "APK" },
  { id: "ios", label: "iPhone / iPad", badge: "iOS" },
  { id: "macos", label: "Mac", badge: "Mac" },
];

export default function PlatformClientPicker({
  clients,
}: {
  clients: PlatformClient[];
}) {
  const [selectedPlatform, setSelectedPlatform] = useState<ClientPlatformId>("windows");
  const [selectedIdByPlatform, setSelectedIdByPlatform] = useState<Partial<Record<ClientPlatformId, string>>>({});

  const platformClients = clients.filter((item) => item.platformId === selectedPlatform);
  const chosenId = selectedIdByPlatform[selectedPlatform];
  const active = platformClients.find((item) => item.id === chosenId) || platformClients[0] || clients[0];

  return (
    <div>
      <div className="a3-seg-4" role="tablist" aria-label="选择你的设备系统">
        {platformTabs.map((tab) => {
          const isCurrent = tab.id === selectedPlatform;
          const count = clients.filter((c) => c.platformId === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              className="a3-seg-btn"
              onClick={() => setSelectedPlatform(tab.id)}
            >
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  padding: "2px 7px",
                  borderRadius: 7,
                  background: isCurrent ? "var(--accent-soft)" : "var(--surface)",
                  color: isCurrent ? "var(--accent)" : "var(--ink-3)",
                  border: "1px solid var(--border)",
                }}
              >
                {tab.badge}
              </span>
              <span>{tab.label}</span>
              {count > 1 && (
                <small style={{ fontSize: 11, color: "var(--ink-3)", fontWeight: 700 }}>{count}款</small>
              )}
            </button>
          );
        })}
      </div>

      {/* Sub-selector when a platform has multiple verified options (e.g. Android: FlClash + Clash Meta for Android) */}
      {platformClients.length > 1 && (
        <div
          className="a3-toolbar"
          style={{ marginBottom: 16 }}
          role="group"
          aria-label={`选择 ${active.platformLabel} 客户端`}
        >
          <span style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-3)" }}>
            {active.platformLabel} 提供两款免费开源选择：
          </span>
          <div className="a3-chips">
            {platformClients.map((item) => (
              <button
                key={item.id}
                type="button"
                className="a3-chip"
                aria-pressed={active.id === item.id}
                onClick={() => setSelectedIdByPlatform((prev) => ({ ...prev, [selectedPlatform]: item.id }))}
              >
                {item.name} · {item.version || "最新"}
              </button>
            ))}
          </div>
        </div>
      )}

      <article
        className="a3-card a3-grid-2"
        role="tabpanel"
        aria-label={`${active.platformLabel} 免费开源客户端 ${active.name}`}
        style={{ padding: 28, gap: 28 }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
            {active.iconSlug ? (
              <BrandIcon slug={active.iconSlug} name={active.name} size="large" />
            ) : (
              <span className="brand-icon brand-icon-large brand-icon-fallback">
                {active.platformLabel.slice(0, 3)}
              </span>
            )}
            <div style={{ minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span className="a3-pill a3-pill-ok">
                  <i aria-hidden="true" />
                  免费开源 · 自动同步原站版本
                </span>
                <span className="a3-pill a3-pill-muted tabular">{active.version || "最新"}</span>
              </div>
              <h3 style={{ margin: "8px 0 2px", fontSize: 26, fontWeight: 850, letterSpacing: "-0.025em" }}>
                {active.name}
              </h3>
              <p style={{ margin: 0, fontSize: 12.5, color: "var(--ink-3)" }} className="tabular">
                {active.license ? `${active.license} 协议` : "开源软件"}
                {active.lastCheckedAt ? ` · 最近同步 ${formatCnTime(active.lastCheckedAt)}` : ""}
              </p>
            </div>
          </div>

          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.72, color: "var(--ink-2)" }}>
            {active.summary}
          </p>

          {active.confirmationNote && (
            <div className="a3-callout safe">
              <strong>同步与选型说明</strong>
              <p>{active.confirmationNote}</p>
            </div>
          )}

          <dl style={{ margin: 0, display: "grid", gap: 10, fontSize: 13.5 }}>
            <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
              <dt style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-3)", marginBottom: 4 }}>适用系统与芯片</dt>
              <dd style={{ margin: 0, color: "var(--ink)", lineHeight: 1.6 }}>{active.systemRequirements}</dd>
            </div>
            <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
              <dt style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-3)", marginBottom: 4 }}>费用、商店地区与安装说明</dt>
              <dd style={{ margin: 0, color: "var(--ink)", lineHeight: 1.6 }}>{active.downloadRegionOrFeeNote}</dd>
            </div>
          </dl>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, paddingTop: 4 }}>
            {active.directDownloadUrl && (
              <a className="a3-btn a3-btn-primary" href={active.directDownloadUrl}>
                直接下载官方最新包{active.directAssetSizeBytes ? ` (${formatFileSize(active.directAssetSizeBytes)})` : ""} ↓
              </a>
            )}
            {active.officialReleaseUrl && (
              <a
                className={active.directDownloadUrl ? "a3-btn a3-btn-ghost" : "a3-btn a3-btn-primary"}
                href={active.officialReleaseUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {active.platformId === "ios" ? "前往 App Store 官方页 ↗" : "前往 GitHub 官方发布页 ↗"}
              </a>
            )}
          </div>

          {active.directAssetName && (
            <p style={{ margin: 0, fontSize: 12, color: "var(--ink-3)", wordBreak: "break-all" }} className="tabular">
              文件：{active.directAssetName}
              {active.directAssetSha256 ? ` · SHA-256 ${active.directAssetSha256.slice(0, 16)}…` : ""}
            </p>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div>
            <span className="a3-kicker">导入订阅与连接步骤</span>
            <ol style={{ margin: "12px 0 0", padding: 0, listStyle: "none", display: "grid", gap: 10 }}>
              {active.setupSteps.map((step, idx) => (
                <li
                  key={step}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "28px minmax(0, 1fr)",
                    gap: 10,
                    alignItems: "start",
                    padding: "11px 13px",
                    borderRadius: 12,
                    background: "var(--bg-subtle)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <span
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 8,
                      background: "var(--accent-soft)",
                      color: "var(--accent)",
                      fontWeight: 800,
                      fontSize: 12,
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    {idx + 1}
                  </span>
                  <span style={{ fontSize: 14, lineHeight: 1.65, color: "var(--ink)" }}>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {active.faq.length > 0 && (
            <div>
              <span className="a3-kicker">常见问题</span>
              <div style={{ marginTop: 10, display: "grid", gap: 10 }}>
                {active.faq.map((item) => (
                  <details
                    key={item.q}
                    style={{
                      padding: "12px 14px",
                      borderRadius: 12,
                      background: "var(--surface)",
                      border: "1px solid var(--border-strong)",
                    }}
                  >
                    <summary style={{ fontWeight: 700, fontSize: 14, cursor: "pointer", color: "var(--ink)" }}>
                      {item.q}
                    </summary>
                    <p style={{ margin: "8px 0 0", fontSize: 13.5, lineHeight: 1.68, color: "var(--ink-2)" }}>
                      {item.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
