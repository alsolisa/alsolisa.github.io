import Link from "next/link";
import { PageShell } from "../components/SiteChrome";

export const metadata = {
  title: "永久免费云服务器｜每月 10TB 流量，甲骨文云注册与备用节点完整教程",
  description: "2026 最新甲骨文永久免费云服务器完整教程：2 台 1 核 1G + 2 核 12G ARM（每月 1,500 OCPU 小时）+ 200GB 硬盘 + 每月 10TB 免费流量，含国内网络与国内双币卡注册避坑、PAYG 100 美元预授权真相、预算告警与 WireGuard 私人节点配置。",
  alternates: { canonical: `${""}/oracle/` },
};

const highlights = [
  {
    tag: "超大流量白用",
    title: "每月 10 TB 免费出站流量，看 4K YouTube 毫无压力",
    desc: "换算下来每天能用 300+ GB 流量，哪怕拿来做专属备用网络，自己天天看高清视频，或者顺手分给一两位亲友轻度使用，也完全用不完。",
  },
  {
    tag: "注册即开 2 台",
    title: "2 台 AMD 1 核 1G 小主机，大部分地区随开随有",
    desc: "审核通过后直接就能申请 2 台 VM.Standard.E2.1.Micro（1 核 1G），虽然内存不大，但搭个轻量 WireGuard 备用节点、小探针或个人小站绰绰有余。",
  },
  {
    tag: "高性价比 ARM",
    title: "2 核 12G ARM 云主机 + 200 GB 免费硬盘",
    desc: "按 Oracle 2026 最新 Always Free 官方文档，VM.Standard.A1.Flex 免费额度已调整为每月 1,500 OCPU 小时与 9,000 GB 小时（7×24 全月稳妥折合 2 核 12G，可拆 1 核 6G × 2 台），不超限即可长期 0 元。",
  },
];

