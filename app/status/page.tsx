import "../content-styles";
import autoSync from "../../data/auto-sync.json";
import syncStatus from "../../data/sync-status.json";
import { FeedbackLink, PageIntro, PageShell, QuickSummary, SectionHeading } from "../components/SiteChrome";

export const metadata = {
  title: "入口、价格与同步状态",
  description: "查看公开入口、GamsGo 公开价格与 AI 模型榜单来源最近一次检查结果和变化记录。",
  alternates: { canonical: `${""}/status/` },
};

const stateLabels: Record<string, string> = {
  ok: "读取正常",
  protected: "网站有访问保护",
  error: "检查失败",
  stale: "上次核验版本（本轮失败）",
  unreadable: "暂时无法稳定读取",
  "price-change-pending": "价格大幅变化，等待复核",
  "price-changed": "价格明显变化",
  conflict: "同页价格冲突，已隐藏",
};

type PriceHistoryItem = { changedAt: string; type: "gamsgo-price"; slug: string; before: { currency: string; value: number } | null; after: { currency: string; value: number }; sourceUrl: string };

function timeLabel(value: string) {
  return new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", dateStyle: "medium", timeStyle: "short", hour12: false }).format(new Date(value));
}

export default function StatusPage() {
  const counts = syncStatus.links.reduce<Record<string, number>>((total, item) => ({ ...total, [item.state]: (total[item.state] || 0) + 1 }), {});
  const latestHistory = (autoSync.history as unknown as PriceHistoryItem[]).filter((item) => item.type === "gamsgo-price").reverse().slice(0, 12);
  const aaState = autoSync.artificialAnalysisLeaderboard?.state || "unknown";
  const aaCount = autoSync.artificialAnalysisLeaderboard?.rows?.length || 0;
  return (
    <PageShell>
      <PageIntro eyebrow="公开状态 · 最近一次自动检查" title="公开入口、价格与榜单同步状态" lead={`最近检查：${timeLabel(syncStatus.checkedAt)}（北京时间）。数据由定时任务自动读取公开来源，失败或冲突时保留边界说明、绝不瞎编数字。`} />
      <QuickSummary title="当前状态一眼看清" points={[`${counts.ok || 0} 个公开入口返回正常`, `${counts.protected || 0} 个入口存在登录、防护或限流`, `${counts.error || 0} 个入口本轮检查失败`, `Artificial Analysis 榜单状态：${stateLabels[aaState] || aaState}（${aaCount} 款模型）`]} action={{ label: "提交数据纠错反馈", href: "/feedback?type=价格或套餐变化" }} />

      <section className="content-section">
        <SectionHeading index="01" title="GamsGo 公开价格读取状态" lead="只有产品名、币种、正数价格、月付周期和来源域名都通过校验，数字才会显示；同页冲突会直接隐藏。" />
        <div className="public-status-grid">{autoSync.gamsgo.map((item) => <article key={item.slug} className={`public-state-${item.state}`}><div><span>{item.slug}</span><strong>{stateLabels[item.state] || item.state}</strong></div><p>{item.note}</p><small>检查 {timeLabel(item.checkedAt)}</small><a href={item.url} target="_blank" rel="sponsored noopener">打开商家资料页 ↗</a></article>)}</div>
      </section>

      <section className="content-section soft-section">
        <SectionHeading index="02" title="公开价格变化历史" lead="历史只记录自动程序实际发布过的变化；页面读取失败不会沿用可疑数字。" />
        <div className="status-history">{latestHistory.length ? latestHistory.map((item, index) => <article key={`${item.changedAt}-${item.slug}-${index}`}><time>{timeLabel(item.changedAt)}</time><strong>{item.slug}</strong><p>{item.before ? `${item.before.currency} ${item.before.value}` : "首次记录"}<span>→</span>{item.after.currency} {item.after.value}</p><a href={item.sourceUrl} target="_blank" rel="sponsored noopener">来源 ↗</a></article>) : <p>还没有已发布的价格变化。</p>}</div>
      </section>

      <section className="content-section"><SectionHeading index="03" title="发现数据过期怎么办" /><div className="manual-test-note"><strong>欢迎提交纠错</strong><p>请只反馈页面与实际看到的价格/状态差异，切勿提交账号、密码、验证码或付款信息。</p><FeedbackLink label="使用安全反馈助手" /></div></section>
    </PageShell>
  );
}
