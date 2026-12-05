import Link from "next/link";
import { PageShell } from "../components/SiteChrome";
import SpeedtestClient from "../components/SpeedtestClient";
import { EditorialSceneArt } from "../components/EditorialSceneArt";

export const metadata = {
  title: "当前线路测速",
  description: "在网页内直接测试当前网络的下载速度、上传速度、延迟与抖动，支持自填节点备注并在本机浏览器保存历史对比。",
  alternates: { canonical: `${process.env.GITHUB_PAGES === "true" ? "/digital-tools-guide" : ""}/speedtest/` },
};

export default function SpeedtestPage() {
  return (
    <PageShell>
      <div className="a3-wrap">
        <section className="a3-hero-split">
          <div>
            <span className="a3-kicker">
              <span className="a3-kicker-dot" aria-hidden="true" />
              当前线路测速 · Cloudflare 官方模块
            </span>
            <h1 className="a3-h1">
              点一下就能测，
              <br />
              <em>顺便把数字讲明白。</em>
            </h1>
            <p className="a3-lead">
              直接测你这台设备眼前的网络表现：开着代理测当前节点速度，关掉代理再测一次当对照。单次结果只作当下参考，历史记录只保存在你自己的浏览器里。
            </p>
            <div className="a3-actions">
              <a className="a3-btn a3-btn-primary" href="#speedtest-panel">立即开始测速 ↓</a>
              <Link className="a3-btn a3-btn-ghost" href="/nodes" prefetch={false}>还没连上？先看客户端 →</Link>
            </div>
          </div>

          <EditorialSceneArt
            kind="speedtest"
            caption="站内集成官方 @cloudflare/speedtest 引擎，无需跳转也能测完看懂"
          />
        </section>

        <section className="a3-section" id="speedtest-panel">
          <SpeedtestClient />
        </section>

        <section className="a3-section">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">第三方交叉对照 · 先看区别再选</span>
              <h2>这三个测速工具各测什么？该选哪一个？</h2>
            </div>
            <p>不同测速网站的测法和服务器不一样，结果往往会差一截。先按你的目的挑对工具，比盲目反复测更有用。</p>
          </div>

          {/* Plain-Chinese Quick Comparison Matrix */}
          <div className="a3-card" style={{ padding: 20, marginBottom: 18 }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 14 }}>
              <strong style={{ fontSize: 16 }}>一句话分清怎么选</strong>
              <span className="a3-pill a3-pill-muted">测速结果互相不冲突，侧重点不同</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              <div style={{ padding: 14, borderRadius: 14, background: "var(--bg-subtle)", border: "1px solid var(--border)", display: "grid", gap: 6 }}>
                <span className="a3-pill a3-pill-ok" style={{ width: "fit-content" }}>① 本站内置测速（上方）</span>
                <strong style={{ fontSize: 14.5 }}>最快上手 · 多节点横向对比</strong>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "var(--ink-2)" }}>
                  不用跳转、自动存本机记录，适合刚连上节点或切换不同地区时，顺手记备注对比快慢。
                </p>
              </div>
              <div style={{ padding: 14, borderRadius: 14, background: "var(--bg-subtle)", border: "1px solid var(--border)", display: "grid", gap: 6 }}>
                <span className="a3-pill a3-pill-info" style={{ width: "fit-content" }}>② Speedtest by Ookla</span>
                <strong style={{ fontSize: 14.5 }}>多线程压满 · 测极限峰值带宽</strong>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "var(--ink-2)" }}>
                  用多条并发连接同时跑满整条线路，还能手选东京、新加坡、洛杉矶等指定城市节点。
                </p>
              </div>
              <div style={{ padding: 14, borderRadius: 14, background: "var(--bg-subtle)", border: "1px solid var(--border)", display: "grid", gap: 6 }}>
                <span className="a3-pill a3-pill-muted" style={{ width: "fit-content" }}>③ Cloudflare Speed 原站</span>
                <strong style={{ fontSize: 14.5 }}>深度体检 · 查丢包与负载延迟</strong>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "var(--ink-2)" }}>
                  测速看着不慢但看视频转圈、打语音卡顿时，用它查丢包率和跑满带宽时的延迟飙升。
                </p>
              </div>
            </div>
          </div>

          {/* Two Symmetrical Deep-Dive Platform Cards (No orphan card gap!) */}
          <div className="a3-grid-2">
            <article className="a3-card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <span className="a3-pill a3-pill-ok">多线程峰值 · 可手动挑城市</span>
                <span style={{ fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>全球节点最多</span>
              </div>
              <h3 style={{ margin: 0, fontSize: 22, fontWeight: 850 }}>Speedtest by Ookla</h3>
              <dl style={{ margin: 0, display: "grid", gap: 9, fontSize: 13.5, lineHeight: 1.65, color: "var(--ink-2)" }}>
                <div style={{ padding: "10px 12px", borderRadius: 12, background: "var(--bg-subtle)" }}>
                  <dt style={{ fontSize: 12, fontWeight: 750, color: "var(--ink-3)", marginBottom: 2 }}>它到底测什么？</dt>
                  <dd style={{ margin: 0, color: "var(--ink)" }}>默认采用<strong>多线程并发测速</strong>，能把 500M / 1000M / 2000M 高带宽线路尽量压满，测出这条线路的<strong>理论最高吞吐上限</strong>。</dd>
                </div>
                <div><strong style={{ color: "var(--ink)" }}>最大区别：</strong>可以手动点「更改服务器」，精准指定香港、日本、新加坡、美西等城市运营商节点，测你去目标地区的实际带宽。</div>
                <div><strong style={{ color: "var(--ink)" }}>什么时候用：</strong>想看机场或宽带极限速度能冲到多少 Mbps，或者对比同一机场不同落地城市时，首选它。</div>
              </dl>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: "auto", paddingTop: 4 }}>
                <a
                  className="a3-btn a3-btn-primary a3-btn-sm"
                  href="https://www.speedtest.net/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  前往 Speedtest 官方测速 ↗
                </a>
                <a
                  className="a3-btn a3-btn-ghost a3-btn-sm"
                  href="https://www.speedtest.net/zh-Hans/result/19988099286"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  看一份标准报告示例 ↗
                </a>
              </div>
            </article>

            <article className="a3-card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <span className="a3-pill a3-pill-info">真实日常体感 · 深度查卡顿</span>
                <span style={{ fontSize: 12, color: "var(--ink-3)", fontWeight: 700 }}>与本站同源完整版</span>
              </div>
              <h3 style={{ margin: 0, fontSize: 22, fontWeight: 850 }}>Cloudflare Speed 原站</h3>
              <dl style={{ margin: 0, display: "grid", gap: 9, fontSize: 13.5, lineHeight: 1.65, color: "var(--ink-2)" }}>
                <div style={{ padding: "10px 12px", borderRadius: 12, background: "var(--bg-subtle)" }}>
                  <dt style={{ fontSize: 12, fontWeight: 750, color: "var(--ink-3)", marginBottom: 2 }}>它到底测什么？</dt>
                  <dd style={{ margin: 0, color: "var(--ink)" }}>按从小到大（100KB → 100MB）分包测试真实单连接表现，并额外给出<strong>丢包率（Packet Loss）</strong>、<strong>满载延迟</strong>以及视频/游戏/语音会议评级。</dd>
                </div>
                <div><strong style={{ color: "var(--ink)" }}>最大区别：</strong>不靠多线程堆高数字，专门测“平时真实刷网页、看 4K、开会议时稳不稳”，比 Speedtest 更能暴露隐蔽的抖动和丢包。</div>
                <div><strong style={{ color: "var(--ink)" }}>什么时候用：</strong>明明测出几百兆，但用起来却老卡顿、转圈、语音断流时，打开它一眼就能定位是不是丢包或延迟暴涨。</div>
              </dl>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: "auto", paddingTop: 4 }}>
                <a
                  className="a3-btn a3-btn-dark a3-btn-sm"
                  href="https://speed.cloudflare.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  打开 Cloudflare Speed 深度诊断 ↗
                </a>
              </div>
            </article>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
