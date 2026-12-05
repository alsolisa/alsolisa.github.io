# 双 AI 协作数据契约（Antigravity 前端 × GPT 6.2 Sol Max 数据与脚本）

这份文档用来锁定两边协作的**文件边界**和**数据格式**，保证前端重构和数据同步开发完全并行、互不覆盖。

---

## 1. 目录与职责划分（严格互不踩脚）

| 角色 | 负责目录 | 绝对不改 |
|---|---|---|
| **Antigravity（前端与总装）** | `app/`、`public/`、`data/upgrade-contracts.ts` | 不擅自猜未核实的价格、推广码、客户端官方仓库 |
| **GPT 6.2 Sol Max（资料、数据与脚本）** | `data/*.json`、`scripts/`、`tests/`、`.github/`、`docs/gpt-handoff/output/` | 不改 `app/` 里的页面组件与 CSS |

> **合并方式**：GPT 产出的 JSON 或脚本放到仓库对应文件（或发给用户转交 Antigravity），最后统一运行 `npm run verify:publish` 过门禁后由 Antigravity 推送到 `alsolisa/digital-tools-guide`。

---

## 2. 约定数据文件清单

全部数据文件的 TypeScript 结构以 [`data/upgrade-contracts.ts`](../data/upgrade-contracts.ts) 为唯一准绳：

| 文件路径 | 用途 | 对应契约接口 |
|---|---|---|
| `data/airports-v2.json` | 机场平级对比（**仅西部数据、奶昔**） | `AirportProvider[]` |
| `data/clients-v2.json` | 四平台单客户端（Windows / Android / iOS / Mac 各 1 款） | `PlatformClient[]` |
| `data/dual-leaderboards.json` | AI 模型双榜（Arena + Artificial Analysis，绝不混分） | `DualLeaderboardData` |
| `data/gamsgo-v2.json` | GamsGo 精选 6 款（ChatGPT、YouTube Premium、Spotify、CapCut、Filmora、UPDF） | `GamsGoCuratedOffer[]` |
| `data/ai-resources.json` | AI 模型与生成资源（Unlid、Experiential、Modal、ImageFree） | `AiResourceItem[]` |
| `data/intel-feed.json` | 今日情报（**仅羊毛优惠 + AI 前沿**，无全球新闻） | `IntelFeedDocument` |

---

## 3. 全局红线（两边共同遵守）

1. **绝不猜数据**：网址、价格、推广码、返佣比例、免费额度、客户端名称未经核实一律标明 `pending` / `待核实`，不拿旧价冒充刚更新。
2. **价格显示规范**：订单总价优先，年付折算月均价仅作辅助；同步失败保留上次成功快照，并显示 `syncState: "stale"` 和 `lastSuccessfulAt`。
3. **链接四分离**：每个产品分开维护 `officialUrl`（官方入口）、`pricingSourceUrl`（官方定价页）、`affiliateUrl`（推广链接）、`affiliateEnabled`（是否启用），换推广链接不影响价格同步。
4. **外链与本站访问状态分离**：明确区分 `mainland-direct`（大陆直连）、`proxy-likely`（可能需要特殊网络）、`login-required`（需要登录）、`region-restricted`（地区限制）、`pending-verification`（待确认）。
5. **纯文本安全边界**：所有抓取摘要、短反馈、错误说明一律当纯文本渲染，不允许 HTML / Markdown / 脚本 / 外部图片。
6. **绝不入库的敏感信息**：邮箱内容、Telegram 登录态/连接器/私密群、内部路径、Cookie、API Key、后台密钥一律不得写入公开仓库。
7. **人话文案原则**：全部面向新手写简单直白的中文，少用“赋能、生态、闭环、矩阵、一站式、全方位”等 AI 腔词。
