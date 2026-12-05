import Image from "next/image";

/**
 * Atlas 3.0 Flagship Visual Art Component
 * Uses high-resolution 3D studio renders where generated (`*-hero-v6.jpg`)
 * and unified daylight porcelain-glass studio SVGs for the remaining slots
 * (ready to swap in GPT-generated 3D renders with one line).
 */

export type EditorialSceneKind = "nodes" | "speedtest" | "benchmarks" | "subscriptions" | "oracle" | "resources" | "muse" | "intel";

const renderedImages: Partial<Record<EditorialSceneKind, string>> = {
  nodes: "/illustrations/nodes-hero-v6.jpg",
  speedtest: "/illustrations/speedtest-hero-v6.jpg",
  resources: "/illustrations/resources-hero-v6.jpg",
};

const basePath = process.env.GITHUB_PAGES === "true" ? "/digital-tools-guide" : "";

export function EditorialSceneArt({ kind, caption }: { kind: EditorialSceneKind; caption: string }) {
  const realImage = renderedImages[kind];

  if (realImage) {
    return (
      <figure className="a3-art-card">
        <Image
          src={`${basePath}${realImage}`}
          alt={caption}
          width={1536}
          height={1024}
          sizes="(max-width: 940px) 100vw, 46vw"
          style={{ width: "100%", height: "auto", display: "block" }}
          priority
          unoptimized
        />
        <figcaption>{caption}</figcaption>
      </figure>
    );
  }

  return (
    <figure className="a3-art-card">
      <svg viewBox="0 0 720 480" role="img" aria-label={caption} style={{ width: "100%", height: "auto" }}>
        <defs>
          <linearGradient id={`porcelain-${kind}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="55%" stopColor="#eff4f9" />
            <stop offset="100%" stopColor="#e6eef5" />
          </linearGradient>
          <linearGradient id={`jade-glass-${kind}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
          <linearGradient id={`sapphire-glass-${kind}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
          <linearGradient id={`titanium-${kind}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#dbe4ee" />
          </linearGradient>
          <filter id={`soft-shadow-${kind}`} x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="16" stdDeviation="16" floodColor="#0f172a" floodOpacity="0.1" />
          </filter>
        </defs>

        <rect width="720" height="480" fill={`url(#porcelain-${kind})`} />
        <ellipse cx="360" cy="410" rx="250" ry="26" fill="#0f172a" fillOpacity="0.06" />

        {kind === "benchmarks" && (
          <g filter={`url(#soft-shadow-${kind})`}>
            <rect x="86" y="94" width="254" height="288" rx="26" fill="#ffffff" fillOpacity="0.88" stroke="#cbd5e1" strokeWidth="1.5" />
            <rect x="114" y="130" width="108" height="10" rx="5" fill="#10b981" />
            <rect x="114" y="168" width="196" height="18" rx="9" fill={`url(#jade-glass-${kind})`} />
            <rect x="114" y="206" width="168" height="18" rx="9" fill="#10b981" fillOpacity="0.78" />
            <rect x="114" y="244" width="148" height="18" rx="9" fill="#10b981" fillOpacity="0.58" />
            <rect x="114" y="282" width="124" height="18" rx="9" fill="#10b981" fillOpacity="0.4" />
            <rect x="114" y="320" width="102" height="18" rx="9" fill="#10b981" fillOpacity="0.25" />

            <rect x="380" y="94" width="254" height="288" rx="26" fill="#ffffff" fillOpacity="0.88" stroke="#cbd5e1" strokeWidth="1.5" />
            <rect x="408" y="130" width="108" height="10" rx="5" fill="#2563eb" />
            <rect x="408" y="168" width="192" height="18" rx="9" fill={`url(#sapphire-glass-${kind})`} />
            <rect x="408" y="206" width="174" height="18" rx="9" fill="#38bdf8" fillOpacity="0.82" />
            <rect x="408" y="244" width="152" height="18" rx="9" fill="#38bdf8" fillOpacity="0.62" />
            <rect x="408" y="282" width="134" height="18" rx="9" fill="#38bdf8" fillOpacity="0.42" />
            <rect x="408" y="320" width="110" height="18" rx="9" fill="#38bdf8" fillOpacity="0.26" />
          </g>
        )}

        {kind === "subscriptions" && (
          <g filter={`url(#soft-shadow-${kind})`}>
            {[0, 1, 2].map((col) =>
              [0, 1].map((row) => {
                const isMain = col === 0 && row === 0;
                return (
                  <g key={`${col}-${row}`} transform={`translate(${94 + col * 184}, ${112 + row * 136})`}>
                    <rect
                      width="164"
                      height="114"
                      rx="20"
                      fill={isMain ? `url(#jade-glass-${kind})` : "#ffffff"}
                      fillOpacity={isMain ? "0.95" : "0.9"}
                      stroke={isMain ? "#10b981" : "#cbd5e1"}
                      strokeWidth="1.5"
                    />
                    <circle cx="32" cy="34" r="12" fill={isMain ? "#ffffff" : col === 1 ? "#38bdf8" : "#6366f1"} fillOpacity={isMain ? "0.9" : "0.85"} />
                    <rect x="54" y="28" width="76" height="10" rx="5" fill={isMain ? "#ffffff" : "#0f172a"} fillOpacity={isMain ? "0.85" : "0.22"} />
                    <rect x="20" y="66" width="120" height="8" rx="4" fill={isMain ? "#ffffff" : "#94a3b8"} fillOpacity="0.45" />
                    <rect x="20" y="84" width="78" height="8" rx="4" fill={isMain ? "#a7f3d0" : "#10b981"} fillOpacity="0.7" />
                  </g>
                );
              }),
            )}
          </g>
        )}

        {kind === "oracle" && (
          <g filter={`url(#soft-shadow-${kind})`}>
            <rect x="122" y="114" width="176" height="252" rx="24" fill={`url(#titanium-${kind})`} stroke="#94a3b8" strokeOpacity="0.5" strokeWidth="1.5" />
            <rect x="148" y="150" width="124" height="36" rx="10" fill="#ffffff" stroke="#cbd5e1" />
            <circle cx="170" cy="168" r="5.5" fill="#10b981" />
            <rect x="148" y="202" width="124" height="36" rx="10" fill="#ffffff" stroke="#cbd5e1" />
            <circle cx="170" cy="220" r="5.5" fill="#38bdf8" />
            <rect x="148" y="254" width="124" height="36" rx="10" fill="#ffffff" stroke="#cbd5e1" />
            <circle cx="170" cy="272" r="5.5" fill="#10b981" />
            <path d="M298 240 C364 240 378 176 446 176" fill="none" stroke="#10b981" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M298 240 C364 240 378 304 446 304" fill="none" stroke="#38bdf8" strokeWidth="3.5" strokeDasharray="7 7" strokeLinecap="round" />
            <polygon points="376,204 410,222 410,258 376,278 342,258 342,222" fill="#ffffff" stroke="#10b981" strokeWidth="3" />
            <path d="M363 241 l9 9 18-19" fill="none" stroke="#059669" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="448" y="130" width="150" height="94" rx="18" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
            <rect x="478" y="256" width="90" height="98" rx="20" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
          </g>
        )}

        {kind === "muse" && (
          <g filter={`url(#soft-shadow-${kind})`}>
            <rect x="108" y="134" width="166" height="212" rx="22" fill="#ffffff" fillOpacity="0.92" stroke="#cbd5e1" strokeWidth="1.5" />
            <circle cx="360" cy="240" r="78" fill="#ffffff" fillOpacity="0.9" stroke={`url(#jade-glass-${kind})`} strokeWidth="4" />
            <circle cx="360" cy="240" r="42" fill="#ecfdf5" stroke="#38bdf8" strokeWidth="2.5" />
            <polygon points="360,210 373,240 360,270 347,240" fill="#059669" />
            <rect x="470" y="148" width="142" height="48" rx="14" fill={`url(#jade-glass-${kind})`} />
            <rect x="470" y="216" width="142" height="48" rx="14" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
            <rect x="470" y="284" width="142" height="48" rx="14" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
          </g>
        )}

        {kind === "intel" && (
          <g filter={`url(#soft-shadow-${kind})`}>
            <rect x="86" y="100" width="256" height="280" rx="26" fill="#ffffff" fillOpacity="0.92" stroke="#fde68a" strokeWidth="2" />
            <rect x="110" y="132" width="208" height="64" rx="14" fill="#fffbeb" stroke="#fcd34d" />
            <circle cx="136" cy="164" r="10" fill="#f59e0b" />
            <rect x="160" y="154" width="128" height="9" rx="4.5" fill="#92400e" fillOpacity="0.45" />
            <rect x="160" y="172" width="84" height="7" rx="3.5" fill="#92400e" fillOpacity="0.22" />
            <rect x="110" y="212" width="208" height="64" rx="14" fill="#f8fafc" stroke="#e2e8f0" />
            <circle cx="136" cy="244" r="10" fill="#10b981" />
            <rect x="160" y="234" width="116" height="9" rx="4.5" fill="#0f172a" fillOpacity="0.35" />
            <rect x="160" y="252" width="76" height="7" rx="3.5" fill="#10b981" fillOpacity="0.55" />

            <rect x="378" y="100" width="256" height="280" rx="26" fill="#ffffff" fillOpacity="0.92" stroke="#a7f3d0" strokeWidth="2" />
            <rect x="402" y="132" width="208" height="76" rx="14" fill={`url(#jade-glass-${kind})`} />
            <rect x="424" y="156" width="116" height="9" rx="4.5" fill="#ffffff" />
            <rect x="424" y="176" width="152" height="7" rx="3.5" fill="#d1fae5" />
            <rect x="402" y="224" width="208" height="76" rx="14" fill="#f0f9ff" stroke="#bae6fd" />
            <rect x="424" y="248" width="134" height="9" rx="4.5" fill="#0369a1" fillOpacity="0.6" />
            <rect x="424" y="268" width="98" height="7" rx="3.5" fill="#38bdf8" fillOpacity="0.6" />
          </g>
        )}
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
