# 生产级运维、安全防误封、仅管理员统计与分阶段上线手册

> **核心隔离原则**：当前公开站默认发布至 `alsolisa.github.io/digital-tools-guide`（纯静态 GitHub Pages）。仓库中已完整内置 **Cloudflare Worker 边缘安全网关 + 受控情报发布接口 + 仅管理员可见统计后台 (`/admin`) + Drizzle D1 全套数据库表 (`db/schema.ts`)**。绑定自有短域名并部署到 Cloudflare Workers + D1 时，按本手册配置 Secrets 与数据库即可立即启用全部服务端能力。

---

## 1. 四区严格隔离架构（已写入 `worker/index.ts` 与 `db/schema.ts`）

| 区域 | 路由范围 | 权限与隔离要求 |
|---|---|---|
| **公开只读区** | `/`、`/nodes`、`/speedtest`、`/benchmarks`、`/subscriptions`、`/resources`、`/oracle`、`/muse`、`/intel`、`/apps`、`/downloads`、`GET /api/deal-feedback`、`POST /api/t` | 访客无需登录；不包含任何管理入口、统计数字、密钥或上游源站信息；统计服务故障绝不阻断页面访问 |
| **受控发布区** | `POST /api/publish/intel-feed` | 独立令牌 `X-DTG-Publish-Token`（常量时间比对）；严格校验 Schema 2.0、拒收脚本/危险协议/疑似密钥泄露，写入版本表与审计日志 |
| **仅管理员区** | `/admin`、`/api/admin/*` | **绝不出现在公开导航、页脚、搜索或静态导出 `out/`**；服务端强验 `HttpOnly; Secure; SameSite=Strict` HMAC-SHA256 Cookie（可选开启 RFC-6238 6 位 2FA TOTP），未登录一律返回登录门或 `401 Unauthorized` + `Cache-Control: no-store` |
| **Muse 交易隔离区** | `muse_products` / `muse_suppliers` / `muse_orders` / `muse_procurements` / `muse_fulfillments` | 当前阶段 1 严格保持**未开放收款**；待官方规则、独立源头授权、正式 API 与售后责任全部确认后，按阶段 2（人工试跑）→ 阶段 3（授权自动履约）逐步启用 |

---

## 2. 恶意行为分级与零误伤防线

1. **自有任务白名单**：带有效 `X-DTG-Sync-Token` 的同步/巡检请求放行，绝不被自家规则误封。
2. **高置信度单次硬封（HTTP 403 + 规则编号 + 申诉提示 + 审计入库）**：
   - 正常界面绝不会触发的蜜罐路径：`/.env`、`/.git/config`、`/wp-login.php`、`/xmlrpc.php`、`/phpmyadmin`、`/cgi-bin/`、`/.aws/credentials`、`/actuator/env`；
   - 高置信度攻击载荷：路径穿越（`../etc/passwd`）、SQL 注入（`UNION SELECT` / `SLEEP()`）、脚本注入（`<script` / `javascript:`）、命令注入。
3. **绝不触发硬封的正常行为**：反复点击西部数据/奶昔套餐、切换计费周期、刷新页面、搜索关键词、下载开源客户端、多次测速、来自 GitHub 跳转、共享 NAT（公司/校园/移动网络），以及普通输错网址的 404。
4. **误封可逆恢复**：所有拦截返回时间戳与规则编号，管理员可在 `/admin` 控制台查看脱敏证据并**一键解封**（同步记入 `admin_audit_logs`）。

---

## 3. 仅管理员可见的访问与兴趣统计（`/admin`）

- **去重口径**：统一标注为**“去重访客估算”**（每日轮换加盐匿名标识 + 过滤已知爬虫，绝不保存原始 IP、不跨天追踪、不做隐蔽指纹、不上传测速备注与隐私搜索词）。
- **有效停留时长**：前端静默信标 [`AnonymousTelemetry.tsx`](../app/components/AnonymousTelemetry.tsx) 监听 `visibilitychange` 与 30 秒无操作暂停，仅累计前台真实活跃阅读时间；后台默认展示**中位数（P50）与 P75**，避免异常挂页拉高平均值。
- **启用方式（部署 Cloudflare Worker 后）**：
  1. 执行 D1 迁移：`npx drizzle-kit generate` 并将生成的 SQL 应用到 Cloudflare D1；
  2. 通过 `wrangler secret put` 依次注入密钥（**绝不写入仓库或前端代码**）：
     - `ADMIN_USERNAME`（管理员账号）
     - `ADMIN_PASSWORD_HASH`（格式 `sha256:<64位十六进制哈希>`）
     - `ADMIN_SESSION_SECRET`（至少 32 字节随机串）
     - `ADMIN_TOTP_SECRET`（可选，Base32 2FA 密钥，建议生产开启）
     - `ANALYTICS_DAILY_SALT_SECRET`（每日匿名去重盐值）
     - `PUBLISH_API_TOKEN`（供 Muse 审核后推送 `feed.json` 专用）
     - `INTERNAL_SYNC_TOKEN`（供自有巡检任务白名单专用）
  3. 前端构建环境配置 `NEXT_PUBLIC_ANALYTICS_ENDPOINT=/api/t`（纯静态 GitHub Pages 不设置此变量时前端保持完全静默，零报错、零额外请求）。

---

## 4. 备份、恢复演练与应急处置顺序

- **定期备份与恢复演练**：D1 每日导出快照（至少保留 30 天），每月执行一次测试库恢复验证，确认权限、数据完整性和审计日志无损。
- **应急处置顺序**：确认异常事件 → 边缘 WAF 限流/阻断 → 暂停受控发布或交易开关 → 保留脱敏日志与快照 → 轮换受影响密钥 → 恢复干净版本 → 用真人路径回归测速/下载/搜索/浏览 → 复盘规则。

---

## 5. 推荐落地顺序（已全部打通前置基础设施）

1. **已完成**：公开前端全站旗舰升级 + 敏感信息门禁 + 公开/发布/管理/交易四区隔离代码 + 完整 D1 表结构 + 自动化安全与管理员权限验收测试。
2. **下一步（绑定短域名迁移 Cloudflare Workers 时一键开启）**：配置 Cloudflare D1 与 Secrets → 开启 `/admin` 私有统计与安全看板 → 打通 Muse 审核后 `POST /api/publish/intel-feed` 受控发布出口 → 启用全站持久化的羊毛短反馈。
3. **Muse 小店（待补齐 4 项前提后接入）**：核实官方活动口径 → 核实独立源头授权与正式 API → 明确可验收交付物与售后退款责任 → 先人工按单试跑验证到账率，最后开启正规收银台与授权自动履约（架构详见 [`muse-shop-architecture.md`](./muse-shop-architecture.md)）。