const steps = [
  {
    step: "01",
    badge: "国内宽带 + 国内卡即可",
    title: "注册前准备：越真实、越干净，通过率越高",
    points: [
      "网络环境：直接用干净的国内家庭宽带或手机 5G 热点直连注册，千万别开万人同 IP 的免费代理，甲骨文对机房 IP 拦截极严。",
      "银行卡要求：准备本人名下真实双币 / 全币种实体信用卡（Visa / Mastercard，如招行、中行、平安等开通境外无卡支付即可），不支持虚拟卡或一次性预付卡；验卡时会触发约 1–2 美元临时预授权，几天内自动退回。",
      "账号信息：邮箱优先用 Gmail / Outlook，支持国内 +86 手机号收短信；客户类型务必选 Individual（个人），姓名拼音和账单地址尽量与信用卡保持一致。",
    ],
  },
  {
    step: "02",
    badge: "选定后终身不可改",
    title: "挑好 Home Region（主区域），决定延迟和好不好开机",
    points: [
      "统一从下方 Oracle Cloud Free Tier 官方入口注册，绝不点陌生人发来的控制台内页链接。",
      "亚洲热门区（东京、首尔、新加坡）国内延迟低，但免费层 ARM 经常没空位；美西（圣何塞、菲尼克斯）或其他冷门区开机成功率明显更高。",
      "如果刚提交就弹「Error processing transaction（俗称 ABC 错误）」，切忌原地反复狂点重试——换干净手机 5G 热点、换浏览器无痕窗口或另一张真实银行卡，隔段时间再试。",
    ],
  },
  {
    step: "03",
    badge: "先开 1C1G，再开 2C12G",
    title: "创建免费服务器：认准 Always Free Eligible 标签",
    points: [
      "进控制台 Compute → Instances → Create Instance，务必确认页面明确标着「Always Free Eligible」再点创建。",
      "新手推荐先开 1–2 台 AMD VM.Standard.E2.1.Micro（1 核 1G）立刻上手体验；再尝试开 ARM VM.Standard.A1.Flex（拉到 2 OCPU、12GB 内存，系统选 Ubuntu ARM64）。",
      "勾选分配公网 IPv4，在「Add SSH keys」生成并立刻把私钥文件保存到本地——丢了私钥以后就登不进服务器了。",
      "如果开 ARM 提示 Out of host capacity（宿主机没空位），先切同主区域下的其他可用域（AD）错峰再试，或看第 04 步升级 PAYG；本站不提供高频刷接口脚本，避免触发官方风控封号。",
    ],
  },
  {
    step: "04",
    badge: "预授权 $100 会退还",
    title: "总开不出 ARM 或怕 7 天闲置回收？了解升级 PAYG 的真相",
    points: [
      "升级为 Pay As You Go（按量付费）并不是开始收月租：提交时银行卡会被发起一笔约 100 美元（或等值当地货币）的临时预授权验资，验证通过后通常几分钟到几个工作日内自动冲正退还，不会产生真实消费。",
      "升级 PAYG 的两大好处：① 资源池优先级大增，热门地区开 2 核 12G ARM 成功率大幅提高；② 豁免官方「7 天闲置回收」规则。",
      "【必做防扣费红线】升级后第一时间进 Governance & Administration → Cost Management → Budgets 创建一个每月 $1 预算邮件告警，并死守最新免费安全线：AMD ≤ 2 台、ARM 总计 ≤ 2 核 12G（1,500 OCPU 小时 / 9,000 GB 小时，切勿轻信老教程拉满 4 核 24G 以防后半月超额扣费）、总硬盘 ≤ 200GB、出站流量 ≤ 10TB/月——不超红线就稳稳 0 元。",
    ],
  },
  {
    step: "05",
    badge: "只给自己和亲友用",
    title: "装 WireGuard 私人网络，手机电脑扫码即连",
    points: [
      "用电脑终端通过第 03 步保存的 SSH 私钥连上公网 IP，照着 Ubuntu 和 WireGuard 官方文档安装并生成密钥，绝不乱跑来路不明的陌生一键脚本。",
      "在 Oracle 控制台安全列表（Security List）和系统防火墙里，只放行 SSH 和 WireGuard 这一个 UDP 端口，严禁开无密码公共代理。",
      "在手机或电脑装上官方 WireGuard 客户端，导入配置文件或扫码即可连接——SSH 私钥和 WireGuard 配置就像你家钥匙，绝不公开截图；连上后顺手去本站「线路测速」测一下延迟和网速。",
    ],
  },
];

