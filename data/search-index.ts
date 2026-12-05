import { aiProducts, commonApps } from "./catalog";

export type SearchEntry = { title: string; href: string; category: string; description: string; keywords: string[] };

const coreEntries: SearchEntry[] = [
  { title: "机场平级对比（西部数据 / 奶昔）", href: "/nodes#services", category: "网络连接", description: "只留西部数据与奶昔平级对照，不排第一第二，价格与入口状态分开展示。", keywords: ["西部数据", "WestData", "奶昔", "Nexitally", "机场", "月付", "31天", "流量"] },
  { title: "按系统选免费开源客户端", href: "/nodes#downloads", category: "网络连接", description: "Windows、Android、iPhone / iPad、Mac 精选免费开源软件（安卓支持 FlClash / Clash Meta 双选），提供官方下载与导入步骤。", keywords: ["Clash Verge Rev", "FlClash", "Clash Meta", "Hiddify", "客户端", "开源", "Windows", "Android", "iPhone", "Mac", "导入订阅"] },
  { title: "当前线路测速（Cloudflare 引擎）", href: "/speedtest", category: "网络连接", description: "在网页内直接测下载速度、上传速度、延迟和抖动，可填节点备注并在本机浏览器保存历史对比。", keywords: ["测速", "Speedtest", "Cloudflare", "延迟", "抖动", "下载速度", "上传速度", "节点对比"] },
  { title: "AI 共享订阅与支付指南（GamsGo）", href: "/subscriptions", category: "AI订阅", description: "精选 10 款主流 AI 共享订阅（ChatGPT、Codex、Claude、Perplexity、Antigravity、Gemini、Cursor、Grok 等），支持多周期实时价格切换与外卡支付指南。", keywords: ["AI共享订阅", "共享订阅", "GamsGo", "ChatGPT", "Codex", "Claude", "Perplexity", "Antigravity", "Gemini", "Cursor", "Grok", "RWSY8", "万事达", "退款"] },
  { title: "自由模型与生图（5 款平台深度横评）", href: "/resources", category: "AI工具", description: "拆解 Unlid、Experiential Labs、Venice AI、Modal 与 ImageFree 的公司背景、按量 API / 验卡 / 会员规则、模型质量与真实口碑。", keywords: ["自由模型", "无限制模型", "Unlid", "Experiential", "Venice", "Venice AI", "Modal", "ImageFree", "模型 API", "验卡", "会员", "云端部署", "在线生图", "文生图"] },
  { title: "永久免费云服务器（甲骨文 10TB 流量实操）", href: "/oracle", category: "自建教程", description: "永久免费 2 台 1 核 1G + 最高 4 核 24G ARM 主机、每月 10TB 流量，含国内网络与国内卡注册避坑、PAYG 100 美元预授权真相、预算告警与 WireGuard 配置。", keywords: ["永久免费云服务器", "Oracle", "甲骨文", "VPS", "小鸡", "10TB", "2核12G", "4核24G", "A1 Flex", "E2.1.Micro", "PAYG", "预授权", "WireGuard", "闲置回收"] },
  { title: "Muse 助手与额度指南（案例 / 注册 / 300亿原理）", href: "/muse", category: "AI工具", description: "Meta Muse（Muse Wonder）云端智能体实战案例、2026 最新防锁区注册方案、48 小时 10 亿与 300 亿邀请码额度机制拆解。", keywords: ["Muse", "Meta Muse", "Muse Wonder", "300亿", "10亿", "邀请码", "注册", "云端浏览器", "长期记忆", "额度"] },
  { title: "AI 模型排行榜（Artificial Analysis + Arena）", href: "/benchmarks", category: "AI评测", description: "首屏直接展示自动追踪的 AA 30 模型彩色柱状图，附两家榜单区别解读与 Top 20 明细对比，绝不混分。", keywords: ["榜单", "排行", "排行榜", "Arena", "Artificial Analysis", "模型排名", "Claude", "GPT", "Gemini", "Grok", "DeepSeek", "Qwen", "GLM", "Kimi"] },
  { title: "今日情报：羊毛优惠 + AI 前沿", href: "/intel", category: "今日更新", description: "只留羊毛优惠与 AI 前沿，按日期倒序与关键词搜索，羊毛附带快捷状态和一句短反馈。", keywords: ["羊毛", "优惠", "AI前沿", "今日变化", "还能用", "已失效", "短反馈"] },
  { title: "机场连接问题排查", href: "/nodes#troubleshoot", category: "网络连接", description: "按看不到节点、连接后没网、部分网站打不开等现象逐步排查。", keywords: ["连接失败", "没有节点", "订阅导入", "无法上网", "系统代理", "DNS"] },
  { title: "官方下载与商店地区说明", href: "/downloads", category: "下载", description: "按设备查找官方安装包与 Apple / Google 商店地区提示。", keywords: ["下载", "官方下载", "SHA-256", "App Store", "Google Play"] },
  { title: "纠错与反馈", href: "/feedback", category: "帮助", description: "发现价格过期、入口变化或教程疏漏时告诉我们。", keywords: ["反馈", "纠错", "失效", "价格变化"] },
];

export const searchEntries: SearchEntry[] = [
  ...coreEntries,
  ...aiProducts.map((item) => ({ title: `${item.name} 新手教程`, href: `/ai/${item.slug}`, category: "AI教程", description: item.tagline, keywords: [item.name, item.company, ...item.capabilities, ...item.bestFor] })),
  ...commonApps.map((item) => ({ title: `${item.name} 安装与使用`, href: `/apps/${item.slug}`, category: "常用应用", description: item.tagline, keywords: [item.name, item.company, ...item.safety] })),
];
