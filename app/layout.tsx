import type { Metadata, Viewport } from "next";
import "./site.css";
import StructuredData from "./components/StructuredData";
import HashScrollRestorer from "./components/HashScrollRestorer";
import AnonymousTelemetry from "./components/AnonymousTelemetry";

const isGitHubPages = process.env.GITHUB_PAGES === "true";
const publicBasePath = isGitHubPages ? "/digital-tools-guide" : "";

export const metadata: Metadata = {
  metadataBase: new URL(isGitHubPages ? "https://alsolisa.github.io" : "http://localhost:3000"),
  title: {
    default: "数字工具指南｜少而精、看明白再用",
    template: "%s｜数字工具指南",
  },
  description: "面向新手的数字工具产品库、上手教程与持续更新榜单：机场与四平台开源客户端、站内测速、AI 模型双榜、GamsGo 精选与今日情报。",
  referrer: "strict-origin-when-cross-origin",
  manifest: `${publicBasePath}/manifest.webmanifest`,
  openGraph: {
    type: "website",
    locale: "zh_CN",
    siteName: "数字工具指南",
    title: "数字工具指南｜少而精、看明白再用",
    description: "机场与四系统开源客户端、当前线路测速、AI 模型双榜、GamsGo 精选订阅与今日情报。",
    images: [{ url: `${publicBasePath}/og-live-proof-v19.jpg`, width: 1200, height: 630, alt: "数字工具指南" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "数字工具指南",
    description: "面向新手的数字工具库、实操教程、站内测速与 AI 模型双榜。",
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
  const siteUrl = isGitHubPages ? "https://alsolisa.github.io/digital-tools-guide/" : "http://localhost:3000/";
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "数字工具指南",
    url: siteUrl,
    inLanguage: "zh-CN",
    description: "面向新手的中文数字工具库、免费开源客户端、线路测速、AI 模型双榜与今日情报。",
    publisher: { "@type": "Organization", name: "数字工具指南", url: siteUrl },
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}search/?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body>
        <StructuredData data={websiteJsonLd} />
        <HashScrollRestorer />
        <AnonymousTelemetry />
        {children}
      </body>
    </html>
  );
}
