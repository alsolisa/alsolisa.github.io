import Image from "next/image";
import Link from "next/link";
import gamsgoData from "../../data/gamsgo-v2.json";
import autoSync from "../../data/auto-sync.json";
import type { GamsGoCuratedOffer } from "../../data/upgrade-contracts";
import { CopyCodeButton } from "../components/CopyCodeButton";
import { PageShell } from "../components/SiteChrome";
import GamsGoCatalogClient from "../components/GamsGoCatalogClient";

const curatedOffers = gamsgoData as GamsGoCuratedOffer[];
const basePath = process.env.GITHUB_PAGES === "true" ? "/digital-tools-guide" : "";
const gamsgoPartnerUrl = "https://www.gamsgo.com/partner/BTzCM";

const firstLoginSteps = [
  {
    number: "01",
    title: "在「我的订阅」找到刚买的订单",
    body: "登录 GamsGo 打开「我的订阅」，订单页会显示平台交付的账号密码，以及后面取登录验证码的入口。",
    image: { src: "/guides/subscriptions/gamsgo-get-code.png", width: 1380, height: 681, alt: "GamsGo 我的订阅页面示意" },
  },
  {
    number: "02",
    title: "复制订单里的用户名与密码",
    body: "这是订单交付的订阅账号资料，不是你自己的邮箱密码，切勿转发给陌生人。",
  },
  {
    number: "03",
    title: "去产品官方登录页输入邮箱和密码",
    body: "以 ChatGPT 为例，打开官网选邮箱登录，贴入复制好的账号与密码并点继续。",
    image: { src: "/guides/subscriptions/chatgpt-email-login.png", width: 1912, height: 882, alt: "ChatGPT 邮箱登录界面示意" },
  },
  {
    number: "04",
    title: "遇到验证码别关页面，回订单取码",
    body: "如果弹出身份验证，保留当前页面，切回 GamsGo 订单点「获取链接/代码」复制一次性验证码，贴回去即可完成登录。",
    image: { src: "/guides/subscriptions/gamsgo-hidden-code.png", width: 1184, height: 718, alt: "GamsGo 订单页获取一次性验证码区域示意" },
  },
];

export const metadata = {
  title: "AI 共享订阅与支付指南｜GamsGo 实时多周期价格",
  description: "精选 10 款主流 AI 共享订阅（ChatGPT、Codex、Claude、Perplexity AI、Google Antigravity、Gemini、Cursor、Grok 等），每 6 小时同步官网实时多周期价格与库存，建议日本或美国节点访问。",
  alternates: { canonical: `${basePath}/subscriptions/` },
  openGraph: { images: [`${basePath}/editorial/subscriptions.webp`] },
};

