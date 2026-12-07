# 今日情报、安全防护与后台运维

## 今日情报发布

Muse 保留原有巡检与审核。站点只接收完整、已审核的快照，含要保留在搜索和日期筛选中的历史条目。更新原事件时保留条目 ID，增加版本并给快照更换版本号。最近核验时间来自审核稿。

- 本地手工交接把已审核快照放入 `data/intel-muse-curated.json`，运行 `npm run sync:intel`。页面数据和公开的 `feed.json` 由同一次同步写出。
- 自动交接使用 Worker 的 `POST /api/publish/intel-feed`。服务端通过独立发布凭据验证并写入 D1，保存成功后才返回成功。
- GitHub Actions 从 Secret `MUSE_FEED_ENDPOINT` 指向的 HTTPS 读取接口获取审核稿，通常是独立 Worker 的 `/api/internal/muse-intel`。GitHub Secret `MUSE_FEED_SYNC_TOKEN` 对应 Worker 的 `INTERNAL_SYNC_TOKEN`。读权限与写权限分开。
- 上游失败时继续提供上次审核快照和真实成功时间。首次审核前显示等待状态。
- 发布文档必须包含 `schemaVersion` 为 `2.0`、`publication` 为 `muse-reviewed`、唯一的 `feedVersion`、带时区的 `reviewedAt`，以及 `items`。逐条用 `reviewState: "approved"` 表明审核通过。条目需有可公开来源、原站发布时间、首次发现时间、最近核验时间、状态和风险提示。`tests/reviewed-intel-fixture.mjs` 是完整的虚构样例。

## 公共入口、安全与后台

GitHub Pages 工作流交付静态页面。`wrangler.admin.jsonc` 支持独立后台。要让公开页面也经过请求防护，用 `wrangler.site.jsonc` 把静态导出和同一套 Worker 部署到受控域名。该配置令请求先到 Worker，再读取静态文件。 静态安装包镜像仍由原 GitHub Pages 提供，边缘服务将已知镜像链接转到原站。

- 在部署前确认目标 Cloudflare 账号、项目与 D1，按顺序应用 `drizzle/` 的迁移。配置中的 D1 绑定名为 `DB`。
- 管理后台的部署配置要求动态口令。在 Worker Secrets 配置管理员账号、密码哈希、会话签名密钥和 TOTP 密钥。两个配置文件可以使用同一数据库。
- 高可信规则命中会拦截本次请求。可信代理提供来源地址时，使用带服务端密钥的匿名来源标识实施临时封禁。默认有效期为 15 分钟，可用 `SECURITY_BLOCK_TTL_SECONDS` 调整。安全密钥可独立配置为 `SECURITY_BLOCK_SECRET`，未单设时使用管理员会话密钥。管理员解除封禁后，后续请求不再命中该记录。
- 主站入口上线时，用共享网络和常见操作检查误封。线上 WAF、备份、恢复演练和告警需要在目标环境确认。

## 匿名统计、共享反馈与小店

- 构建时设置 `NEXT_PUBLIC_ANALYTICS_ENDPOINT`、`NEXT_PUBLIC_FEEDBACK_ENDPOINT` 和 `NEXT_PUBLIC_MUSE_SHOP_API`。同域 Worker 下分别使用 `/api/t`、`/api/deal-feedback` 和 `/api/muse`。GitHub Pages 使用目标 Worker 的完整 HTTPS 地址并配置公开域名来源。公开变量只填访客可调用地址。
- 统计按日轮换浏览器标识并在服务端加盐存储。跨日总计按访客日解释。搜索仅记录事件。后台支持日期、页面、栏目、来源、设备及新访客或回访筛选，并列出趋势、出入口、活跃停留和互动。
- 共享短反馈包含快捷状态、纯文字、举报与管理员隐藏。反馈与原情报分别保存。未连接数据库时会提示服务不可用。
- 小店可读取授权商品、凭查询码查单。管理员可以在已核实付款的订单上登记采购、交付和验收，异常单转人工。正式收银台、付款通知与自动采购依赖已确认的商品和商户通道。

## 本地验收

运行 `npm test`，再运行 `npm run build:pages` 和 `npm run test:pages`。本地数据库测试把迁移应用到内存 SQLite，覆盖权限、审核稿保留、共享反馈、解封、统计和按单交付。部署上线后再用真实域名、真实审核稿和支付平台提供的测试交易走一遍。
