/**
 * Standalone Admin-Only Analytics, Security & Operations Console HTML
 *
 * CRITICAL PRIVACY & ISOLATION GUARANTEES:
 * - Served ONLY by Cloudflare Worker at `/admin` (NEVER generated into public GitHub Pages `out/`).
 * - Unauthenticated requests receive ONLY a minimal sign-in form with zero site numbers/data.
 * - Authenticated console fetches exclusively from server-authenticated `/api/admin/*` routes.
 * - Strictly carries `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store`.
 */

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderAdminLoginHtml(requireTotp: boolean): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="robots" content="noindex,nofollow" />
<title>管理员验证｜内部控制台</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #080c14; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; padding: 20px; }
  .card { width: min(400px, 100%); background: #0f1623; border: 1px solid rgba(248,250,252,.12); border-radius: 20px; padding: 28px; box-shadow: 0 24px 60px rgba(0,0,0,.45); }
  h1 { margin: 0 0 6px; font-size: 20px; font-weight: 800; }
  p { margin: 0 0 20px; font-size: 13px; color: #94a3b8; line-height: 1.6; }
  label { display: block; font-size: 12.5px; font-weight: 700; color: #cbd5e1; margin-bottom: 6px; }
  input { width: 100%; height: 42px; border-radius: 10px; border: 1px solid rgba(248,250,252,.16); background: #151e2e; color: #f8fafc; padding: 0 12px; font-size: 14px; margin-bottom: 14px; }
  button { width: 100%; height: 44px; border-radius: 12px; border: 0; background: #059669; color: #fff; font-size: 14.5px; font-weight: 750; cursor: pointer; }
  button:hover { background: #047857; }
  .err { margin-top: 12px; font-size: 12.5px; color: #fb7185; min-height: 18px; }
</style>
</head>
<body>
  <main class="card">
    <h1>管理员身份验证</h1>
    <p>此后台仅限站长访问，不公开任何统计或管理数据。未授权访问将被记录。</p>
    <form id="login-form">
      <label for="u">管理员账号</label>
      <input id="u" name="username" autocomplete="username" required />
      <label for="p">密码</label>
      <input id="p" name="password" type="password" autocomplete="current-password" required />
      ${requireTotp ? `<label for="t">6 位动态口令（2FA）</label><input id="t" name="totp" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required />` : ""}
      <button type="submit">验证并进入控制台</button>
      <div class="err" id="err" role="alert"></div>
    </form>
  </main>
  <script>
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

export function renderAdminDashboardHtml(actor: string): string {
  const safeActor = escapeHtml(actor);
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="robots" content="noindex,nofollow" />
<title>管理员统计与安全控制台</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #080c14; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; }
  header { position: sticky; top: 0; z-index: 20; background: #0f1623; border-bottom: 1px solid rgba(248,250,252,.1); padding: 14px 24px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .wrap { width: min(1240px, calc(100% - 32px)); margin: 22px auto 48px; display: grid; gap: 20px; }
  .grid-4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
  .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(440px, 100%), 1fr)); gap: 16px; }
  .card { background: #0f1623; border: 1px solid rgba(248,250,252,.1); border-radius: 16px; padding: 20px; }
  h2 { margin: 0 0 12px; font-size: 16px; font-weight: 800; }
  .kpi-label { font-size: 12px; color: #94a3b8; }
  .kpi-val { font-size: 28px; font-weight: 850; margin-top: 4px; color: #10b981; font-variant-numeric: tabular-nums; }
  .kpi-sub { font-size: 11.5px; color: #64748b; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid rgba(248,250,252,.08); }
  th { color: #94a3b8; font-weight: 700; }
  .pill { display: inline-block; padding: 3px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 700; background: rgba(16,185,129,.15); color: #34d399; }
  .pill.warn { background: rgba(245,158,11,.15); color: #fbbf24; }
  .btn { padding: 7px 13px; border-radius: 10px; border: 1px solid rgba(248,250,252,.16); background: #151e2e; color: #f8fafc; font-size: 12.5px; font-weight: 700; cursor: pointer; }
  .btn:hover { border-color: #10b981; }
  select { height: 34px; border-radius: 9px; border: 1px solid rgba(248,250,252,.16); background: #151e2e; color: #f8fafc; padding: 0 10px; font-size: 12.5px; }
  .note { font-size: 12px; color: #94a3b8; line-height: 1.6; }
</style>
</head>
<body>
  <header>
    <div>
      <strong>数字工具指南 · 管理员私有控制台</strong>
      <span class="pill" style="margin-left:8px;">仅管理员可见</span>
      <span style="font-size:12px;color:#94a3b8;margin-left:10px;">当前账号：${safeActor}</span>
    </div>
    <div style="display:flex;gap:8px;align-items:center;">
      <select id="days">
        <option value="1">今天</option>
        <option value="7" selected>近 7 天</option>
        <option value="30">近 30 天</option>
      </select>
      <button class="btn" id="refresh-btn">刷新数据</button>
      <button class="btn" id="logout-btn">退出登录</button>
    </div>
  </header>

  <div class="wrap">
    <div class="card" style="padding:14px 18px;border-color:rgba(16,185,129,.25);">
      <div class="note">
        <strong>口径说明：</strong>本页数字均为<strong>去重访客估算</strong>（每日轮换匿名标识 + 过滤已知爬虫，不收集精确位置、不跨天追踪、不上传测速备注）；内容兴趣采用<strong>前台活跃有效停留中位数（P50 / P75）</strong>与互动/外链点击多维观察，后台挂页不计停留；外链点击不等于注册或成交。
      </div>
    </div>

    <section class="grid-4" id="kpis">
      <div class="card"><div class="kpi-label">去重访客估算</div><div class="kpi-val" id="k-uv">-</div><div class="kpi-sub">每日轮换匿名去重</div></div>
      <div class="card"><div class="kpi-label">访问会话估算</div><div class="kpi-val" id="k-sess">-</div><div class="kpi-sub">已过滤已知爬虫</div></div>
      <div class="card"><div class="kpi-label">页面浏览量 (PV)</div><div class="kpi-val" id="k-pv">-</div><div class="kpi-sub">仅计公开有效页面</div></div>
      <div class="card"><div class="kpi-label">有效停留中位数</div><div class="kpi-val" id="k-med">-</div><div class="kpi-sub">P75：<span id="k-p75">-</span>（不含后台挂页）</div></div>
    </section>

    <section class="grid-2">
      <div class="card">
        <h2>内容兴趣与页面表现（多指标并行，不造黑箱分）</h2>
        <div style="overflow-x:auto;">
          <table>
            <thead><tr><th>页面</th><th>去重估算</th><th>浏览</th><th>停留中位数</th><th>外链/下载点击</th></tr></thead>
            <tbody id="tbl-pages"><tr><td colspan="5" class="note">加载中…</td></tr></tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h2>来源渠道、设备与粗粒度地域估算</h2>
        <div style="overflow-x:auto;">
          <table>
            <thead><tr><th>维度</th><th>分组</th><th>访问估算</th></tr></thead>
            <tbody id="tbl-sources"><tr><td colspan="3" class="note">加载中…</td></tr></tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="grid-2">
      <div class="card">
        <h2>安全拦截记录与一键解封</h2>
        <div style="overflow-x:auto;">
          <table>
            <thead><tr><th>时间</th><th>规则</th><th>路径</th><th>操作</th></tr></thead>
            <tbody id="tbl-blocks"><tr><td colspan="4" class="note">加载中…</td></tr></tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h2>Muse 交易隔离区 & 审计日志</h2>
        <p class="note" style="margin:0 0 12px;">
          <span class="pill warn">Muse 小店状态：阶段 1（未开放收款）</span> — 未完成官方规则、独立源头授权与正式 API 核验前保持关闭。
        </p>
        <div style="overflow-x:auto;">
          <table>
            <thead><tr><th>时间</th><th>操作人</th><th>动作</th><th>目标</th></tr></thead>
            <tbody id="tbl-audit"><tr><td colspan="4" class="note">加载中…</td></tr></tbody>
          </table>
        </div>
      </div>
    </section>
  </div>

  <script>
    const esc = (s) => String(s ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
    async function loadAll() {
      const days = document.getElementById("days").value;
      const [statsRes, secRes, auditRes] = await Promise.all([
        fetch("/api/admin/stats?days=" + encodeURIComponent(days)),
        fetch("/api/admin/security"),
        fetch("/api/admin/audit")
      ]);
      if (statsRes.status === 401) { window.location.reload(); return; }
      const stats = await statsRes.json();
      const sec = await secRes.json();
      const audit = await auditRes.json();

      document.getElementById("k-uv").textContent = stats.overview?.uniqueVisitorsEstimate ?? 0;
      document.getElementById("k-sess").textContent = stats.overview?.sessionsEstimate ?? 0;
      document.getElementById("k-pv").textContent = stats.overview?.pageViews ?? 0;
      document.getElementById("k-med").textContent = (stats.overview?.medianActiveSeconds ?? 0) + "s";
      document.getElementById("k-p75").textContent = (stats.overview?.p75ActiveSeconds ?? 0) + "s";

      const pRows = (stats.pages || []).map(p =>
        "<tr><td>" + esc(p.path) + "</td><td>" + esc(p.uv) + "</td><td>" + esc(p.pv) + "</td><td>" + esc(p.medianSeconds) + "s</td><td>" + esc(p.clicks) + "</td></tr>"
      ).join("");
      document.getElementById("tbl-pages").innerHTML = pRows || '<tr><td colspan="5" class="note">暂无统计样本（绑定 D1 数据库后自动累计）</td></tr>';

      const sRows = [
        ...(stats.sources || []).map(x => "<tr><td>来源</td><td>" + esc(x.name) + "</td><td>" + esc(x.count) + "</td></tr>"),
        ...(stats.devices || []).map(x => "<tr><td>设备</td><td>" + esc(x.name) + "</td><td>" + esc(x.count) + "</td></tr>"),
        ...(stats.regions || []).map(x => "<tr><td>粗粒度地域</td><td>" + esc(x.name) + "</td><td>" + esc(x.count) + "</td></tr>")
      ].join("");
      document.getElementById("tbl-sources").innerHTML = sRows || '<tr><td colspan="3" class="note">暂无数据</td></tr>';

      const bRows = (sec.blocks || []).map(b =>
        "<tr><td>" + esc((b.created_at || "").slice(0,16)) + "</td><td>" + esc(b.rule_id) + "</td><td>" + esc(b.path) + "</td><td>" +
        (b.is_active ? '<button class="btn" data-unblock="' + esc(b.id) + '">一键解封</button>' : '<span class="note">已解封</span>') + "</td></tr>"
      ).join("");
      document.getElementById("tbl-blocks").innerHTML = bRows || '<tr><td colspan="4" class="note">暂无拦截记录</td></tr>';

      const aRows = (audit.logs || []).map(a =>
        "<tr><td>" + esc((a.created_at || "").slice(0,16)) + "</td><td>" + esc(a.actor) + "</td><td>" + esc(a.action) + "</td><td>" + esc(a.target_type) + "</td></tr>"
      ).join("");
      document.getElementById("tbl-audit").innerHTML = aRows || '<tr><td colspan="4" class="note">暂无审计日志</td></tr>';

      document.querySelectorAll("[data-unblock]").forEach(btn => {
        btn.addEventListener("click", async () => {
          await fetch("/api/admin/security", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "unblock", id: Number(btn.getAttribute("data-unblock")) })
          });
          loadAll();
        });
      });
    }
    document.getElementById("refresh-btn").addEventListener("click", loadAll);
    document.getElementById("days").addEventListener("change", loadAll);
    document.getElementById("logout-btn").addEventListener("click", async () => {
      await fetch("/api/admin/logout", { method: "POST" });
      window.location.reload();
    });
    loadAll();
  </script>
</body>
</html>`;
}
