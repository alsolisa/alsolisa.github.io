"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const ENDPOINT = process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT || "";
const IDLE_MS = 30_000;
const shanghaiDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" });
const browserKey = "dtg_analytics_browser_v2";
const tabKey = "dtg_analytics_tab_v2";

type Attribution = { referrerDomain: string; utmSource: string; utmMedium: string; utmCampaign: string };
type DailyIdentity = { day: string; id: string; returning?: boolean; attribution?: Attribution };
const memory: Record<string, DailyIdentity> = {};

function dailyIdentity(key: string, day: string): DailyIdentity {
  let storage: Storage | undefined;
  let previous: DailyIdentity | undefined;
  try {
    storage = key === browserKey ? window.localStorage : window.sessionStorage;
    const saved = storage.getItem(key);
    previous = saved ? JSON.parse(saved) as DailyIdentity : memory[key];
  } catch {
    previous = memory[key];
  }
  if (previous?.day === day && /^[a-f0-9-]{36}$/i.test(previous.id || "")) return previous;
  const next: DailyIdentity = { day, id: crypto.randomUUID(), returning: key === browserKey && Boolean(previous?.day && previous.day < day) };
  if (key === tabKey) next.attribution = getAttribution();
  memory[key] = next;
  try { storage?.setItem(key, JSON.stringify(next)); } catch { /* storage is optional */ }
  return next;
}

function getAttribution(): Attribution {
  let referrerDomain = "direct";
  try {
    const host = new URL(document.referrer).hostname;
    if (host && host !== window.location.hostname) referrerDomain = host;
  } catch { /* A direct visit has no referrer. */ }
  const params = new URLSearchParams(window.location.search);
  return {
    referrerDomain,
    utmSource: (params.get("utm_source") || "").slice(0, 40),
    utmMedium: (params.get("utm_medium") || "").slice(0, 40),
    utmCampaign: (params.get("utm_campaign") || "").slice(0, 60),
  };
}

export function recordTelemetry(event: string, payload: Record<string, unknown> = {}) {
  if (!ENDPOINT || typeof window === "undefined" || navigator.doNotTrack === "1") return;
  try {
    const day = shanghaiDay.format(new Date());
    const browser = dailyIdentity(browserKey, day);
    const tab = dailyIdentity(tabKey, day);
    const body = JSON.stringify({
      ...tab.attribution,
      ...payload,
      event,
      path: payload.path || window.location.pathname,
      visitorId: browser.id,
      sessionId: tab.id,
      isReturnEstimate: browser.returning === true,
    });
    if (navigator.sendBeacon?.(ENDPOINT, new Blob([body], { type: "application/json" }))) return;
    void fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
      credentials: "omit",
    }).catch(() => {});
  } catch {
    // Collecting anonymous statistics never blocks browsing.
  }
}

export default function AnonymousTelemetry() {
  const pathname = usePathname() || "/";

  useEffect(() => {
    if (!ENDPOINT || typeof window === "undefined") return;
    const path = pathname.replace(/^\/digital-tools-guide(?=\/|$)/, "") || "/";
    recordTelemetry("page_view", { path });

    const isForeground = () => document.visibilityState === "visible" && document.hasFocus();
    let lastActivity = performance.now();
    let lastTick = lastActivity;
    let foreground = isForeground();
    let activeMs = 0;

    function tick() {
      const now = performance.now();
      if (foreground) activeMs += Math.max(0, Math.min(now, lastActivity + IDLE_MS) - lastTick);
      lastTick = now;
    }

    function activity() {
      tick();
      lastActivity = lastTick;
    }

    function flush() {
      tick();
      const seconds = Math.floor(activeMs / 1000);
      if (seconds >= 2) {
        activeMs -= seconds * 1000;
        recordTelemetry("active_time", { path, activeSeconds: seconds });
      }
    }

    function changeForeground() {
      const next = isForeground();
      if (foreground === next) return;
      if (next) {
        lastTick = performance.now();
        lastActivity = lastTick;
      } else {
        flush();
      }
      foreground = next;
    }

    function handleClick(event: MouseEvent) {
      activity();
      const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!target) return;
      try {
        const url = new URL(target.getAttribute("href") || "", window.location.href);
        if (!["https:", "http:"].includes(url.protocol) || url.origin === window.location.origin) return;
        const download = /\.(exe|dmg|apk|zip|tar\.gz)$/i.test(url.pathname) || url.pathname.includes("/releases/download/");
        recordTelemetry(download ? "download_click" : "outbound_click", { path, targetRef: url.hostname });
      } catch { /* Ignore invalid links. */ }
    }

    const timer = window.setInterval(tick, 5000);
    window.addEventListener("scroll", activity, { passive: true });
    window.addEventListener("keydown", activity, { passive: true });
    window.addEventListener("pointerdown", activity, { passive: true });
    document.addEventListener("click", handleClick, { passive: true });
    document.addEventListener("visibilitychange", changeForeground);
    window.addEventListener("focus", changeForeground);
    window.addEventListener("blur", changeForeground);
    window.addEventListener("pagehide", flush);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("scroll", activity);
      window.removeEventListener("keydown", activity);
      window.removeEventListener("pointerdown", activity);
      document.removeEventListener("click", handleClick);
      document.removeEventListener("visibilitychange", changeForeground);
      window.removeEventListener("focus", changeForeground);
      window.removeEventListener("blur", changeForeground);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [pathname]);

  return null;
}
