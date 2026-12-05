"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Privacy-First, Fault-Tolerant Anonymous Telemetry Beacon
 *
 * Guarantees (per spec Section 4):
 * - Silent no-op unless NEXT_PUBLIC_ANALYTICS_ENDPOINT is explicitly configured (0 failed requests on static Pages).
 * - Never renders any UI, never embeds any admin URL/token, never reads speedtest notes or personal inputs.
 * - Foreground active reading time pauses immediately on tab hide, blur, or 30s inactivity.
 * - Uses navigator.sendBeacon / keepalive inside try/catch so telemetry failure NEVER affects site browsing.
 */

const ENDPOINT = process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT || "";
const IDLE_THRESHOLD_MS = 30_000;
const RETURN_FLAG_KEY = "dtg_seen_flag_v1";
const SESSION_KEY = "dtg_tab_session_v1";

function getOrCreateTabSession(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID().slice(0, 16) : String(Date.now());
    window.sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return "ephemeral";
  }
}

function detectReturnEstimate(): boolean {
  try {
    const seen = window.localStorage.getItem(RETURN_FLAG_KEY);
    if (!seen) {
      window.localStorage.setItem(RETURN_FLAG_KEY, "1");
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function sendAnonymousEvent(payload: Record<string, unknown>) {
  if (!ENDPOINT) return;
  try {
    if (typeof navigator !== "undefined" && navigator.doNotTrack === "1") return;
    const body = JSON.stringify(payload);
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon(ENDPOINT, blob);
      return;
    }
    void fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Telemetry errors are always swallowed silently
  }
}

export default function AnonymousTelemetry() {
  const pathname = usePathname() || "/";
  const activeMsRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);
  const lastActivityRef = useRef(0);

  useEffect(() => {
    if (!ENDPOINT || typeof window === "undefined") return;

    const sessionId = getOrCreateTabSession();
    const isReturnEstimate = detectReturnEstimate();
    const cleanPath = pathname.replace(/^\/digital-tools-guide(?=\/|$)/, "") || "/";

    let referrerDomain = "direct";
    try {
      if (document.referrer) {
        const refHost = new URL(document.referrer).hostname;
        if (refHost && refHost !== window.location.hostname) referrerDomain = refHost;
      }
    } catch {
      referrerDomain = "direct";
    }

    let utmSource = "";
    let utmMedium = "";
    let utmCampaign = "";
    try {
      const params = new URLSearchParams(window.location.search);
      utmSource = (params.get("utm_source") || "").slice(0, 40);
      utmMedium = (params.get("utm_medium") || "").slice(0, 40);
      utmCampaign = (params.get("utm_campaign") || "").slice(0, 60);
    } catch {
      // Ignore query parse failures
    }

    sendAnonymousEvent({
      event: "page_view",
      path: cleanPath,
      sessionId,
      referrerDomain,
      utmSource,
      utmMedium,
      utmCampaign,
      isReturnEstimate,
    });

    // Foreground active time tracking (pauses when hidden, blurred, or idle > 30s)
    activeMsRef.current = 0;
    const now = Date.now();
    lastActivityRef.current = now;
    lastTickRef.current = document.visibilityState === "visible" ? now : null;

    const accrue = () => {
      const current = Date.now();
      if (lastTickRef.current !== null && document.visibilityState === "visible") {
        const delta = current - lastTickRef.current;
        if (current - lastActivityRef.current <= IDLE_THRESHOLD_MS && delta > 0 && delta < 60_000) {
          activeMsRef.current += delta;
        }
      }
      lastTickRef.current = document.visibilityState === "visible" ? current : null;
    };

    const markActivity = () => {
      accrue();
      lastActivityRef.current = Date.now();
    };

    const handleVisibility = () => {
      accrue();
      if (document.visibilityState !== "visible") {
        lastTickRef.current = null;
      } else {
        lastActivityRef.current = Date.now();
        lastTickRef.current = Date.now();
      }
    };

    const flushActiveTime = () => {
      accrue();
      const secs = Math.round(activeMsRef.current / 1000);
      activeMsRef.current = 0;
      if (secs >= 2) {
        sendAnonymousEvent({
          event: "active_time",
          path: cleanPath,
          sessionId,
          activeSeconds: secs,
        });
      }
    };

    const handleClick = (ev: MouseEvent) => {
      markActivity();
      const target = ev.target instanceof Element ? ev.target.closest("a") : null;
      if (!target) return;
      const href = target.getAttribute("href") || "";
      if (!/^https?:\/\//i.test(href)) return;
      try {
        const u = new URL(href);
        if (u.hostname === window.location.hostname) return;
        const isDownload = /\.(exe|dmg|apk|zip|tar\.gz)$/i.test(u.pathname) || u.pathname.includes("/releases/download/");
        sendAnonymousEvent({
          event: isDownload ? "download_click" : "outbound_click",
          path: cleanPath,
          sessionId,
          targetRef: isDownload ? `${u.hostname}/${u.pathname.split("/").at(-1) || ""}`.slice(0, 80) : u.hostname,
        });
      } catch {
        // Ignore invalid href
      }
    };

    const interval = window.setInterval(accrue, 5000);
    window.addEventListener("scroll", markActivity, { passive: true });
    window.addEventListener("keydown", markActivity, { passive: true });
    window.addEventListener("pointerdown", markActivity, { passive: true });
    document.addEventListener("click", handleClick, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", flushActiveTime);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("scroll", markActivity);
      window.removeEventListener("keydown", markActivity);
      window.removeEventListener("pointerdown", markActivity);
      document.removeEventListener("click", handleClick);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", flushActiveTime);
      flushActiveTime();
    };
  }, [pathname]);

  return null;
}
