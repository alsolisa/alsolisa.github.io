import Link from "next/link";
import { PageShell } from "../components/SiteChrome";

export const metadata = {
  title: "永久免费云服务器｜Oracle Always Free 官方额度、防扣费与安全加固指南",
  description: "2026 最新 Oracle Cloud Always Free 永久免费云服务器客观科普：2 台 1 核 1G AMD + 2 核 12G ARM（每月 1,500 OCPU 小时）+ 200GB 硬盘 + 每月 10TB 流量，含合规注册避坑、PAYG 100 美元预授权说明、预算告警与 Linux 基础安全加固。",
  alternates: { canonical: `${""}/oracle/` },
};

const highlights = [
  {
    tag: "免费额度透明",
    title: "每月 10 TB 免费出站流量，适合个人项目与学习",
    desc: "对于个人博客、静态站点、轻量 API 服务、自动化定时脚本或 Linux 学习环境而言，Always Free 额度足以支撑绝大多数低流量场景。",
  },
  {
    tag: "基础 AMD 机型",
    title: "2 台 AMD 1 核 1G 小主机，适合入门练手",
    desc: "审核通过后可申请 2 台 VM.Standard.E2.1.Micro（1 核 1G），适合学习 SSH、Nginx、定时任务、监控探针或部署个人小站。",
  },
  {
    tag: "高性价比 ARM",
    title: "2 核 12G ARM 云主机 + 200 GB 免费硬盘",
    desc: "按 Oracle 2026 最新 Always Free 官方文档，VM.Standard.A1.Flex 免费额度为每月 1,500 OCPU 小时与 9,000 GB 小时（7×24 全月稳妥折合 2 核 12G，可拆 1 核 6G × 2 台），不超限即可长期 0 元。",
  },
];

