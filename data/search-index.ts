import { aiProducts } from "./catalog";

export type SearchEntry = { title: string; href: string; category: string; description: string; keywords: string[] };

const coreEntries: SearchEntry[] = [
  { title: "AI 共享订阅与支付指南（GamsGo）", href: "/subscriptions", category: "AI订阅", description: "精选 10 款主流 AI 共享订阅（ChatGPT、Codex、Claude、Perplexity、Antigravity、Gemini、Cursor、Grok 等），支持多周期实时价格切换与支付避坑说明。", keywords: ["AI共享订阅", "共享订阅", "GamsGo", "ChatGPT", "Codex", "Claude", "Perplexity", "Antigravity", "Gemini", "Cursor", "Grok", "RWSY8", "万事达", "退款"] },
  { title: "永久免费云服务器（Oracle 额度与安全加固）", href: "/oracle", category: "云工具科普", description: "Oracle Always Free 2 台 1 核 1G + 2 核 12G ARM 主机（2026 最新安全线）、每月 10TB 流量，含合规注册避坑、PAYG 100 美元预授权说明、预算告警与 Linux 安全加固。", keywords: ["永久免费云服务器", "Oracle", "甲骨文", "VPS", "10TB", "2核12G", "A1 Flex", "E2.1.Micro", "PAYG", "预授权", "Linux", "安全加固"] },
  { title: "AI 模型排行榜（Artificial Analysis + Arena）", href: "/benchmarks", category: "AI评测", description: "首屏直接展示自动追踪的 AA 30 模型彩色柱状图，附两家榜单区别解读与 Top 20 明细对比，绝不混分。", keywords: ["榜单", "排行", "排行榜", "Arena", "Artificial Analysis", "模型排名", "Claude", "GPT", "Gemini", "Grok", "DeepSeek", "Qwen", "GLM", "Kimi"] },
  { title: "AI 入门与对比教程", href: "/ai", category: "AI教程", description: "用真实任务对比 ChatGPT、Claude、Gemini、Grok、Perplexity 的擅长领域与使用边界。", keywords: ["AI教程", "新手", "对比", "ChatGPT", "Claude", "Gemini", "Grok", "Perplexity"] },
  { title: "公开价格与入口状态", href: "/status", category: "状态", description: "查看公开入口与 GamsGo 价格最近一次自动核验结果。", keywords: ["状态", "价格变化", "同步", "核验"] },
  { title: "常见问题", href: "/faq", category: "帮助", description: "AI 订阅、账号交付、免费云主机与付款避坑常见问答。", keywords: ["FAQ", "常见问题", "付款", "退款", "风险"] },
  { title: "纠错与反馈", href: "/feedback", category: "帮助", description: "发现价格过期、入口变化或教程疏漏时告诉我们。", keywords: ["反馈", "纠错", "失效", "价格变化"] },
];

export const searchEntries: SearchEntry[] = [
  ...coreEntries,
  ...aiProducts.map((item) => ({ title: `${item.name} 新手教程`, href: `/ai/${item.slug}`, category: "AI教程", description: item.tagline, keywords: [item.name, item.company, ...item.capabilities, ...item.bestFor] })),
];
