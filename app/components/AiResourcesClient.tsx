"use client";

import { useState } from "react";
import type { AiResourceCategory, AiResourceItem } from "../../data/upgrade-contracts";
import { AccessStatusPill } from "./AccessBadge";

type FilterValue = "all" | AiResourceCategory;

const filters: { id: FilterValue; label: string }[] = [
  { id: "all", label: "全部 (5)" },
  { id: "model-api", label: "API 与多模型网关" },
  { id: "privacy-chat", label: "隐私会员 · 对话/生图" },
  { id: "cloud-deploy", label: "云端 GPU 算力" },
  { id: "image-gen", label: "免注册在线生图" },
];

export default function AiResourcesClient({ items }: { items: AiResourceItem[] }) {
  const [activeFilter, setActiveFilter] = useState<FilterValue>("all");
  const visible = activeFilter === "all" ? items : items.filter((item) => item.category === activeFilter);

  return (
    <div style={{ display: "grid", gap: 22 }}>
      {/* 3-Second Quick-Pick Strip */}
      <div className="a3-card" style={{ padding: 20, display: "grid", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
          <strong style={{ fontSize: 15.5 }}>5 款定位完全不同，按你的需求直接对号入座</strong>
          <span style={{ fontSize: 12, color: "var(--ink-3)" }}>不用逐个翻官网，先看核心差异</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 10 }}>
          {items.map((item) => {
            const href = item.links.affiliateEnabled && item.links.affiliateUrl ? item.links.affiliateUrl : item.links.officialUrl;
            return (
              <a
                key={`quick-${item.id}`}
                href={href}
                target="_blank"
                rel={item.links.affiliateEnabled && item.links.affiliateUrl ? "sponsored noopener" : "noopener noreferrer"}
                style={{
                  padding: "11px 13px",
                  borderRadius: 12,
                  background: "var(--bg-subtle)",
                  border: "1px solid var(--border)",
                  display: "grid",
                  gap: 4,
                  transition: "border-color 0.15s ease",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                  <strong style={{ fontSize: 14, color: "var(--ink)" }}>{item.name}</strong>
                  <span style={{ fontSize: 11.5, color: "var(--accent)", fontWeight: 700 }}>↗</span>
                </div>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--accent)" }}>{item.billingBadge}</span>
                <span style={{ fontSize: 12, color: "var(--ink-2)", lineHeight: 1.45 }}>{item.categoryLabel}</span>
              </a>
            );
          })}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="a3-toolbar" role="group" aria-label="按资源类型筛选">
        <span style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-3)" }}>按模式筛选：</span>
        <div className="a3-chips">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              className="a3-chip"
              aria-pressed={activeFilter === f.id}
              onClick={() => setActiveFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span style={{ marginLeft: "auto", fontSize: 12.5, color: "var(--ink-3)" }}>
          显示 {visible.length} / {items.length} 款
        </span>
      </div>

      {/* Structured, Airy 2x2 Micro-Tile Cards */}
      <div style={{ display: "grid", gap: 18 }}>
        {visible.map((item) => {
          const isAffiliate = Boolean(item.links.affiliateEnabled && item.links.affiliateUrl);
          const href = isAffiliate && item.links.affiliateUrl ? item.links.affiliateUrl : item.links.officialUrl;

          return (
            <article
              className="a3-card"
              key={item.id}
              style={{ padding: 24, display: "grid", gap: 16 }}
            >
              {/* Card Header */}
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
                <div style={{ display: "grid", gap: 6, minWidth: 0, flex: "1 1 320px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span className="a3-pill a3-pill-indigo">{item.categoryLabel}</span>
                    <span className="a3-pill a3-pill-ok tabular">{item.billingBadge}</span>
                    <AccessStatusPill condition={item.links.accessCondition} />
                  </div>
                  <h3 style={{ margin: "2px 0 0", fontSize: 24, fontWeight: 850, letterSpacing: "-0.02em" }}>
                    {item.name}
                  </h3>
                  <p style={{ margin: 0, fontSize: 14.5, fontWeight: 600, color: "var(--ink-2)", lineHeight: 1.55 }}>
                    {item.oneLiner}
                  </p>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <a
                    className="a3-btn a3-btn-primary"
                    href={href}
                    target="_blank"
                    rel={isAffiliate ? "sponsored noopener" : "noopener noreferrer"}
                  >
                    前往 {item.name} 体验 ↗
                  </a>
                </div>
              </div>

              {/* Crisp 4-Tile Structured Breakdown (No Wall of Text) */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(min(260px, 100%), 1fr))",
                  gap: 12,
                }}
              >
                <div style={{ padding: "13px 15px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                  <strong style={{ display: "block", fontSize: 12, color: "var(--ink-3)", marginBottom: 5 }}>
                    公司背景与实力
                  </strong>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.62, color: "var(--ink)" }}>
                    {item.companyAndStrength}
                  </p>
                </div>

                <div style={{ padding: "13px 15px", borderRadius: 12, background: "var(--accent-soft)", border: "1px solid rgba(5, 150, 105, 0.2)" }}>
                  <strong style={{ display: "block", fontSize: 12, color: "var(--accent)", marginBottom: 5 }}>
                    计费模式与额度规则
                  </strong>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.62, color: "var(--ink)" }}>
                    {item.billingAndQuota}
                  </p>
                </div>

                <div style={{ padding: "13px 15px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                  <strong style={{ display: "block", fontSize: 12, color: "var(--ink-3)", marginBottom: 5 }}>
                    模型质量与适合做什么
                  </strong>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.62, color: "var(--ink)" }}>
                    {item.modelsAndUseCases}
                  </p>
                </div>

                <div style={{ padding: "13px 15px", borderRadius: 12, background: "var(--amber-soft)", border: "1px solid var(--amber-border)" }}>
                  <strong style={{ display: "block", fontSize: 12, color: "var(--amber)", marginBottom: 5 }}>
                    社区口碑与避坑提醒
                  </strong>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.62, color: "var(--ink)" }}>
                    {item.communityReviews}
                  </p>
                </div>
              </div>

              {/* Compact Footer Bar */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  flexWrap: "wrap",
                  paddingTop: 10,
                  borderTop: "1px solid var(--border)",
                  fontSize: 12.5,
                  color: "var(--ink-3)",
                }}
              >
                <span>
                  <strong style={{ color: "var(--ink)" }}>最适合谁：</strong>
                  {item.bestFor}
                </span>
                {item.links.pricingSourceUrl && (
                  <a
                    href={item.links.pricingSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "var(--accent)", fontWeight: 700, whiteSpace: "nowrap" }}
                  >
                    核对官方定价页 ↗
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
