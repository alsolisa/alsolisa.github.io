import { PageShell } from "../components/SiteChrome";

export const metadata = {
  title: "隐私说明｜最少收集与匿名统计边界",
  description: "数字工具指南的数据收集边界、本地功能说明、匿名访问统计口径、第三方链接与用户安全提醒。",
  alternates: { canonical: `${process.env.GITHUB_PAGES === "true" ? "/digital-tools-guide" : ""}/privacy/` },
};

export default function PrivacyPage() {
  return (
    <PageShell>
      <div className="a3-wrap">
        <section className="a3-hero">
          <span className="a3-kicker">
            <span className="a3-kicker-dot" aria-hidden="true" />
            隐私说明 · 最少收集原则
          </span>
          <h1 className="a3-h1">
            你不需要把账号和密码，
            <br />
            <em>交给这个网站。</em>
          </h1>
          <p className="a3-lead">
            数字工具指南是公开的中文工具与教程网站，当前不提供账号注册、代收款或代操作功能。浏览本站不需要提交邮箱密码、短信验证码、订阅链接或银行卡信息。
          </p>
        </section>

        <section className="a3-section">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">01 / 绝不收集</span>
              <h2>本站不会向你索取这些信息</h2>
            </div>
          </div>
          <div className="a3-grid-2">
            <article className="a3-card" style={{ padding: 22, display: "grid", gap: 8 }}>
              <span className="a3-pill a3-pill-alert" style={{ width: "fit-content" }}>绝不收集</span>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>账号密码与代理订阅</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "var(--ink-2)" }}>
                绝不收集你的邮箱密码、短信验证码、二次验证备份码、API 密钥、代理订阅链接、浏览器 Cookie 或第三方登录状态。
              </p>
            </article>
            <article className="a3-card" style={{ padding: 22, display: "grid", gap: 8 }}>
              <span className="a3-pill a3-pill-alert" style={{ width: "fit-content" }}>绝不收集</span>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>银行卡号与证件信息</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "var(--ink-2)" }}>
                本站不保存银行卡号、安全码、支付账号或身份证件；所有外部购买与支付行为均在对应官方网站或持牌收银台完成。
              </p>
            </article>
          </div>
        </section>

        <section className="a3-section">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">02 / 本地存储与匿名统计边界</span>
              <h2>浏览器本地数据与站点访问统计口径</h2>
            </div>
          </div>
          <div className="a3-grid-2">
            <article className="a3-card" style={{ padding: 22, display: "grid", gap: 8 }}>
              <span className="a3-pill a3-pill-ok" style={{ width: "fit-content" }}>仅存本机浏览器</span>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>测速历史、节点备注与教程清单</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "var(--ink-2)" }}>
                你在「线路测速」里填写的节点名称与测速记录、在教程里勾选的清单进度，默认只保存在你当前设备的浏览器本地存储中，可随时一键清空，本站不自动上传。
              </p>
            </article>
            <article className="a3-card" style={{ padding: 22, display: "grid", gap: 8 }}>
              <span className="a3-pill a3-pill-info" style={{ width: "fit-content" }}>匿名估算 · 仅管理员可见</span>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>站点改进所需的匿名统计</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "var(--ink-2)" }}>
                启用独立服务端托管后，本站可能仅收集不含个人身份信息的匿名访问事件（页面路径、前台有效停留、来源域名与外链点击），采用每日轮换匿名标识去重，<strong>不收集精确位置、不做跨站追踪、不采集隐蔽设备指纹</strong>；统计数据仅限完成认证的管理员用于优化内容，绝不公开展示，且统计服务异常绝不影响你正常浏览本站。
              </p>
            </article>
          </div>
        </section>

        <section className="a3-section">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">03 / 安全自保提醒</span>
              <h2>使用海外工具时，务必保护好这 4 件事</h2>
            </div>
          </div>
          <div className="a3-card" style={{ padding: 24 }}>
            <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 10, fontSize: 14, lineHeight: 1.7, color: "var(--ink-2)" }}>
              <li>不要在公开截图里暴露自己的邮箱、订单号、完整订阅地址或二维码。</li>
              <li>不要把账号密码、短信验证码或二步验证备份码交给任何陌生客服或代充卖家。</li>
              <li>共享账号内切勿存放公司机密、个人证件照、私人财务信息或重要聊天记录。</li>
              <li>跳转外部官网、应用商店或第三方平台后适用对应站点条款，付款前请仔细核对域名、总价与售后说明。</li>
            </ul>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
