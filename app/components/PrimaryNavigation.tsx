"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import ThemeToggle from "./ThemeToggle";

export type NavigationItem = readonly [label: string, href: string, matchers?: readonly string[]];

function pathMatches(pathname: string, href: string) {
  if (href.includes("#")) return false;
  if (href === "/") return pathname === "/";
  const cleanHref = href.split("#")[0];
  if (!cleanHref) return false;
  return pathname === cleanHref || pathname.startsWith(`${cleanHref}/`);
}

function isCurrentPath(pathname: string, href: string, matchers: readonly string[] = []) {
  return pathMatches(pathname, href) || matchers.some((matcher) => pathMatches(pathname, matcher));
}

const subChannelItems = [
  ["AI 共享订阅", "/subscriptions"],
  ["自由模型与生图", "/resources"],
  ["永久免费云服务器", "/oracle"],
  ["Muse 助手与额度", "/muse"],
  ["常用应用", "/apps"],
  ["下载中心", "/downloads"],
] as const;

const allDrawerLinks = [
  ["首页", "/", "全站 10 大栏目地图"],
  ["机场与客户端", "/nodes", "西部数据 / 奶昔与开源软件"],
  ["线路测速", "/speedtest", "测下载上传与延迟"],
  ["AI 共享订阅", "/subscriptions", "10 款主力 AI 实时低价"],
  ["AI 榜单", "/benchmarks", "30 款模型自动跑分图"],
  ["自由模型与生图", "/resources", "5 款 API / 验卡 / 会员横评"],
  ["今日情报", "/intel", "硬核免费额度与 AI 前沿"],
  ["永久免费云服务器", "/oracle", "每月 10TB 流量教程"],
  ["Muse 助手与额度", "/muse", "云端干活案例与注册法"],
  ["常用应用", "/apps", "YouTube / X / TikTok 正版"],
  ["下载中心", "/downloads", "四系统官方直链与校验"],
  ["站内搜索", "/search", "快速查任意教程与工具"],
] as const;

export default function PrimaryNavigation({ items }: { items: readonly NavigationItem[] }) {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const showSubNav = subChannelItems.some(([, href]) => pathMatches(pathname, href));

  useEffect(() => {
    dialogRef.current?.close();
  }, [pathname]);

  return (
    <>
      <header className="a3-header">
        <div className="a3-header-inner">
          <Link className="a3-brand" href="/" prefetch={false}>
            <span className="a3-brand-badge">数</span>
            <span className="a3-brand-text">
              <strong>数字工具指南</strong>
              <small>少而精 · 看明白再用</small>
            </span>
          </Link>

          <nav className="a3-nav" aria-label="全站导航">
            {items.map(([label, href, matchers]) => (
              <Link
                href={href}
                key={href}
                prefetch={false}
                aria-current={isCurrentPath(pathname, href, matchers) ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
          </nav>

          <div className="a3-header-actions">
            <Link className="a3-icon-btn" href="/search" prefetch={false} aria-label="搜索本站内容">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <span>搜索</span>
            </Link>
            <ThemeToggle />
            <button
              className="a3-icon-btn a3-mobile-trigger"
              type="button"
              onClick={() => dialogRef.current?.showModal()}
              aria-haspopup="dialog"
              aria-label="打开全部页面菜单"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
              <span>更多</span>
            </button>
          </div>
        </div>
      </header>

      <dialog
        className="a3-drawer-dialog"
        ref={dialogRef}
        aria-label="全部页面导航"
        onClick={(event) => {
          if (event.target === dialogRef.current) dialogRef.current.close();
        }}
      >
        <div className="a3-drawer-body">
          <div className="a3-drawer-head">
            <div>
              <strong style={{ display: "block", fontSize: 16 }}>全部栏目</strong>
              <small style={{ fontSize: 12, color: "var(--ink-3)" }}>选一项马上直达</small>
            </div>
            <button
              type="button"
              className="a3-icon-btn"
              onClick={() => dialogRef.current?.close()}
              aria-label="关闭菜单"
            >
              ×
            </button>
          </div>

          <nav className="a3-drawer-grid" aria-label="手机端全部导航">
            {allDrawerLinks.map(([label, href, hint]) => (
              <Link
                href={href}
                key={href}
                prefetch={false}
                aria-current={pathMatches(pathname, href) ? "page" : undefined}
              >
                <span style={{ display: "grid", gap: 2 }}>
                  <span>{label}</span>
                  <small style={{ fontSize: 11.5, fontWeight: 500, color: "var(--ink-3)" }}>{hint}</small>
                </span>
                <span aria-hidden="true" style={{ opacity: 0.45 }}>→</span>
              </Link>
            ))}
          </nav>
        </div>
      </dialog>

      {showSubNav && (
        <div className="a3-subnav">
          <nav className="a3-subnav-inner" aria-label="AI 与专题子栏目">
            {subChannelItems.map(([label, href]) => (
              <Link
                href={href}
                key={href}
                prefetch={false}
                aria-current={pathMatches(pathname, href) ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      )}

      <nav className="a3-mobile-dock" aria-label="手机快捷导航">
        <Link href="/" prefetch={false} aria-current={pathname === "/" ? "page" : undefined}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
            <path d="M9 22V12h6v10" />
          </svg>
          <span>首页</span>
        </Link>
        <Link href="/nodes" prefetch={false} aria-current={pathMatches(pathname, "/nodes") ? "page" : undefined}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
          </svg>
          <span>机场</span>
        </Link>
        <Link href="/speedtest" prefetch={false} aria-current={pathMatches(pathname, "/speedtest") ? "page" : undefined}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 14l4-4" />
            <path d="M3.34 19a10 10 0 1 1 17.32 0" />
          </svg>
          <span>测速</span>
        </Link>
        <Link href="/benchmarks" prefetch={false} aria-current={pathMatches(pathname, "/benchmarks") ? "page" : undefined}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 20V10M12 20V4M6 20v-6" />
          </svg>
          <span>榜单</span>
        </Link>
        <Link href="/intel" prefetch={false} aria-current={pathMatches(pathname, "/intel") ? "page" : undefined}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />
          </svg>
          <span>情报</span>
        </Link>
      </nav>
    </>
  );
}