const steps = [
  {
    step: "01",
    badge: "如实填写真实资料",
    title: "注册前准备：资料越真实，审核越顺畅",
    points: [
      "网络环境：使用干净的常用家庭宽带或手机 5G 网络直接访问官方注册页，避免使用共享机房 IP 触发风控拦截。",
      "银行卡要求：准备本人名下真实双币 / 全币种实体信用卡（Visa / Mastercard），不支持虚拟卡或一次性预付卡；验卡时会触发约 1–2 美元临时预授权，几天内自动冲正退回。",
      "账号信息：邮箱优先用常用 Gmail / Outlook，支持国内 +86 手机号接收验证；客户类型选 Individual（个人），姓名拼音和账单地址尽量与银行卡保持一致。",
    ],
  },
  {
    step: "02",
    badge: "选定后终身不可改",
    title: "挑选 Home Region（主区域），兼顾延迟与可用性",
    points: [
      "统一从下方 Oracle Cloud Free Tier 官方入口注册，绝不点击来源不明的第三方控制台链接。",
      "热门区域免费 ARM 容量经常紧张；若用于学习 Linux 或部署异步任务，冷门区域开机成功率往往更高。",
      "如提交时弹出「Error processing transaction」，切忌原地反复狂点重试——建议隔一段时间核对资料与账单地址后再试。",
    ],
  },
  {
    step: "03",
    badge: "认准 Always Free Eligible",
    title: "创建免费服务器：牢记 SSH 密钥安全",
    points: [
      "进入控制台 Compute → Instances → Create Instance，务必确认页面明确标注「Always Free Eligible」后再创建。",
      "新手推荐先开 1–2 台 AMD VM.Standard.E2.1.Micro（1 核 1G）熟悉 Linux 基础操作；再按需申请 ARM VM.Standard.A1.Flex（控制在 2 OCPU、12GB 内存以内）。",
      "在「Add SSH keys」生成并妥善保存私钥文件到本地——私钥等同于服务器钥匙，绝不上传至公开仓库或对外截图。",
      "若提示 Out of host capacity（宿主机暂时无空位），可切换同主区域其他可用域（AD）错峰再试，切勿运行高频刷接口脚本以免违规封号。",
    ],
  },
  {
    step: "04",
    badge: "预授权 $100 会退还",
    title: "理解升级 PAYG（按量付费）的预授权与防扣费红线",
    points: [
      "升级 Pay As You Go 并非开始收月租：提交时银行卡会被发起一笔约 100 美元（或等值当地货币）的临时预授权验资，通过后自动冲正退还。",
      "升级后资源池优先级更高，且豁免官方「7 天闲置回收」规则，但一旦超额就会按量计费。",
      "【必做防扣费红线】升级后第一时间进 Cost Management → Budgets 创建一个每月 $1 预算邮件告警，并严格守住 2026 最新免费线：AMD ≤ 2 台、ARM 总计 ≤ 2 核 12G（1,500 OCPU 小时 / 9,000 GB 小时）、总硬盘 ≤ 200GB、出站流量 ≤ 10TB/月。",
    ],
  },
  {
    step: "05",
    badge: "最小权限 · 合规用途",
    title: "Linux 基础安全加固与合规部署建议",
    points: [
      "登录后先更新系统补丁、禁用密码 SSH 登录（仅保留密钥认证），并按需启用防火墙与自动安全更新。",
      "在 Oracle 控制台安全列表（Security List）中遵循最小权限原则：只开放业务确实需要的端口（如部署个人网站时的 80/443），避免暴露数据库端口到公网。",
      "推荐合规用途：学习 Linux 命令行、部署个人博客/静态网站、Docker 容器实验、备份与监控学习脚本等；切勿运行来历不明的一键脚本。",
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
              免费云工具科普 · 合规学习与部署
            </span>
            <h1 className="a3-h1">
              Oracle 永久免费云服务器，
              <br />
              <em>适合学习 Linux 与跑个人项目。</em>
            </h1>
            <p className="a3-lead">
              Oracle Cloud（甲骨文云）提供业内罕见的<strong>永久免费（Always Free）</strong>云主机资源：2 台 1 核 1G AMD + 2 核 12G ARM（按 2026 官方月度工时折算）+ 每月 10TB 出站流量。本页仅介绍官方免费额度、防扣费红线与基础安全加固，<strong>不提供任何代理或违规教程</strong>。
            </p>
            <div className="a3-actions">
              <a
                className="a3-btn a3-btn-primary"
                href="https://www.oracle.com/cloud/free/"
                target="_blank"
                rel="noopener noreferrer"
              >
                去 Oracle 官方免费了解 ↗
              </a>
              <a className="a3-btn a3-btn-dark" href="#oracle-steps">看 5 步合规开通与加固 ↓</a>
              <a className="a3-btn a3-btn-ghost" href="#payg-rules">PAYG 防扣费红线</a>
            </div>
          </div>

          <aside className="a3-card" style={{ padding: 22, display: "grid", gap: 14 }} aria-label="甲骨文永久免费套餐核心额度总览">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <span className="a3-pill a3-pill-ok"><i aria-hidden="true" />Always Free 永久免费上限</span>
              <span style={{ fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>2026-12 已核对官方政策</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }} className="tabular">
              <div style={{ padding: "13px 14px", borderRadius: 12, background: "var(--accent-soft)", border: "1px solid rgba(5, 150, 105, 0.22)" }}>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--accent)", fontWeight: 750 }}>每月免费出站流量</small>
                <strong style={{ fontSize: 24, fontWeight: 850, color: "var(--accent)" }}>10 TB</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>静态站/博客/学习充裕</small>
              </div>
              <div style={{ padding: "13px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)", fontWeight: 700 }}>ARM 稳妥免费额度</small>
                <strong style={{ fontSize: 20, fontWeight: 850 }}>2核 12G</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>1,500 OCPU 小时/月（2026 最新）</small>
              </div>
              <div style={{ padding: "13px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)", fontWeight: 700 }}>AMD 入门练手主机</small>
                <strong style={{ fontSize: 18, fontWeight: 850 }}>2 台 · 1核 1G</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>E2.1.Micro 官方免费档</small>
              </div>
              <div style={{ padding: "13px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)", fontWeight: 700 }}>免费块存储总量</small>
                <strong style={{ fontSize: 18, fontWeight: 850 }}>200 GB 硬盘</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>跨实例共享免费总额</small>
              </div>
            </div>

            <div style={{ padding: "11px 14px", borderRadius: 12, background: "var(--sky-soft)", fontSize: 12.5, lineHeight: 1.6, color: "var(--ink-2)" }}>
              <strong style={{ color: "var(--ink)" }}>合规声明：</strong>本页仅客观介绍免费云工具与基础安全加固，具体用途请严格遵守所在地区法律法规与云厂商服务条款。
            </div>
          </aside>
        </section>

        <section className="a3-section" id="why-oracle">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">01 / 作为免费云工具好在哪里</span>
              <h2>配置透明、适合个人长期学习与实验</h2>
            </div>
            <p>如果你只是想对比大模型强弱，可直接去看 <Link href="/benchmarks" prefetch={false} style={{ color: "var(--accent)", fontWeight: 700, textDecoration: "underline" }}>AI 模型排行榜</Link>；如果需要一台零月租 Linux 主机练手，这份额度非常实用。</p>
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

        <section className="a3-section" aria-label="从开通到基础安全加固流程">
          <div className="a3-card" style={{ padding: 22, display: "grid", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <strong style={{ fontSize: 17 }}>一张图看懂合规开通与安全使用路径</strong>
              <span className="a3-pill a3-pill-muted">全程走官方通道 · 零月租红线清晰</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 10 }}>
              {[
                { n: "01", t: "准备真实资料与卡片", d: "常用网络直连注册，预授权 $1–2 验卡后自动退" },
                { n: "02", t: "选主区域 & 开小主机", d: "先开 2 台 1核1G 练手，再按需开 ARM 2核12G" },
                { n: "03", t: "按需升级 PAYG", d: "预授权 $100 会退还，必设 $1 预算告警防超额" },
                { n: "04", t: "做好基础安全加固", d: "仅用 SSH 密钥登录，收紧防火墙开放端口" },
                { n: "05", t: "部署合规个人项目", d: "静态博客、Linux 学习、数据库与定时脚本" },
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

        <section className="a3-section" id="oracle-steps">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">02 / 2026 合规开通与加固实操</span>
              <h2>照着这五步走，把免费服务器稳稳管好</h2>
            </div>
            <p>厂家免费规则会动态调整，请以 Oracle 官方最新文档为准；本站规则变动时会同步更新。</p>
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

        <section className="a3-section" id="payg-rules">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">03 / 官方回收机制与 0 元防扣费铁律</span>
              <h2>记住这两条红线，长期稳用不翻车</h2>
            </div>
            <p>免费账户与升级 PAYG 后的规则差别很大，动手前花 30 秒看清对比。</p>
          </div>

          <div className="a3-grid-2">
            <article className="a3-card" style={{ padding: 22, display: "grid", gap: 10 }}>
              <span className="a3-pill a3-pill-warn" style={{ width: "fit-content" }}>免费账号（未升级 PAYG）</span>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>7 天闲置自动回收规则</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.72, color: "var(--ink-2)" }}>
                按 Oracle 官方文档：如果一台免费机在<strong>连续 7 天内</strong>，CPU 利用率 95 分位 &lt; 20%、网络利用率 &lt; 20%，且（针对 A1 ARM 机型）内存利用率 &lt; 20%，官方有权判定为闲置实例并自动停机回收。
              </p>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-3)" }}>
                应对建议：把机器用于真实的学习或个人项目，不要跑无意义的占算力保活脚本。
              </p>
            </article>

            <article className="a3-card" style={{ padding: 22, display: "grid", gap: 10 }}>
              <span className="a3-pill a3-pill-ok" style={{ width: "fit-content" }}>升级 PAYG（按量付费）</span>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>免闲置回收 · 不超限永远 0 元</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.72, color: "var(--ink-2)" }}>
                升级时仅临时预授权约 <strong>$100 美元</strong>验资并会自动退还；升级后不受 7 天闲置回收影响，但超额会扣费。请严格控制在 <strong>2 台 AMD + 2 核 12G ARM（1,500 OCPU 小时/月）+ 200GB 硬盘 + 10TB 流量</strong>以内（网上旧教程写的 4 核 24G 已有超额扣费风险，请勿照搬）。
              </p>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-3)" }}>
                务必在控制台 <code>Cost Management → Budgets</code> 设好 $1 邮件告警。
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
              为准。本站仅介绍免费云主机这一工具本身及防扣费安全常识，不提供任何代理配置指导；请依法合规使用。
            </p>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
