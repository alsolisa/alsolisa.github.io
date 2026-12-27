import "../content-styles";
import { PageIntro, PageShell, SectionHeading } from "../components/SiteChrome";

export const metadata = { title: "更新记录", description: "数字工具指南的重要内容、功能、视觉、核验和发布更新记录。", alternates: { canonical: `${""}/changelog/` } };

const updates = [
  {
    date: "2026-12-27",
    title: "精简合规重构：聚焦 AI 榜单、订阅比价与中性云工具科普",
    items: [
      "彻底移除网络代理、测速、境外应用与低限制模型相关栏目及入口，全站聚焦合规透明的 AI 工具、客观跑分榜、GamsGo 精选订阅与免费云服务器学习指南。",
      "重写 Oracle Always Free 永久免费云服务器页面为纯中性官方额度、PAYG 防扣费红线与 Linux 基础安全加固科普，移除全部代理配置内容。",
      "修复首页模型榜单名称残留 Default Fallback 后缀的展示缺陷，并为导航品牌徽标补充 aria-hidden 无障碍属性。",
      "同步升级构建与静态导出门禁测试，防止已下线栏目或高风险文案再次回流。",
    ],
  },
  {
    date: "2026-08-14",
    title: "证据边界与自动同步升级",
    items: [
      "AI 订阅抓取在页面结构变动时保留 7 天内最近可信快照并明确标注；同页出现冲突价格立即隐藏数字。",
      "发布前门禁新增敏感信息扫描、推广码核验、外链安全、静态导出与移动端自适应全量测试。",
    ],
  },
  {
    date: "2026-07-17",
    title: "模型评测重构与榜单自动同步",
    items: [
      "模型评测页解释 Arena 真人盲测与 Artificial Analysis 统一测试的区别、用途和局限。",
      "Artificial Analysis 综合能力榜每 6 小时自动读取；失败时保留上次有效快照并明确标记。",
    ],
  },
];

export default function ChangelogPage() {
  return <PageShell><PageIntro eyebrow="更新记录 · 重要变化可追溯" title="资料会变，重要改动记在这里" lead="这里记录会影响用户判断的重要变化；自动同步的细小数据更新保留在公开项目历史中。" /><section className="content-section"><SectionHeading index="01" title="主要版本记录" /><div className="changelog-list">{updates.map((update) => <article key={`${update.date}-${update.title}`}><time>{update.date}</time><div><h2>{update.title}</h2><ul>{update.items.map((item) => <li key={item}>{item}</li>)}</ul></div></article>)}</div></section></PageShell>;
}
