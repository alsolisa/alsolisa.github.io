"use client";

import { useEffect, useSyncExternalStore } from "react";

const CANONICAL_HOME = "https://alsolisa.github.io/";

function subscribeNoop() {
  return () => {};
}

function getClientFramedSnapshot(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function getServerFramedSnapshot(): boolean {
  return false;
}

/**
 * Defense-in-depth client-side anti-clickjacking guard for GitHub Pages,
 * where custom HTTP `X-Frame-Options` / `frame-ancestors` response headers
 * cannot be configured directly on `*.github.io`.
 */
export default function FrameGuard() {
  const isFramed = useSyncExternalStore(subscribeNoop, getClientFramedSnapshot, getServerFramedSnapshot);

  useEffect(() => {
    if (!isFramed) return;
    try {
      window.top?.location.replace(window.location.href);
    } catch {
      // Cross-origin top navigation blocked by browser; opaque warning overlay stays visible.
    }
  }, [isFramed]);

  if (!isFramed) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 2147483647,
        display: "grid",
        placeItems: "center",
        padding: "24px",
        background: "#080c14",
        color: "#f8fafc",
        textAlign: "center",
      }}
    >
      <div style={{ maxWidth: 440, padding: 28, borderRadius: 18, background: "#0f1623", border: "1px solid rgba(248,250,252,.14)" }}>
        <h2 style={{ margin: "0 0 10px", fontSize: 18, fontWeight: 800 }}>已阻止外部框架嵌套</h2>
        <p style={{ margin: "0 0 18px", fontSize: 13.5, lineHeight: 1.65, color: "#94a3b8" }}>
          为防止点击劫持或套壳钓鱼，本站禁止在其他网站框架内嵌展示。请在新窗口中直接打开官方地址访问。
        </p>
        <a
          href={CANONICAL_HOME}
          target="_top"
          rel="noopener noreferrer"
          style={{
            display: "inline-block",
            padding: "10px 18px",
            borderRadius: 10,
            background: "#059669",
            color: "#ffffff",
            fontWeight: 700,
            textDecoration: "none",
          }}
        >
          直接前往官方站点
        </a>
      </div>
    </div>
  );
}
