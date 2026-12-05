import Link from "next/link";
import airportsData from "../../data/airports-v2.json";
import clientsData from "../../data/clients-v2.json";
import type { AirportProvider, PlatformClient } from "../../data/upgrade-contracts";
import { BrandNotice, PageShell } from "../components/SiteChrome";
import PlatformClientPicker from "../components/PlatformClientPicker";
import BeginnerTroubleshooter from "../components/BeginnerTroubleshooter";
import { AccessStatusPill, SyncStatusPill } from "../components/AccessBadge";
import { EditorialSceneArt } from "../components/EditorialSceneArt";
import { networkPlaybook } from "../../data/beginner-playbooks";

const airports = airportsData as AirportProvider[];
const platformClients = clientsData as PlatformClient[];
const basePath = process.env.GITHUB_PAGES === "true" ? "/digital-tools-guide" : "";

export const metadata = {
  title: "机场选择与四系统免费开源客户端",
  description: "只留西部数据与奶昔平级对照；Windows、Android、iPhone/iPad、Mac 每平台只留一款免费开源客户端，附官方下载与 6 步新手上手。",
  alternates: { canonical: `${basePath}/nodes/` },
};

function resolveAirportHref(airport: AirportProvider) {
  if (airport.links.affiliateEnabled && airport.links.affiliateUrl) {
    return airport.links.affiliateUrl;
  }
  return airport.links.officialUrl;
}

const beginnerFlow = [
  { step: "01", title: "选服务", desc: "在西部数据和奶昔里按预算选一家即可。" },
  { step: "02", title: "选设备", desc: "选你手上的 Windows、安卓、iPhone 或 Mac。" },
  { step: "03", title: "下软件", desc: "每平台只留一款免费开源客户端，直接走官方下载。" },
  { step: "04", title: "复制订阅", desc: "买好套餐后，在服务商后台复制你的个人订阅链接。" },
  { step: "05", title: "导入软件", desc: "粘贴进客户端自动拉取可用节点列表。" },
  { step: "06", title: "连接测速", desc: "选好节点打开开关，去测速页看下实时速度。" },
];