export default function SubscriptionsPage() {
  const quickOffers = curatedOffers.slice(0, 6);

  return (
    <PageShell>
      <div className="a3-wrap">
        <section className="a3-hero-split">
          <div>
            <span className="a3-kicker">
              <span className="a3-kicker-dot" aria-hidden="true" />
              AI 共享订阅 · GamsGo 全球老牌平台
            </span>
            <h1 className="a3-h1">
              用更低预算，
              <br />
              <em>选好周期直接去付款。</em>
            </h1>
            <p className="a3-lead">
              <strong>GamsGo</strong> 自 2020 年起稳定运营（服务 120 万+ 全球用户），主打家庭组与团队席位分摊、<strong>付款秒级自动发货</strong>和 <strong>24/7 全天候在线客服</strong>。下面只挑出 10 款最热门的 AI 订阅，直接点选 1/3/6/12 个月看实时价格，一键跳去官网结算。
            </p>
            <div className="a3-actions">
              <a className="a3-btn a3-btn-primary" href={gamsgoPartnerUrl} target="_blank" rel="sponsored noopener">
                前往 GamsGo 官网逛逛 ↗
              </a>
              <a className="a3-btn a3-btn-dark" href="#offers">挑 AI 订阅与周期 ↓</a>
              <a className="a3-btn a3-btn-ghost" href="#payment-guide">外卡付款与售后</a>
            </div>
          </div>

          {/* Real Information-Rich GamsGo Showcase Card */}
          <aside className="a3-card" style={{ padding: 22, display: "grid", gap: 14 }} aria-label="GamsGo 平台亮点与热门 AI 速览">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <span className="a3-pill a3-pill-ok"><i aria-hidden="true" />运营 7 年 · 120 万+ 用户</span>
              <span style={{ fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>第三方平台 · 本站不代收款</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <strong style={{ display: "block", fontSize: 14.5, marginBottom: 3 }}>24/7 在线客服</strong>
                <small style={{ fontSize: 12, color: "var(--ink-2)", lineHeight: 1.5 }}>订单页工单 + 官方邮箱实时响应</small>
              </div>
              <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <strong style={{ display: "block", fontSize: 14.5, marginBottom: 3 }}>秒级自动交付</strong>
                <small style={{ fontSize: 12, color: "var(--ink-2)", lineHeight: 1.5 }}>付款后在「我的订阅」取号收码</small>
              </div>
              <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <strong style={{ display: "block", fontSize: 14.5, marginBottom: 3 }}>实时同步价格</strong>
                <small style={{ fontSize: 12, color: "var(--ink-2)", lineHeight: 1.5 }}>每 6 小时更新月数、库存与汇率</small>
              </div>
              <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--accent-soft)", border: "1px solid rgba(5, 150, 105, 0.22)", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 8 }}>
                <small style={{ display: "block", fontSize: 11.5, fontWeight: 700, color: "var(--accent)" }}>结算优惠码</small>
                <CopyCodeButton code="RWSY8" />
              </div>
            </div>

            <div style={{ display: "grid", gap: 8 }}>
              <small style={{ fontSize: 12, fontWeight: 700, color: "var(--ink-3)" }}>热门 AI 直达（共 10 款，点击定位）</small>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
                {quickOffers.map((item) => (
                  <a
                    key={`quick-${item.slug}`}
                    href={`#offer-${item.slug}`}
                    style={{
                      padding: "9px 10px",
                      borderRadius: 10,
                      background: "var(--bg-subtle)",
                      border: "1px solid var(--border)",
                      display: "grid",
                      gap: 2,
                      textDecoration: "none",
                    }}
                  >
                    <strong style={{ fontSize: 12.5, color: "var(--ink)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {item.name}
                    </strong>
                    <small className="tabular" style={{ fontSize: 11, color: item.inStock || item.hasMarketplaceFallback ? "var(--accent)" : "var(--ink-3)", fontWeight: 650 }}>
                      {item.minMonthlyUsd !== null ? `$${item.minMonthlyUsd}/月起` : item.deliveryMode}
                    </small>
                  </a>
                ))}
              </div>
            </div>
          </aside>
        </section>

        <section className="a3-section" id="offers">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">01 / 热门 AI 订阅 · 选周期直接付款</span>
              <h2>只放这 10 款主力 AI，直接选几个月看价</h2>
            </div>
            <p>每张卡都同步了 GamsGo 官网实时多周期价格与现货状态，点选你需要的月数或方案，直接跳去官网带码结算。</p>
          </div>

          <GamsGoCatalogClient
            offers={curatedOffers}
            exchangeRates={autoSync.exchange?.rates || { CNY: 6.67, JPY: 161.05, EUR: 0.93, GBP: 0.77, SGD: 1.3 }}
          />
        </section>

        <section className="a3-section" id="payment-guide">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">02 / 支付与售后边界</span>
              <h2>没有支付宝怎么办？出问题找谁？</h2>
            </div>
            <p>不要轻信“切某个区一定会出现支付宝”的过时攻略，直接按结算页实际提供的支付通道操作最省心。</p>
          </div>

          <div className="a3-grid-2">
            <article className="a3-card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 12 }}>
              <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>使用本人名下支持境外支付的银行卡</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.72, color: "var(--ink-2)" }}>
                如果结算页显示 Mastercard / Visa 等外卡通道，可使用<strong>本人名下、开通境外网上支付</strong>的银行卡付款（例如常见的招商银行人民币万事达卡只是其中一个示例，不强制办理某家银行，具体功能、汇率和扣款结果以发卡行与商户为准）。
              </p>
              <ol style={{ margin: "4px 0 0", paddingLeft: 20, display: "grid", gap: 7, fontSize: 14, lineHeight: 1.65 }}>
                <li>在手机银行确认本人卡片已开境外无卡支付，看清可能的汇率或货币转换费。</li>
                <li>在 GamsGo 结算页选择实际提供的通道，可顺手测试优惠码 <code>RWSY8</code>。</li>
                <li>按银行提示完成短信或 App 验证；失败时不要连续反复点扣款，防止触发银行风控。</li>
                <li>付款后保存订单号与账单截图，方便后续查询或核对续费。</li>
              </ol>
              <p style={{ margin: 0, fontSize: 13, color: "var(--rose)", fontWeight: 600 }}>
                注意：切勿使用他人银行卡，也不要填虚构账单信息。
              </p>
            </article>

            <article className="a3-card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 12 }}>
              <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>三方售后对照（一眼找对人）</h3>
              <dl style={{ margin: 0, display: "grid", gap: 10, fontSize: 13.5 }}>
                <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                  <dt style={{ fontWeight: 750, marginBottom: 4 }}>未交付 / 登录报错 / 订阅中途失效 / 退款</dt>
                  <dd style={{ margin: 0, color: "var(--ink-2)", lineHeight: 1.65 }}>
                    直接登录 GamsGo 在订单页提交「After-Sales-Support」工单，或发邮件至官方客服 <code>Support@gamsgo.com</code>（2026-12 已复核）。按 GamsGo 规则通常以 24 小时评估窗口、未交付或持续技术故障为主，退款政策以官网结算条款为准，本站不承诺随时全额退款。
                  </dd>
                </div>
                <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                  <dt style={{ fontWeight: 750, marginBottom: 4 }}>银行拒付 / 汇率 / 年费 / 账单还款</dt>
                  <dd style={{ margin: 0, color: "var(--ink-2)", lineHeight: 1.65 }}>
                    直接联系发卡银行客服处理。
                  </dd>
                </div>
                <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                  <dt style={{ fontWeight: 750, marginBottom: 4 }}>本站页面上的价格、入口或教程过时了</dt>
                  <dd style={{ margin: 0, color: "var(--ink-2)", lineHeight: 1.65 }}>
                    通过 <Link href="/feedback" prefetch={false} style={{ color: "var(--accent)", fontWeight: 700, textDecoration: "underline" }}>本站纠错入口 →</Link> 告诉我们，复核后直接更新原卡片。
                  </dd>
                </div>
              </dl>
            </article>
          </div>
        </section>

        <section className="a3-section">
          <details className="a3-card" style={{ padding: 22 }}>
            <summary style={{ cursor: "pointer", fontSize: 19, fontWeight: 800 }}>
              展开图文：买完后怎么在「我的订阅」取号和收验证码？（4 步）
            </summary>
            <div className="a3-grid-2" style={{ marginTop: 18 }}>
              {firstLoginSteps.map((step) => (
                <div key={step.number} style={{ padding: 16, borderRadius: 14, background: "var(--bg-subtle)", border: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 10 }}>
                  <span className="a3-pill a3-pill-ok" style={{ width: "fit-content" }}>第 {step.number} 步</span>
                  <strong style={{ fontSize: 15.5 }}>{step.title}</strong>
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: "var(--ink-2)" }}>{step.body}</p>
                  {step.image && (
                    <Image
                      src={`${basePath}${step.image.src}`}
                      alt={step.image.alt}
                      width={step.image.width}
                      height={step.image.height}
                      style={{ borderRadius: 10, border: "1px solid var(--border)", height: "auto" }}
                      unoptimized
                    />
                  )}
                </div>
              ))}
            </div>
          </details>
        </section>
      </div>
    </PageShell>
  );
}
