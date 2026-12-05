import autoSync from "../../data/auto-sync.json";
import { PageShell } from "../components/SiteChrome";
import StructuredData from "../components/StructuredData";
import { AaLeaderboardChart, DualLeaderboardPanels, type AaRow } from "../components/DualLeaderboardView";
import type { SyncState } from "../../data/upgrade-contracts";

type LeaderboardSnapshot = {
  source: string;
  url: string;
  state: SyncState;
  checkedAt: string;
  lastSuccessfulAt?: string;
  methodologyVersion?: string;
  rows: AaRow[];
};

const artificialAnalysis = (autoSync as { artificialAnalysisLeaderboard?: LeaderboardSnapshot }).artificialAnalysisLeaderboard;
const arenaMeta = (autoSync.benchmarks || []).find((item) => item.source === "Arena");
const basePath = process.env.GITHUB_PAGES === "true" ? "/digital-tools-guide" : "";
const publicSiteUrl = process.env.GITHUB_PAGES === "true" ? "https://alsolisa.github.io/digital-tools-guide" : "http://localhost:3000";

export const metadata = {
  title: "AI 模型排行榜｜Artificial Analysis 与 Arena 实时对比",
  description: "首屏直接查看每 6 小时自动同步重绘的 Artificial Analysis 30 模型彩色柱状图，并讲清 AA 榜与 Arena 盲测榜的区别、优势与选择指南。",
  alternates: { canonical: `${basePath}/benchmarks/` },
};

