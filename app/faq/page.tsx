import "../content-styles";
import { FeedbackLink, PageIntro, PageShell, RegionNotice, SectionHeading } from "../components/SiteChrome";

export const metadata = { title: "常见问题", description: "AI 订阅、账号交付、模型榜单、免费云服务器与付款避坑的新手常见问题。", alternates: { canonical: `${""}/faq/` } };

const groups = [
  { title: "AI订阅与账号", items: [
    ["GamsGo是AI官网吗？", "不是。它是第三方购买渠道。ChatGPT、Claude、Gemini等产品各自有官方公司和官方购买入口。第三方价格可能不同，但账号、售后和隐私风险也不同。"],
    ["第一次用AI应该马上付费吗？", "通常不需要。先用免费版完成几个真实任务，记录是否经常遇到用量或功能限制，再决定是否购买。"],
    ["本人账号充值和交付账号有什么区别？", "本人账号充值是在你原有账号上开通；交付账号是商家提供一个新账号。后者必须确认密码、恢复邮箱、二次验证和到期后的控制权。"],
    ["共享网页为什么便宜？", "共享方式通常由多人共用环境或通过平台中转，账号控制、隐私、稳定性和功能完整度通常更弱。不要在共享环境保存私人文件或重要聊天。"],
    ["AI会员和API额度是一回事吗？", "不是。ChatGPT Plus、Claude Pro等属于产品会员；API按开发调用计费。第三方评测中的API成本也不能当成会员价格。"],
    ["第三方充值需要提供密码吗？", "优先选择不需要邮箱密码的正规流程。访问密钥、验证码和扫码授权也属于敏感信息，应先确认用途、有效期和撤销方式。"],
  ]},
  { title: "榜单、云工具与付款", items: [
    ["Artificial Analysis 和 Arena 榜单有什么区别？", "Artificial Analysis 侧重统一测试下的智能指数、速度、延迟和 API 成本；Arena 侧重真人盲测偏好投票。两者口径不同，本站分开展示不混算总分。"],
    ["Oracle 免费云服务器升级 PAYG 会直接扣钱吗？", "不会直接收月租。提交时会有一笔约 100 美元的临时预授权验资，通过后自动冲正退还；只要严格不超 2026 最新免费额度（2 台 AMD + 2 核 12G ARM + 200GB 硬盘 + 10TB 流量），就不会产生费用。建议设好 $1 预算告警。"],
    ["人民币价格为什么只是参考？", "官方可能以美元、新加坡元等结算，最终金额还受实时汇率、税费、支付通道和银行卡费用影响。本站参考价不等于最终扣款。"],
    ["为什么价格会显示暂时无法核验？", "部分购买页必须登录或使用脚本加载。读取失败、字段冲突或价格大幅变化时，网站会隐藏具体数字，避免继续展示可疑旧价格。"],
  ]},
];

export default function FaqPage() {
  const faqJsonLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: groups.flatMap((group) => group.items.map(([question, answer]) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } }))) };
  return <PageShell><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} /><PageIntro eyebrow="常见问题 · 小白先看" title="把最容易踩坑的地方提前说清楚" lead="这里用大白话回答新手最常问的 AI 订阅、模型榜单、免费云工具和付款风险问题。" />
    {groups.map((group, index) => <section className={`content-section ${index % 2 ? "soft-section" : ""}`} key={group.title}><SectionHeading index={String(index + 1).padStart(2, "0")} title={group.title} /><div className="faq-list">{group.items.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div></section>)}
    <section className="content-section"><RegionNotice>账号、云资源与付款规则会变化。重要决定请打开对应官方来源，并在付款前再次核对产品名称、周期、交付方式和退款规则。</RegionNotice><FeedbackLink label="没有找到答案？提交问题" /></section>
  </PageShell>;
}
