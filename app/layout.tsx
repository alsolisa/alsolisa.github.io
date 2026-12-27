import type { Metadata, Viewport } from "next";
import "./site.css";
import StructuredData from "./components/StructuredData";
import HashScrollRestorer from "./components/HashScrollRestorer";
import AnonymousTelemetry from "./components/AnonymousTelemetry";
import FrameGuard from "./components/FrameGuard";

const isGitHubPages = process.env.GITHUB_PAGES === "true";
const publicBasePath = "";

function buildPublicMetaCsp(): string {
  const connectSources = [
    "'self'",
    "https://api.gamsgo2.com",
  ];
  const telemetryEndpoint = process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT || "";
  if (telemetryEndpoint) {
    try {
      const origin = new URL(telemetryEndpoint).origin;
      if (origin && !connectSources.includes(origin)) connectSources.push(origin);
    } catch {
      // Ignore malformed build-time telemetry URL
    }
  }
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${connectSources.join(" ")}`,
    "media-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
}

const publicMetaCsp = buildPublicMetaCsp();

export const metadata: Metadata = {
  metadataBase: new URL(isGitHubPages ? "https://alsolisa.github.io" : "http://localhost:3000"),
  title: {
    default: "数字工具指南｜AI 榜单、共享订阅与云工具科普",
    template: "%s｜数字工具指南",
  },
  description: "面向新手的数字工具资料站：持续更新的 AI 模型双榜、GamsGo 精选 AI 共享订阅、常用 AI 使用教程与免费云服务器学习避坑指南。",
  referrer: "strict-origin-when-cross-origin",
  manifest: `${publicBasePath}/manifest.webmanifest`,
  openGraph: {
    type: "website",
    locale: "zh_CN",
    siteName: "数字工具指南",
    title: "数字工具指南｜AI 榜单、共享订阅与云工具科普",
    description: "AI 模型双榜、GamsGo 精选 AI 订阅、AI 入门教程与永久免费云服务器学习指南。",
    images: [{ url: `${publicBasePath}/og-live-proof-v19.jpg`, width: 1200, height: 630, alt: "数字工具指南" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "数字工具指南",
    description: "面向新手的 AI 模型双榜、AI 共享订阅与免费云服务器工具科普。",
    images: [`${publicBasePath}/og-live-proof-v19.jpg`],
  },
  icons: {
    icon: [
      { url: `${publicBasePath}/favicon.svg`, type: "image/svg+xml" },
      { url: `${publicBasePath}/icon-192.png`, type: "image/png", sizes: "192x192" },
      { url: `${publicBasePath}/icon-512.png`, type: "image/png", sizes: "512x512" },
    ],
    shortcut: `${publicBasePath}/favicon.svg`,
    apple: [{ url: `${publicBasePath}/icon-192.png`, type: "image/png", sizes: "192x192" }],
  },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "数字工具指南" },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#080c14" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const siteUrl = isGitHubPages ? "https://alsolisa.github.io/" : "http://localhost:3000/";
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "数字工具指南",
    url: siteUrl,
    inLanguage: "zh-CN",
    description: "面向新手的中文 AI 模型双榜、AI 共享订阅与免费云服务器学习指南。",
    publisher: { "@type": "Organization", name: "数字工具指南", url: siteUrl },
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}search/?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <meta httpEquiv="Content-Security-Policy" content={publicMetaCsp} />
      </head>
      <body>
        <FrameGuard />
        <StructuredData data={websiteJsonLd} />
        <HashScrollRestorer />
        <AnonymousTelemetry />
        {children}
      </body>
    </html>
  );
}
