import Link from "next/link";
import { PageShell } from "../components/SiteChrome";

export const metadata = {
  title: "Muse 助手与额度指南｜Meta Muse 实战案例、最新注册方案与 300 亿 Token 机制",
  description: "全面看懂 Meta Muse（Muse Wonder）云端 AI 智能体的真实玩法案例、2026 防锁区注册步骤，以及 48 小时 10 亿与 300 亿邀请码额度原理。",
  alternates: { canonical: `${process.env.GITHUB_PAGES === "true" ? "/digital-tools-guide" : ""}/muse/` },
};

const showcaseCases = [
  {
    tag: "关机也能跑 · 云端自动干活",
    title: "案例 01：自动翻网页抓竞品与视频数据，生成完整表格",
    prompt: "“帮我统计某类目下近期的热门 YouTube 视频，把标题规律、互动率和选题趋势整理成一张结构化表格。”",
    result: "Muse 自带独立云端浏览器，会自动打开网页、翻页抓取、清洗去重并在云端持续运行——哪怕你合上笔记本去睡觉，醒来直接收成品表格。",
  },
  {
    tag: "Active Memory · 跨周长期记忆",
    title: "案例 02：记住你工作习惯的长期个人副驾驶",
    prompt: "“记住我的项目背景、常用文风和调研模板，之后每周帮我按同一套标准推进新资料整理。”",
    result: "背靠 Meta 最新 Muse Wonder 大模型（AA 智力榜 50 分），支持跨天跨周的长期记忆，不用每次开新对话都重新粘贴一遍背景设定。",
  },
  {
    tag: "多步骤办公自动化",
    title: "案例 03：定时盯 AI 新模型、比价与筛优惠线索",
    prompt: "“定时帮我扫一遍关注清单里的新模型发布、降价公告和限时福利，把重复消息合并成几句中文要点。”",
    result: "把每天刷几十个频道和网页的机械劳动交给云端智能体，只把筛过的高价值结论推送到眼前（本站「今日情报」也是类似思路整理）。",
  },
];

const registerSteps = [
  {
    step: "01",
    badge: "最关键 · 避开锁区与候补",
    title: "准备纯净开放地区网络（美 / 加 / 新 / 日）",
    detail: "Muse 目前主要向美国、加拿大、新加坡、日本、墨西哥等地区开放。国内或非支持地区直接打开会被锁区或丢进候补名单（Waitlist）。建议切到纯净的美/加/新节点，并用独立干净的浏览器环境访问，避免用被刷烂的公开代理 IP。",
  },
  {
    step: "02",
    badge: "别乱点候补名单",
    title: "走官方正常入口创建账号，用常用海外邮箱",
    detail: "优先使用 Gmail / Outlook 等海外常用邮箱接收验证码，别用一次性临时邮箱（后期找回账号或收通知很麻烦）。确保在开放区环境下直接进入注册，不要误点进入 Waitlist 排队页。",
  },
  {
    step: "03",
    badge: "必须完成",
    title: "通过 18+ 年龄核验",
    detail: "按系统提示完成成年人年龄验证（常见方式包括关联已有的合规海外社交账号如 Instagram / Facebook，或按页面最新提供的官方验证方式完成）。",
  },
  {
    step: "04",
    badge: "黄金 48 小时 · 千万别错过",
    title: "进设置填邀请码，立刻领 10 亿免费 Token",
    detail: "账号注册成功后的 48 小时内（超时入口自动关闭！），打开 Muse 进入 Settings（设置）→ Redeem Token（兑换令牌），填入有效的邀请码并提交，你和邀请人双方都会立即到账 10 亿 Token 额度。",
  },
];