export default function NodesPage() {
  return (
    <PageShell>
      <div className="a3-wrap">
        <section className="a3-hero-split">
          <div>
            <span className="a3-kicker">
              <span className="a3-kicker-dot" aria-hidden="true" />
              网络服务 · 少而精、零杂项
            </span>
            <h1 className="a3-h1">
              两家服务平级挑，
              <br />
              <em>四系统只留最好用那一款。</em>
            </h1>
            <p className="a3-lead">
              不需要先背协议、分流和节点术语。服务只保留西部数据与奶昔，客户端按设备各留一款真正免费开源的官方软件，顺着六步就能连通上网。
            </p>
            <div className="a3-actions">
              <a className="a3-btn a3-btn-primary" href="#services">先对比两家服务 ↓</a>
              <a className="a3-btn a3-btn-dark" href="#downloads">直接按设备下客户端</a>
              <Link className="a3-btn a3-btn-ghost" href="/speedtest" prefetch={false}>连上了去测速 →</Link>
            </div>
          </div>

          <EditorialSceneArt
            kind="nodes"
            caption="服务商提供套餐与订阅链接，免费开源客户端负责在你设备上建立连接"
          />
        </section>

        <section className="a3-section" id="flow">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">01 / 新手最短路径</span>
              <h2>六步跑通，不绕弯路</h2>
            </div>
            <p>服务套餐相当于“流量卡”，客户端软件相当于“手机”——两样装好就能用，客户端本身完全免费开源。</p>
          </div>

          <div className="a3-steps-6">
            {beginnerFlow.map((item) => (
              <div key={item.step} className="a3-card" style={{ padding: 16 }}>
                <span className="a3-pill a3-pill-ok" style={{ fontSize: 11.5, marginBottom: 10 }}>第 {item.step} 步</span>
                <strong style={{ display: "block", fontSize: 15, marginBottom: 4 }}>{item.title}</strong>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: "var(--ink-2)" }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="a3-section" id="services">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">02 / 机场平级对照</span>
              <h2>只留西部数据与奶昔，不排第一第二</h2>
            </div>
            <p>两家预算与定位不同，平级放一起方便挑。套餐价格按同步周期核对，读取受阻时保留上次成功快照并标明日期，绝不猜最新价。</p>
          </div>

          <div className="a3-grid-2">
            {airports.map((airport) => {
              const entryHref = resolveAirportHref(airport);
              return (
                <article
                  className="a3-card a3-card-interactive"
                  key={airport.id}
                  style={{ padding: 26, display: "flex", flexDirection: "column", gap: 16 }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: 26, fontWeight: 850, letterSpacing: "-0.025em" }}>{airport.name}</h3>
                      <span style={{ fontSize: 13, color: "var(--ink-3)", fontWeight: 600 }}>{airport.alias}</span>
                    </div>
                    <SyncStatusPill state={airport.pricingAudit.syncState} />
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <AccessStatusPill condition={airport.links.accessCondition} />
                    <span className="a3-pill a3-pill-muted">
                      {airport.pricingAudit.syncState === "ok"
                        ? `最新核价：${airport.pricingAudit.upstreamUpdatedAt || "已同步"}`
                        : `历史参考价：${airport.pricingAudit.upstreamUpdatedAt || "以官网为准"}`}
                    </span>
                  </div>

                  <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.72, color: "var(--ink-2)" }}>{airport.summary}</p>

                  {airport.pricingAudit.failureNote && (airport.pricingAudit.syncState === "stale" || airport.pricingAudit.syncState === "error") && (
                    <div className="a3-callout warn">
                      <strong>核价状态提示</strong>
                      <p>{airport.pricingAudit.failureNote}</p>
                    </div>
                  )}

                  <div style={{ display: "grid", gap: 8 }} aria-label={`${airport.name} 套餐参考`}>
                    {airport.plans.map((plan) => (
                      <div
                        key={plan.name}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "minmax(0, 1fr) auto",
                          gap: "3px 12px",
                          padding: "11px 14px",
                          borderRadius: 12,
                          background: "var(--bg-subtle)",
                          border: "1px solid var(--border)",
                        }}
                      >
                        <strong style={{ fontSize: 14.5 }}>{plan.name}</strong>
                        <span className="tabular" style={{ fontSize: 17, fontWeight: 850, color: "var(--accent)", textAlign: "right" }}>
                          {plan.totalPrice !== null ? `¥${plan.totalPrice}` : "以官网为准"}
                          <small style={{ fontSize: 12, fontWeight: 600, color: "var(--ink-3)", marginLeft: 4 }}>
                            / {plan.billingCycle}
                          </small>
                        </span>
                        <small style={{ gridColumn: "1 / -1", fontSize: 12.5, color: "var(--ink-2)" }}>
                          {plan.traffic} · {plan.limits}
                        </small>
                      </div>
                    ))}
                  </div>

                  <dl style={{ margin: 0, display: "grid", gap: 7, fontSize: 13.5, color: "var(--ink-2)" }}>
                    <div><strong style={{ color: "var(--ink)" }}>适合谁：</strong>{airport.bestFor}</div>
                    <div><strong style={{ color: "var(--ink)" }}>支持设备：</strong>{airport.supportedDevices.join(" / ")}</div>
                    <div><strong style={{ color: "var(--ink)" }}>付款方式：</strong>{airport.paymentMethods}</div>
                    {airport.links.accessNote && (
                      <div><strong style={{ color: "var(--ink)" }}>访问情况：</strong>{airport.links.accessNote}</div>
                    )}
                  </dl>

                  {airport.caution && (
                    <div className="a3-callout alert">
                      <strong>下单前注意</strong>
                      <p>{airport.caution}</p>
                    </div>
                  )}

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: "auto", paddingTop: 6 }}>
                    <a
                      className="a3-btn a3-btn-primary"
                      style={{ flex: "1 1 180px" }}
                      href={entryHref}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      前往{airport.name}查看套餐与注册 ↗
                    </a>
                    {airport.clientTutorialUrl ? (
                      <a
                        className="a3-btn a3-btn-ghost"
                        href={airport.clientTutorialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        官方教程 ↗
                      </a>
                    ) : (
                      <a className="a3-btn a3-btn-ghost" href="#downloads">
                        客户端教程 ↓
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="a3-section" id="downloads">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">03 / 按系统选免费开源客户端</span>
              <h2>选你的设备，只给你一个明确答案</h2>
            </div>
            <p>“免费开源”指的是装在手机或电脑上的客户端软件，不是指机场免费。下方所有下载地址均为官方 GitHub Release 或苹果官方商店。</p>
          </div>

          <BrandNotice />
          <PlatformClientPicker clients={platformClients} />

          <div className="a3-callout safe" style={{ marginTop: 20 }}>
            <strong>刚刚连上，想测一下这条线路到底快不快？</strong>
            <p>
              直接打开本站内置的{" "}
              <Link href="/speedtest" prefetch={false} style={{ color: "var(--accent)", fontWeight: 800, textDecoration: "underline" }}>
                当前线路测速工作台 →
              </Link>
              ，不用装任何测速 App，测完还能顺手记下节点备注做对比。
            </p>
          </div>
        </section>

        <section className="a3-section" id="troubleshoot">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">04 / 连不上怎么查</span>
              <h2>按症状一步步排查，别瞎折腾</h2>
            </div>
            <p>先分清是订阅链接没导进、系统代理没开，还是单个节点维护；任何要求你关闭杀毒软件或装陌生描述文件的提示请立刻停止。</p>
          </div>
          <BeginnerTroubleshooter name="网络连接排查" playbook={networkPlaybook} />
        </section>
      </div>
    </PageShell>
  );
}