export default function OracleVpsPage() {
  return (
    <PageShell>
      <div className="a3-wrap">
        <section className="a3-hero-split">
          <div>
            <span className="a3-kicker">
              <span className="a3-kicker-dot" aria-hidden="true" />
              永久免费云服务器 · 每月 10TB 流量
            </span>
            <h1 className="a3-h1">
              白嫖永久云服务器，
              <br />
              <em>每月 10TB 流量搭备用网。</em>
            </h1>
            <p className="a3-lead">
              Oracle Cloud（甲骨文云）提供业内罕见的<strong>永久免费（Always Free）</strong>云主机：审核通过就能拿 2 台 1 核 1G + 2 核 12G ARM 主机和每月 10TB 流量——搭成自己的专属备用线路看 4K YouTube 或和一两位亲友轻度共用都游刃有余。
            </p>
            <div className="a3-actions">
              <a
                className="a3-btn a3-btn-primary"
                href="https://www.oracle.com/cloud/free/"
                target="_blank"
                rel="noopener noreferrer"
              >
                去 Oracle 官方免费注册 ↗
              </a>
              <a className="a3-btn a3-btn-dark" href="#oracle-steps">看 5 步完整开通教程 ↓</a>
              <a className="a3-btn a3-btn-ghost" href="#payg-rules">PAYG 预授权与防扣费</a>
            </div>
          </div>

          {/* Illustrated Always-Free Quota & Flow Showcase Card */}
          <aside className="a3-card" style={{ padding: 22, display: "grid", gap: 14 }} aria-label="甲骨文永久免费套餐核心额度总览">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <span className="a3-pill a3-pill-ok"><i aria-hidden="true" />Always Free 永久免费上限</span>
              <span style={{ fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>2026-12 已核对官方政策</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }} className="tabular">
              <div style={{ padding: "13px 14px", borderRadius: 12, background: "var(--accent-soft)", border: "1px solid rgba(5, 150, 105, 0.22)" }}>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--accent)", fontWeight: 750 }}>每月免费出站流量</small>
                <strong style={{ fontSize: 24, fontWeight: 850, color: "var(--accent)" }}>10 TB</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>看 4K YouTube 无压力</small>
              </div>
              <div style={{ padding: "13px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)", fontWeight: 700 }}>ARM 稳妥免费额度</small>
                <strong style={{ fontSize: 20, fontWeight: 850 }}>2核 12G</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>1,500 OCPU 小时/月（2026 最新）</small>
              </div>
              <div style={{ padding: "13px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)", fontWeight: 700 }}>AMD 随开随有主机</small>
                <strong style={{ fontSize: 18, fontWeight: 850 }}>2 台 · 1核 1G</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>E2.1.Micro 注册即可申请</small>
              </div>
              <div style={{ padding: "13px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)", fontWeight: 700 }}>免费块存储总量</small>
                <strong style={{ fontSize: 18, fontWeight: 850 }}>200 GB 硬盘</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>跨实例共享免费总额</small>
              </div>
            </div>

            <div style={{ padding: "11px 14px", borderRadius: 12, background: "var(--sky-soft)", fontSize: 12.5, lineHeight: 1.6, color: "var(--ink-2)" }}>
              <strong style={{ color: "var(--ink)" }}>开通门槛一句话：</strong>国内纯净家庭网络 + 本人真实双币 Visa / Mastercard 信用卡即可尝试开通，无需买海外手机号。
            </div>
          </aside>
        </section>

        {/* Section 01: Why it's genuinely attractive */}
        <section className="a3-section" id="why-oracle">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">01 / 为什么大家都在折腾它</span>
              <h2>免费给到这个配置，确实香在哪里？</h2>
            </div>
            <p>如果你只想花几分钟买完即用，直接选 <Link href="/nodes" prefetch={false} style={{ color: "var(--accent)", fontWeight: 700, textDecoration: "underline" }}>机场与客户端</Link> 更省心；但如果你愿意花半小时自己动手，甲骨文免费云的长期性价比几乎没有对手。</p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
            {highlights.map((item) => (
              <article className="a3-card" key={item.title} style={{ padding: 22, display: "grid", gap: 10 }}>
                <span className="a3-pill a3-pill-ok" style={{ width: "fit-content" }}>{item.tag}</span>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, lineHeight: 1.35 }}>{item.title}</h3>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.7, color: "var(--ink-2)" }}>{item.desc}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Visual Blueprint Diagram: Registration -> Server -> WireGuard */}
        <section className="a3-section" aria-label="从注册到连上专属网络流程图解">
          <div className="a3-card" style={{ padding: 22, display: "grid", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <strong style={{ fontSize: 17 }}>一张图看懂整套开通与搭建路径</strong>
              <span className="a3-pill a3-pill-muted">全程只走官方通道 · 零月租红线清晰</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 10 }}>
              {[
                { n: "01", t: "国内宽带 + 双币卡", d: "关闭代理直连注册，预授权 $1–2 验卡后自动退" },
                { n: "02", t: "选主区域 & 开小鸡", d: "先开 2 台 1核1G 练手，再开 ARM 2核12G" },
                { n: "03", t: "可选升级 PAYG", d: "预授权 $100 会退还，必设 $1 预算告警防超额" },
                { n: "04", t: "部署 WireGuard", d: "仅开放 SSH + 单一 UDP 端口，手机电脑扫码连" },
                { n: "05", t: "测速验成果", d: "连上后去本站测速页验证速度与延迟" },
              ].map((node) => (
                <div key={node.n} style={{ padding: "14px 14px", borderRadius: 14, background: "var(--bg-subtle)", border: "1px solid var(--border)", display: "grid", gap: 5 }}>
                  <span className="a3-pill a3-pill-info tabular" style={{ width: "fit-content", fontSize: 11 }}>STEP {node.n}</span>
                  <strong style={{ fontSize: 14.5 }}>{node.t}</strong>
                  <small style={{ fontSize: 12, lineHeight: 1.55, color: "var(--ink-2)" }}>{node.d}</small>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 02: Full 5-Step Walkthrough */}
        <section className="a3-section" id="oracle-steps">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">02 / 2026 完整开通与防坑实操</span>
              <h2>照着这五步走，把免费服务器稳稳拿下来</h2>
            </div>
            <p>厂家策略和热门区空位会动态变化，我们定期核对 Oracle 官方 Always Free 文档；页面内规则如有变动会第一时间同步更新。</p>
          </div>

          <div style={{ display: "grid", gap: 16 }}>
            {steps.map((item) => (
              <article className="a3-card" key={item.step} style={{ padding: 24, display: "grid", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span className="a3-pill a3-pill-ok tabular">第 {item.step} 步</span>
                  <span className="a3-pill a3-pill-muted">{item.badge}</span>
                  <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{item.title}</h3>
                </div>
                <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 8, fontSize: 14.5, lineHeight: 1.74, color: "var(--ink-2)" }}>
                  {item.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        {/* Section 03: PAYG Guardrails & Idle Reclaim Rules */}
        <section className="a3-section" id="payg-rules">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">03 / 官方回收机制与 0 元防扣费铁律</span>
              <h2>记住这两条红线，长期稳用不翻车</h2>
            </div>
            <p>Oracle 免费账户与升级 PAYG 后的规则差别很大，动手前花 30 秒看清对比。</p>
          </div>

          <div className="a3-grid-2">
            <article className="a3-card" style={{ padding: 22, display: "grid", gap: 10 }}>
              <span className="a3-pill a3-pill-warn" style={{ width: "fit-content" }}>免费账号（未升级 PAYG）</span>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>7 天闲置自动回收规则</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.72, color: "var(--ink-2)" }}>
                按 Oracle 官方文档：如果一台免费机在<strong>连续 7 天内</strong>，CPU 利用率 95 分位 &lt; 20%、网络利用率 &lt; 20%，且（针对 A1 ARM 机型）内存利用率 &lt; 20%，官方有权判定为闲置实例并自动停机回收。
              </p>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-3)" }}>
                应对建议：把机器真正用起来（如日常备用网络、轻量网站或正常服务），不推荐跑消耗算力的假死循环保活脚本。
              </p>
            </article>

            <article className="a3-card" style={{ padding: 22, display: "grid", gap: 10 }}>
              <span className="a3-pill a3-pill-ok" style={{ width: "fit-content" }}>升级 PAYG（按量付费）</span>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>免闲置回收 · 不超限永远 0 元</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.72, color: "var(--ink-2)" }}>
                升级时仅临时预授权约 <strong>$100 美元</strong>验资并会自动退还；升级后不受 7 天闲置回收影响，且热门区 ARM 开机更稳。按 2026 年最新 Always Free 文档口径，请把资源严格控制在 <strong>2 台 AMD + 2 核 12G ARM（1,500 OCPU 小时/月）+ 200GB 硬盘 + 10TB 流量</strong>以内（网上旧教程写的 4 核 24G 已有超额扣费风险，不建议冒险拉满）。
              </p>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-3)" }}>
                务必在控制台 <code>Cost Management → Budgets</code> 设好 $1 邮件告警，做到心里完全有底。
              </p>
            </article>
          </div>

          <div className="a3-callout" style={{ marginTop: 16 }}>
            <strong>官方政策实时核对入口</strong>
            <p>
              甲骨文云的免费规则与可用地区会随官方策略调整，如遇细则变动请以{" "}
              <a
                href="https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "var(--accent)", fontWeight: 700, textDecoration: "underline" }}
              >
                Oracle 官方 Always Free 文档 ↗
              </a>{" "}
              为准；连上自建节点后，可直接去{" "}
              <Link href="/speedtest" prefetch={false} style={{ color: "var(--accent)", fontWeight: 700, textDecoration: "underline" }}>
                线路测速工作台 →
              </Link>{" "}
              测试实时速度与延迟。
            </p>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
