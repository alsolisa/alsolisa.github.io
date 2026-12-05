import type { AccessCondition, SyncState } from "../../data/upgrade-contracts";

const accessMap: Record<AccessCondition, { label: string; tone: string }> = {
  "mainland-direct": { label: "通常可直连", tone: "a3-pill-ok" },
  "proxy-likely": { label: "建议切代理访问", tone: "a3-pill-warn" },
  "login-required": { label: "需登录官网查看", tone: "a3-pill-info" },
  "region-restricted": { label: "存在地区限制", tone: "a3-pill-alert" },
  "pending-verification": { label: "状态待确认", tone: "a3-pill-muted" },
};

const syncMap: Record<SyncState, { label: string; tone: string }> = {
  ok: { label: "官网实时同步", tone: "a3-pill-ok" },
  "login-gated": { label: "需登录官网核价", tone: "a3-pill-info" },
  stale: { label: "参考快照 · 需复核", tone: "a3-pill-warn" },
  error: { label: "暂未读到实时价", tone: "a3-pill-alert" },
  pending: { label: "以结算页为准", tone: "a3-pill-muted" },
};

export function AccessStatusPill({ condition }: { condition: AccessCondition }) {
  const item = accessMap[condition];
  return (
    <span className={`a3-pill ${item.tone}`}>
      <i aria-hidden="true" />
      {item.label}
    </span>
  );
}

export function SyncStatusPill({ state }: { state: SyncState }) {
  const item = syncMap[state];
  return (
    <span className={`a3-pill ${item.tone}`}>
      <i aria-hidden="true" />
      {item.label}
    </span>
  );
}

export function formatCnTime(iso?: string | null) {
  if (!iso) return "待核查";
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(parsed));
}
