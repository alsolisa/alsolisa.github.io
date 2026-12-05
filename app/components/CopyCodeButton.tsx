"use client";

import { useState } from "react";

export function CopyCodeButton({ code, hideCode = false }: { code: string; hideCode?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const temporary = document.createElement("textarea");
      temporary.value = code;
      temporary.setAttribute("readonly", "");
      temporary.style.position = "fixed";
      temporary.style.opacity = "0";
      document.body.appendChild(temporary);
      temporary.select();
      document.execCommand("copy");
      temporary.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div
      aria-label="优惠码"
      style={{ display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}
    >
      {!hideCode && (
        <code
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 15,
            fontWeight: 800,
            letterSpacing: "0.06em",
            color: "var(--ink)",
          }}
        >
          {code}
        </code>
      )}
      <button
        type="button"
        onClick={copyCode}
        aria-live="polite"
        className="a3-btn a3-btn-primary a3-btn-sm"
        style={{ minHeight: 30, padding: "0 12px", fontSize: 12 }}
      >
        {copied ? "已复制 ✓" : "复制优惠码"}
      </button>
    </div>
  );
}