export default function MusePage() {
  return (
    <PageShell>
      <div className="a3-wrap">
        <section className="a3-hero-split">
          <div>
            <span className="a3-kicker">
              <span className="a3-kicker-dot" aria-hidden="true" />
              Meta Muse 云端智能体 · 案例 / 注册 / 300 亿额度真相
            </span>
            <h1 className="a3-h1">
              不只是陪聊天，
              <br />
              <em>更能替你在云端真正干活。</em>
            </h1>
            <p className="a3-lead">
              <strong>Meta Muse</strong>（底层搭载 AA 智力榜 50 分的 <strong>Muse Wonder</strong> 模型）自带云端独立浏览器与长期记忆——合上电脑它也能在后台帮你翻网页、抓数据、做调研。下面把精选实战案例、2026 最新防锁区注册方法，以及 10 亿 / 300 亿邀请额度的底层规则一次说透。
            </p>
            <div className="a3-actions">
              <a className="a3-btn a3-btn-primary" href="#muse-cases">先看震撼实战案例 ↓</a>
              <a className="a3-btn a3-btn-dark" href="#muse-register">最新防锁区注册</a>
              <a className="a3-btn a3-btn-ghost" href="#muse-quota">300 亿额度怎么来的？</a>
            </div>
          </div>

          {/* Real High-Impact Muse Overview Card */}
          <aside className="a3-card" style={{ padding: 22, display: "grid", gap: 14 }} aria-label="Meta Muse 核心能力与额度机制速览">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <span className="a3-pill a3-pill-ok"><i aria-hidden="true" />Muse Wonder · AA 智力榜 50 分</span>
              <span style={{ fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>2026-12 持续同步</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }} className="tabular">
              <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--accent-soft)", border: "1px solid rgba(5, 150, 105, 0.22)" }}>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--accent)", fontWeight: 750 }}>新号 48 小时福利</small>
                <strong style={{ fontSize: 20, fontWeight: 850, color: "var(--accent)" }}>+10 亿 Token</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>填邀请码双方各得</small>
              </div>
              <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)", fontWeight: 700 }}>300 亿额度上限原理</small>
                <strong style={{ fontSize: 20, fontWeight: 850 }}>30 位新用户</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>每新号限填 1 次 × 10 亿</small>
              </div>
              <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)", fontWeight: 700 }}>核心杀手锏</small>
                <strong style={{ fontSize: 15, fontWeight: 800 }}>自带云端浏览器</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>本地关机也能继续跑</small>
              </div>
              <div style={{ padding: "12px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-3)", fontWeight: 700 }}>开放地区提示</small>
                <strong style={{ fontSize: 15, fontWeight: 800 }}>美 / 加 / 新 / 日</strong>
                <small style={{ display: "block", fontSize: 11.5, color: "var(--ink-2)" }}>需纯净节点 + 18+ 验证</small>
              </div>
            </div>

            <div style={{ padding: "10px 13px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)", fontSize: 12.5, color: "var(--ink-2)" }}>
              想看 Muse Wonder 在全球大模型里的最新客观排名？直接去{" "}
              <Link href="/benchmarks" prefetch={false} style={{ color: "var(--accent)", fontWeight: 700, textDecoration: "underline" }}>
                AI 榜单实时柱状图 →
              </Link>
            </div>
          </aside>
        </section>

        {/* Section 01: Real Compelling Showcase Cases */}
        <section className="a3-section" id="muse-cases">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">01 / 它到底有多强 · 精选实战案例</span>
              <h2>为什么大家都在抢着注册和攒额度？看这三个用法就懂了</h2>
            </div>
            <p>普通聊天 AI 只能给你出主意，Muse 却能自己开云端浏览器把活干完。我们会持续收集并同步全网口碑最好的实用案例。</p>
          </div>

          <div style={{ display: "grid", gap: 16 }}>
            {showcaseCases.map((item) => (
              <article className="a3-card" key={item.title} style={{ padding: 24, display: "grid", gap: 10 }}>
                <span className="a3-pill a3-pill-ok" style={{ width: "fit-content" }}>{item.tag}</span>
                <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{item.title}</h3>
                <div style={{ padding: "10px 14px", borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)", fontSize: 13.5, color: "var(--ink)" }}>
                  <strong>示例指令：</strong>{item.prompt}
                </div>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.72, color: "var(--ink-2)" }}>
                  <strong style={{ color: "var(--ink)" }}>实际效果：</strong>{item.result}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Section 02: Latest Reliable Registration Method */}
        <section className="a3-section" id="muse-register">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">02 / 2026 最新防锁区注册方案</span>
              <h2>注册不了、老被丢进候补名单？按这四步避坑</h2>
            </div>
            <p>注册风控策略会随 Meta 放量节奏动态调整，遇到验证方式变化时我们会同步刷新这里的步骤。</p>
          </div>

          <div className="a3-grid-2">
            {registerSteps.map((s) => (
              <article className="a3-card" key={s.step} style={{ padding: 22, display: "grid", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span className="a3-pill a3-pill-info tabular">第 {s.step} 步</span>
                  <span className="a3-pill a3-pill-muted">{s.badge}</span>
                </div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{s.title}</h3>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.72, color: "var(--ink-2)" }}>{s.detail}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Section 03: Why 30 Billion Tokens Exists — Exact Invite Rule Math */}
        <section className="a3-section" id="muse-quota">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">03 / 300 亿 Token 额度底层原理</span>
              <h2>为什么会有“300 亿额度”？规则一眼算清</h2>
            </div>
            <p>把官方邀请规则看透，你就不会再被各种五花八门的广告词绕晕。</p>
          </div>

          {/* Visual 10B -> 300B Formula Card */}
          <div className="a3-card" style={{ padding: 22, marginBottom: 16, display: "grid", gap: 14 }}>
            <strong style={{ fontSize: 16.5 }}>邀请奖励机制拆解（严格绑定“新用户”资格）</strong>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }} className="tabular">
              <div style={{ padding: 14, borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>规则 1 · 单次限制</small>
                <strong style={{ display: "block", fontSize: 16, margin: "4px 0" }}>每号仅限填 1 次邀请码</strong>
                <span style={{ fontSize: 12.5, color: "var(--ink-2)" }}>注册后 48 小时内填写，填写双方各获 <strong>10 亿 Token</strong>。</span>
              </div>
              <div style={{ padding: 14, borderRadius: 12, background: "var(--bg-subtle)", border: "1px solid var(--border)" }}>
                <small style={{ display: "block", fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>规则 2 · 必须是新用户</small>
                <strong style={{ display: "block", fontSize: 16, margin: "4px 0" }}>老号互填无效</strong>
                <span style={{ fontSize: 12.5, color: "var(--ink-2)" }}>只有全新注册且未填过码的账号填你的码，你才能拿到 10 亿奖励。</span>
              </div>
              <div style={{ padding: 14, borderRadius: 12, background: "var(--accent-soft)", border: "1px solid rgba(5, 150, 105, 0.22)" }}>
                <small style={{ display: "block", fontSize: 12, color: "var(--accent)", fontWeight: 750 }}>规则 3 · 300 亿怎么算出来的</small>
                <strong style={{ display: "block", fontSize: 16, margin: "4px 0", color: "var(--accent)" }}>邀请 30 人 × 10 亿 = 300 亿</strong>
                <span style={{ fontSize: 12.5, color: "var(--ink-2)" }}>单靠自己很难拉齐 30 位全新海外用户，这就是市面上“邀请助力”服务的由来。</span>
              </div>
            </div>
          </div>

          <div className="a3-grid-2">
            <article className="a3-card" style={{ padding: 22, display: "grid", gap: 10 }}>
              <span className="a3-pill a3-pill-ok" style={{ width: "fit-content" }}>适合谁用</span>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>需要后台挂机跑调研、做整理的重度玩家</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.72, color: "var(--ink-2)" }}>
                刚注册的新手千万先在 48 小时内填一次邀请码白拿 10 亿 Token——对日常轻中度使用已经够跑很久了；如果你常需要让 AI 翻几十个网页做竞品表、长期记住工作模板，Muse 会非常顺手。
              </p>
            </article>

            <article className="a3-card" style={{ padding: 22, display: "grid", gap: 10 }}>
              <span className="a3-pill a3-pill-warn" style={{ width: "fit-content" }}>不适合谁 & 第三方助力边界</span>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>分清“邀请 30 人助力”与官方直充，绝不交密码</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.72, color: "var(--ink-2)" }}>
                如果你不想折腾海外节点和年龄核验，直接去「AI 共享订阅」选 ChatGPT/Claude 更省心。市面上大多数低价 300 亿额度本质上是第三方<strong>邀请 30 位新用户助力</strong>（通常只按邀请次数结算，不等于官方付费直充），到账数受官方活动风控影响。无论何时都<strong>绝不要把 Muse 账号密码或验证码交给任何人</strong>。
              </p>
            </article>
          </div>

          <div
            className="a3-card"
            style={{
              marginTop: 16,
              padding: 22,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              flexWrap: "wrap",
              background: "var(--bg-subtle)",
            }}
          >
            <div style={{ display: "grid", gap: 6, maxWidth: 740 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span className="a3-pill a3-pill-muted">阶段 1：仅公开产品指南 · 暂未开放收款</span>
                <span style={{ fontSize: 12, color: "var(--ink-3)" }}>官方规则核查日：2026-12-06</span>
              </div>
              <strong style={{ fontSize: 16 }}>关于本站 Muse 额度服务（核验筹备中）</strong>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.68, color: "var(--ink-2)" }}>
                在明确核实官方活动口径、独立源头转售与正式 API 授权、可验收交付物及售后退款责任之前，本站<strong>暂不开放任何收款或代充</strong>，绝不把第三方助力包装成官方直充，也绝不先收钱再研究怎么交付。
              </p>
            </div>
            <button
              type="button"
              disabled
              className="a3-btn a3-btn-ghost"
              style={{ opacity: 0.65, cursor: "not-allowed", whiteSpace: "nowrap" }}
              aria-disabled="true"
            >
              自助下单暂未开放
            </button>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
