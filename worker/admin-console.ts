/**
 * Standalone Admin-Only Analytics, Security & Operations Console HTML
 *
 * CRITICAL PRIVACY & ISOLATION GUARANTEES:
 * - Served ONLY by Cloudflare Worker at `/admin` (NEVER generated into public GitHub Pages `out/`).
 * - Unauthenticated requests receive ONLY a minimal sign-in form with zero site numbers/data.
 * - Authenticated console fetches exclusively from server-authenticated `/api/admin/*` routes.
 * - Strictly uses per-request CSP nonce (`script-src 'nonce-...' style-src 'nonce-...'`) with ZERO inline styles/scripts.
 * - Strictly carries `X-Robots-Tag: noindex, nofollow`, `Referrer-Policy: no-referrer`, and `Cache-Control: no-store`.
 */

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderAdminLoginHtml(requireTotp: boolean, nonce = ""): string {
  const safeNonce = escapeHtml(nonce);
  const nonceAttr = safeNonce ? ` nonce="${safeNonce}"` : "";
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="robots" content="noindex,nofollow" />
<meta name="referrer" content="no-referrer" />
<title>管理员验证｜内部控制台</title>
<style${nonceAttr}>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #080c14; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; padding: 20px; }
  .card { width: min(410px, 100%); background: #0f1623; border: 1px solid rgba(248,250,252,.12); border-radius: 20px; padding: 28px; box-shadow: 0 24px 60px rgba(0,0,0,.45); }
  h1 { margin: 0 0 6px; font-size: 20px; font-weight: 800; }
  p { margin: 0 0 20px; font-size: 13px; color: #94a3b8; line-height: 1.6; }
  label { display: block; font-size: 12.5px; font-weight: 700; color: #cbd5e1; margin-bottom: 6px; }
  input { width: 100%; height: 42px; border-radius: 10px; border: 1px solid rgba(248,250,252,.16); background: #151e2e; color: #f8fafc; padding: 0 12px; font-size: 14px; margin-bottom: 14px; }
  .hint { margin: -8px 0 14px; font-size: 11.5px; color: #64748b; line-height: 1.5; }
  button { width: 100%; height: 44px; border-radius: 12px; border: 0; background: #059669; color: #fff; font-size: 14.5px; font-weight: 750; cursor: pointer; }
  button:hover { background: #047857; }
  .err { margin-top: 12px; font-size: 12.5px; color: #fb7185; min-height: 18px; }
  .badges { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 16px; }
  .badge { font-size: 11px; color: #94a3b8; border: 1px solid rgba(248,250,252,.1); border-radius: 999px; padding: 3px 9px; }
</style>
</head>
<body>
  <main class="card">
    <h1>管理员身份验证</h1>
    <p>此后台仅限站长访问，不公开任何统计或管理数据。未授权访问将被记录并触发全局锁定。</p>
    <form id="login-form">
      <label for="u">管理员账号</label>
      <input id="u" name="username" autocomplete="username" required />
      <label for="p">密码</label>
      <input id="p" name="password" type="password" autocomplete="current-password" required />
      ${requireTotp ? `<label for="t">6 位动态口令（2FA）或一次性恢复码</label><input id="t" name="totp" autocomplete="one-time-code" placeholder="例如 123456 或 XXXX-XXXX-XXXX" maxlength="16" required /><div class="hint">支持验证器 6 位动态码（单次防重放），遗失手机时可输入 12 位一次性恢复码。</div>` : ""}
      <button type="submit">验证并进入控制台</button>
      <div class="err" id="err" role="alert"></div>
    </form>
    <div class="badges">
      <span class="badge">PBKDF2-SHA256</span>
      <span class="badge">CSP Nonce</span>
      <span class="badge">D1 全局防爆破</span>
      ${requireTotp ? `<span class="badge">强制 2FA</span>` : ""}
    </div>
  </main>
  <script${nonceAttr}>
    document.getElementById("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const err = document.getElementById("err");
      err.textContent = "";
      const body = {
        username: document.getElementById("u").value.trim(),
        password: document.getElementById("p").value,
        totp: document.getElementById("t") ? document.getElementById("t").value.trim() : ""
      };
      try {
        const res = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) { err.textContent = data.error || "验证失败"; return; }
        window.location.reload();
      } catch {
        err.textContent = "网络请求失败，请稍后重试。";
      }
    });
  </script>
</body>
</html>`;
}

export function renderAdminDashboardHtml(actor: string, nonce = ""): string {
  const safeActor = escapeHtml(actor);
  const safeNonce = escapeHtml(nonce);
  const nonceAttr = safeNonce ? ` nonce="${safeNonce}"` : "";
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="robots" content="noindex,nofollow" />
<meta name="referrer" content="no-referrer" />
<title>管理员统计与安全控制台</title>
<style${nonceAttr}>
  * { box-sizing: border-box; }
  body { margin: 0; background: #080c14; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; }
  header { position: sticky; top: 0; z-index: 20; background: #0f1623; border-bottom: 1px solid rgba(248,250,252,.1); padding: 14px 24px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .head-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .head-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  .actor { font-size: 12px; color: #94a3b8; }
  .wrap { width: min(1240px, calc(100% - 32px)); margin: 22px auto 48px; display: grid; gap: 20px; }
  .grid-4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
  .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(440px, 100%), 1fr)); gap: 16px; }
  .card { background: #0f1623; border: 1px solid rgba(248,250,252,.1); border-radius: 16px; padding: 20px; }
  .card-info { padding: 14px 18px; border-color: rgba(16,185,129,.25); }
  .filters { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .filters label { font-size: 12.5px; color: #cbd5e1; display: inline-flex; align-items: center; gap: 6px; }
  .filters input { height: 34px; border-radius: 9px; border: 1px solid rgba(248,250,252,.16); background: #151e2e; color: #f8fafc; padding: 0 10px; font-size: 12.5px; }
  .scroll-x { overflow-x: auto; }
  h2 { margin: 0 0 12px; font-size: 16px; font-weight: 800; }
  .kpi-label { font-size: 12px; color: #94a3b8; }
  .kpi-val { font-size: 28px; font-weight: 850; margin-top: 4px; color: #10b981; font-variant-numeric: tabular-nums; }
  .kpi-sub { font-size: 11.5px; color: #64748b; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid rgba(248,250,252,.08); }
  th { color: #94a3b8; font-weight: 700; }
  .pill { display: inline-block; padding: 3px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 700; background: rgba(16,185,129,.15); color: #34d399; }
  .pill-warn { background: rgba(245,158,11,.15); color: #fbbf24; }
  .btn { padding: 7px 13px; border-radius: 10px; border: 1px solid rgba(248,250,252,.16); background: #151e2e; color: #f8fafc; font-size: 12.5px; font-weight: 700; cursor: pointer; }
  .btn:hover { border-color: #10b981; }
  .btn-danger:hover { border-color: #fb7185; color: #fda4af; }
  select { height: 34px; border-radius: 9px; border: 1px solid rgba(248,250,252,.16); background: #151e2e; color: #f8fafc; padding: 0 10px; font-size: 12.5px; }
  .note { font-size: 12px; color: #94a3b8; line-height: 1.6; }
</style>
</head>
<body>
  <header>
    <div class="head-meta">
      <strong>数字工具指南 · 管理员私有控制台</strong>
      <span class="pill">仅管理员可见</span>
      <span class="pill">2FA + 服务端吊销</span>
      <span class="actor">当前账号：${safeActor}</span>
    </div>
    <div class="head-actions">
      <select id="days">
        <option value="1">今天</option>
        <option value="7" selected>近 7 天</option>
        <option value="30">近 30 天</option>
      </select>
      <button class="btn" id="refresh-btn">刷新数据</button>
      <button class="btn btn-danger" id="revoke-all-btn">吊销全部会话</button>
      <button class="btn" id="logout-btn">退出登录</button>
    </div>
  </header>

  <div class="wrap">
    <div class="card card-info">
      <div class="note">
        <strong>口径说明：</strong>本页数字均为<strong>去重访客估算</strong>（按日轮换的浏览器标识与已知机器人过滤。跨天汇总计的是访客日，新访客和回访均为浏览器估算）；内容兴趣采用<strong>前台活跃有效停留中位数（P50 / P75）</strong>与互动/外链点击多维观察，后台挂页不计停留；外链点击不等于注册或成交。
      </div>
    </div>

    <section class="card">
      <h2>统计筛选</h2>
      <div class="filters">
        <label>页面 <input id="stat-path" placeholder="/nodes" /></label>
        <label>栏目 <select id="stat-channel"><option value="">全部</option><option value="home">首页</option><option value="nodes">机场与客户端</option><option value="speedtest">线路测速</option><option value="subscriptions">AI 共享订阅</option><option value="benchmarks">AI 榜单</option><option value="resources">自由模型</option><option value="oracle">免费云服务器</option><option value="apps">常用应用</option><option value="downloads">下载中心</option></select></label>
        <label>来源 <input id="stat-source" placeholder="direct" /></label>
        <label>设备 <select id="stat-device"><option value="">全部</option><option value="desktop">桌面</option><option value="mobile">手机</option><option value="tablet">平板</option></select></label>
        <label>访客 <select id="stat-visitors"><option value="">全部</option><option value="new">新访客</option><option value="returning">回访</option></select></label>
      </div>
      <p class="note" role="status" id="report-state">正在读取统计</p>
    </section>
    <section class="grid-4" id="kpis">
      <div class="card"><div class="kpi-label">去重访客估算</div><div class="kpi-val" id="k-uv">-</div><div class="kpi-sub">按日去重，跨日汇总计为访客日</div></div>
      <div class="card"><div class="kpi-label">访问会话估算</div><div class="kpi-val" id="k-sess">-</div><div class="kpi-sub">已过滤已知爬虫</div></div>
      <div class="card"><div class="kpi-label">页面浏览量 (PV)</div><div class="kpi-val" id="k-pv">-</div><div class="kpi-sub">仅计公开有效页面</div></div>
      <div class="card"><div class="kpi-label">有效停留中位数</div><div class="kpi-val" id="k-med">-</div><div class="kpi-sub">P75：<span id="k-p75">-</span>（不含后台挂页）</div></div>
    </section>

    <section class="grid-2">
      <div class="card">
        <h2>内容兴趣与页面表现（多指标并行，不造黑箱分）</h2>
        <div class="scroll-x">
          <table>
            <thead><tr><th>页面</th><th>去重估算</th><th>浏览</th><th>停留中位数</th><th>外链/下载点击</th><th>主动互动</th></tr></thead>
            <tbody id="tbl-pages"><tr><td colspan="6" class="note">加载中…</td></tr></tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h2>来源渠道、设备与粗粒度地域估算</h2>
        <div class="scroll-x">
          <table>
            <thead><tr><th>维度</th><th>分组</th><th>访问估算</th></tr></thead>
            <tbody id="tbl-sources"><tr><td colspan="3" class="note">加载中…</td></tr></tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="grid-2">
      <div class="card">
        <h2>每日访问趋势</h2>
        <div class="scroll-x"><table><thead><tr><th>日期</th><th>去重估算</th><th>访问会话</th><th>浏览</th><th>新访客</th><th>回访</th></tr></thead><tbody id="tbl-days"></tbody></table></div>
      </div>
      <div class="card">
        <h2>进入、离开与主动互动</h2>
        <div class="scroll-x"><table><thead><tr><th>类别</th><th>页面或动作</th><th>次数</th></tr></thead><tbody id="tbl-paths"></tbody></table></div>
      </div>
    </section>
    <section class="grid-2">
      <div class="card">
        <h2>安全拦截记录与一键解封</h2>
        <div class="scroll-x">
          <table>
            <thead><tr><th>时间</th><th>规则</th><th>路径</th><th>操作</th></tr></thead>
            <tbody id="tbl-blocks"><tr><td colspan="4" class="note">加载中…</td></tr></tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h2>管理员操作审计日志</h2>
        <div class="scroll-x">
          <table>
            <thead><tr><th>时间</th><th>操作人</th><th>动作</th><th>目标</th></tr></thead>
            <tbody id="tbl-audit"><tr><td colspan="4" class="note">加载中…</td></tr></tbody>
          </table>
        </div>
      </div>
    </section>
  </div>

  <script${nonceAttr}>
  (() => {
    const id = (name) => document.getElementById(name);
    const esc = (value) => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
    const row = (cells) => "<tr>" + cells.map(value => "<td>" + esc(value) + "</td>").join("") + "</tr>";
    const fill = (name, rows, cells) => { id(name).innerHTML = rows.join("") || '<tr><td colspan="' + cells + '" class="note">暂无记录</td></tr>'; };
    let revision = 0;
    const eventLabels = { section_view: "查看栏目", package_view: "查看套餐", ranking_expand: "展开榜单", speedtest_start: "开始测速", speedtest_complete: "结束测速" };
    async function get(url) {
      try {
        const response = await fetch(url, { cache: "no-store" });
        if (response.status === 401) { location.reload(); return {}; }
        return response.ok ? await response.json() : { failed: true };
      } catch { return { failed: true }; }
    }
    async function loadAll() {
      const generation = ++revision;
      const params = new URLSearchParams({ days: id("days").value });
      for (const name of ["path", "channel", "source", "device", "visitors"]) {
        const value = id("stat-" + name).value.trim();
        if (value) params.set(name, value);
      }
      const [stats, security, audit] = await Promise.all([
        get("/api/admin/stats?" + params.toString()), get("/api/admin/security"), get("/api/admin/audit"),
      ]);
      if (generation !== revision) return;
      id("report-state").textContent = stats.failed ? "统计暂时无法读取" : stats.mode === "d1-unbound" ? "统计数据库未连接" :
        stats.partial ? "当前范围的数据过多，仅展示最近一部分记录，请缩短日期范围。" : stats.overview?.pageViews ? "已读取选定范围" : "尚无访问样本。请检查公开站是否已接入采集地址。";
      id("k-uv").textContent = stats.overview?.uniqueVisitorsEstimate ?? "—";
      id("k-sess").textContent = stats.overview?.sessionsEstimate ?? "—";
      id("k-pv").textContent = stats.overview?.pageViews ?? "—";
      id("k-med").textContent = stats.overview ? stats.overview.medianActiveSeconds + " 秒" : "—";
      id("k-p75").textContent = stats.overview ? stats.overview.p75ActiveSeconds + " 秒" : "—";
      fill("tbl-pages", (stats.pages || []).map(p => row([p.path, p.uv, p.pv, p.medianSeconds + " 秒", p.clicks, p.interactions])), 6);
      fill("tbl-days", (stats.daily || []).map(d => row([d.date, d.visitors, d.sessions, d.pageViews, d.newVisitors, d.returningVisitors])), 6);
      const group = (label, items) => (items || []).map(item => row([label, label === "主动互动" ? eventLabels[item.name] || item.name : item.name, item.count]));
      fill("tbl-sources", [...group("来源", stats.sources), ...group("设备", stats.devices), ...group("地域", stats.regions)], 3);
      fill("tbl-paths", [...group("入口", stats.entries), ...group("离开", stats.exits), ...group("主动互动", stats.interactions)], 3);
      const blockRows = (security.blocks || []).map(block => "<tr><td>" + esc(block.created_at) + "</td><td>" + esc(block.rule_id) + "</td><td>" + esc(block.path) + "</td><td>" +
        (block.is_active ? '<button type="button" class="btn" data-unblock="' + esc(block.id) + '">解除临时封禁</button>' : "当前无持续封禁") + "</td></tr>");
      fill("tbl-blocks", blockRows, 4);
      fill("tbl-audit", (audit.logs || []).map(log => row([log.created_at, log.actor, log.action, log.target_id || log.target_type])), 4);
    }
    async function write(url, payload) {
      try {
        const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!response.ok) throw new Error("save failed");
        await loadAll();
      } catch {
        id("report-state").textContent = "操作未确认，请刷新记录或稍后重试。";
      }
    }
    id("tbl-blocks").addEventListener("click", event => {
      const button = event.target.closest("[data-unblock]");
      if (button) void write("/api/admin/security", { action: "unblock", id: Number(button.dataset.unblock) });
    });
    id("refresh-btn").addEventListener("click", loadAll);
    id("days").addEventListener("change", loadAll);
    id("revoke-all-btn").addEventListener("click", async () => {
      const result = await fetch("/api/admin/logout-all", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (result.ok) location.reload();
    });
    id("logout-btn").addEventListener("click", async () => {
      const result = await fetch("/api/admin/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (result.ok) location.reload();
    });
    void loadAll();
  })();
</script>
</body>
</html>`;
}