export default function BenchmarksPage() {
  const aaRows = artificialAnalysis?.rows || [];
  const aaState: SyncState = artificialAnalysis?.state || "pending";
  const snapshotTime = artificialAnalysis?.lastSuccessfulAt || artificialAnalysis?.checkedAt || null;
  const aaMethod = artificialAnalysis?.methodologyVersion || "Intelligence Index v5.0.2";

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "AI 模型排行榜中文观察窗",
    description: "Artificial Analysis 与 Arena 两大公开 AI 排行榜的实时柱状图、区别解读与明细对比。",
    url: `${publicSiteUrl}/benchmarks/`,
    dateModified: snapshotTime || autoSync.checkedAt,
    isBasedOn: ["https://arena.ai/leaderboard", "https://artificialanalysis.ai/leaderboards/models"],
  };

  return (
    <PageShell>
      <StructuredData data={structuredData} />
      <div className="a3-wrap">
        {/* Hero: Punchy Title Strip + Live Auto-Tracked 30-Model AA Chart Immediately Above the Fold */}
        <section style={{ padding: "26px 0 8px", display: "grid", gap: 20 }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "14px 24px" }}>
            <div style={{ maxWidth: "66ch" }}>
              <span className="a3-kicker">
                <span className="a3-kicker-dot" aria-hidden="true" />
                AI 排行榜 · 每 6 小时自动追踪
              </span>
              <h1 className="a3-h1" style={{ margin: "12px 0 8px", fontSize: "clamp(28px, 3.8vw, 44px)" }}>
                AI 大模型排行榜，<em>直接看最新实力。</em>
              </h1>
              <p className="a3-lead" style={{ margin: 0, maxWidth: "62ch" }}>
                进页先看每 6 小时自动同步的 30 款主力模型智力排行；下方紧接着讲清 <strong>Artificial Analysis</strong> 和 <strong>Arena</strong> 两个榜的区别，帮你挑对该查哪一个。
              </p>
            </div>

            <div className="a3-actions" style={{ marginTop: 0 }}>
              <a className="a3-btn a3-btn-ghost a3-btn-sm" href="#how-to-choose">先看两榜区别 ↓</a>
              <a className="a3-btn a3-btn-ghost a3-btn-sm" href="#board-details">看明细对比 ↓</a>
              <a className="a3-btn a3-btn-primary a3-btn-sm" href="https://arena.ai/leaderboard" target="_blank" rel="noopener noreferrer">Arena 盲测原榜 ↗</a>
            </div>
          </div>

          <AaLeaderboardChart
            aaRows={aaRows}
            aaState={aaState}
            aaUpdatedAt={snapshotTime}
            aaMethod={aaMethod}
          />
        </section>

        {/* Section 01: Clear Plain-Chinese Comparison of Both Leaderboards */}
        <section className="a3-section" id="how-to-choose">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">01 / 先分清两家榜的特点与优势</span>
              <h2>两个榜有什么区别？我该看哪一个？</h2>
            </div>
            <p>一句话记住：看硬实力、写代码、推理深度和省不省钱查左边的 AA 榜；看日常聊天顺不顺手、写作像不像真人查右边的 Arena 榜。</p>
          </div>

          <div className="a3-grid-2">
            <article className="a3-card" style={{ padding: 24, display: "grid", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <span className="a3-pill a3-pill-ok">实验室统一考题 + 实测效率</span>
                <a href="https://artificialanalysis.ai/leaderboards/models" target="_blank" rel="noopener noreferrer" style={{ fontSize: 13, fontWeight: 700, color: "var(--accent)" }}>
                  打开官网 ↗
                </a>
              </div>
              <h3 style={{ margin: 0, fontSize: 23, fontWeight: 850 }}>Artificial Analysis（简称 AA 榜）</h3>
              <dl style={{ margin: 0, display: "grid", gap: 10, fontSize: 14, lineHeight: 1.68 }}>
                <div style={{ padding: "11px 13px", borderRadius: 12, background: "var(--bg-subtle)" }}>
                  <dt style={{ fontSize: 12, fontWeight: 750, color: "var(--ink-3)", marginBottom: 3 }}>它到底测什么？</dt>
                  <dd style={{ margin: 0 }}>拿统一一套 9 项高难度客观考题（涵盖复杂编程、终端实操、科学推理、前沿难题与智能体任务）给每个模型打“智力指数”，同时独立测<strong>单任务成本、耗时、首字等待和上下文长度</strong>。</dd>
                </div>
                <div><strong style={{ color: "var(--ink)" }}>最大优势：</strong><span style={{ color: "var(--ink-2)" }}>客观可复现、分项清清楚楚，而且把同一模型的不同思考档位（如 High / Max）拆开算，一眼就能看出“更强”是不是以“更慢或更贵”换来的。</span></div>
                <div><strong style={{ color: "var(--ink)" }}>需要注意：</strong><span style={{ color: "var(--ink-2)" }}>考题偏理科与硬核任务，分数高不代表聊天语气一定合你胃口；里面的美元成本是 API 调用成本，不是网页会员月费。</span></div>
                <div style={{ padding: "10px 12px", borderRadius: 10, background: "var(--accent-soft)", color: "var(--accent)", fontWeight: 700, fontSize: 13.5 }}>
                  最适合看的人：程序员写代码、做科研/复杂推理、选高性价比 API 的开发者。
                </div>
              </dl>
            </article>

            <article className="a3-card" style={{ padding: 24, display: "grid", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <span className="a3-pill a3-pill-info">全球真实用户匿名盲测</span>
                <a href="https://arena.ai/leaderboard" target="_blank" rel="noopener noreferrer" style={{ fontSize: 13, fontWeight: 700, color: "var(--sky)" }}>
                  打开官网 ↗
                </a>
              </div>
              <h3 style={{ margin: 0, fontSize: 23, fontWeight: 850 }}>Arena（大模型竞技场）</h3>
              <dl style={{ margin: 0, display: "grid", gap: 10, fontSize: 14, lineHeight: 1.68 }}>
                <div style={{ padding: "11px 13px", borderRadius: 12, background: "var(--bg-subtle)" }}>
                  <dt style={{ fontSize: 12, fontWeight: 750, color: "var(--ink-3)", marginBottom: 3 }}>它到底测什么？</dt>
                  <dd style={{ margin: 0 }}>把两个模型的名字全部藏起来，由真实用户提问后对比两份回答，投票选出“哪一份更好看、更实用”，靠海量两两对战算出 Elo 排名。</dd>
                </div>
                <div><strong style={{ color: "var(--ink)" }}>最大优势：</strong><span style={{ color: "var(--ink-2)" }}>最贴近普通人真实日常使用手感，能直接反映文风自然度、排版清爽度、创意写作以及听不听得懂人话，很难靠背题库刷榜。</span></div>
                <div><strong style={{ color: "var(--ink)" }}>需要注意：</strong><span style={{ color: "var(--ink-2)" }}>投票带主观偏好，排版漂亮、语气讨喜的回答有时会占便宜，不能单靠它保证事实百分百严谨。</span></div>
                <div style={{ padding: "10px 12px", borderRadius: 10, background: "var(--sky-soft)", color: "var(--sky)", fontWeight: 700, fontSize: 13.5 }}>
                  最适合看的人：日常问答、写文案、做创意、挑一款聊起来最顺手的网页会员。
                </div>
              </dl>
            </article>
          </div>

          {/* 3-Scenario Instant Decision Bar */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginTop: 16 }}>
            <div className="a3-callout safe">
              <strong>场景 1：写代码、解难题、读长论文</strong>
              <p>优先看上方 <strong>Artificial Analysis 智力指数</strong> 前几名，重点盯住高思考档位与大上下文型号。</p>
            </div>
            <div className="a3-callout">
              <strong>场景 2：日常聊天、润色文案、拿主意</strong>
              <p>优先点进 <strong>Arena 盲测榜</strong> 看 Text 总榜，再挑 2 款免费版拿自己的真实问题试两轮。</p>
            </div>
            <div className="a3-callout warn">
              <strong>场景 3：自己写脚本或接第三方客户端调 API</strong>
              <p>在上方 <strong>AA 柱状图</strong> 里点选柱子对比「智力分 + 单任务成本 + 首字等待」，性价比一眼明了。</p>
            </div>
          </div>
        </section>

        {/* Section 02: Side-by-Side Dual Board Detail Cards */}
        <section className="a3-section" id="board-details">
          <div className="a3-section-head">
            <div>
              <span className="a3-kicker">02 / 两家榜单明细对照</span>
              <h2>实时明细展开对比，绝不把两家榜混分</h2>
            </div>
            <p>定时程序每 6 小时同步一次原站数据并按天保存历史快照，默认先看 Top 5，随时一键展开前 20 名。</p>
          </div>

          <DualLeaderboardPanels
            aaRows={aaRows}
            aaState={aaState}
            aaMethod={aaMethod}
            arenaRows={[]}
            arenaState="pending"
            arenaUpdatedAt={arenaMeta?.checkedAt || null}
          />
        </section>
      </div>
    </PageShell>
  );
}
