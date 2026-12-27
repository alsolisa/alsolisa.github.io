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
  ["AI 模型榜单", "/benchmarks"],
  ["AI 入门教程", "/ai"],
  ["免费云服务器", "/oracle"],
] as const;

const allDrawerLinks = [
  ["首页", "/", "核心栏目导航与榜单快照"],
  ["AI 共享订阅", "/subscriptions", "10 款主力 AI 实时低价"],
  ["AI 榜单", "/benchmarks", "30 款模型自动跑分图"],
  ["AI 入门教程", "/ai", "5 款常用 AI 对比与上手"],
  ["免费云服务器", "/oracle", "Oracle 免费额度与安全加固"],
  ["同步状态", "/status", "公开价格与入口状态"],
  ["站内搜索", "/search", "快速查教程与工具说明"],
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
            <span className="a3-brand-badge" aria-hidden="true">数</span>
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
          <nav className="a3-subnav-inner" aria-label="专题子栏目">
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
        <Link href="/benchmarks" prefetch={false} aria-current={pathMatches(pathname, "/benchmarks") ? "page" : undefined}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 20V10M12 20V4M6 20v-6" />
          </svg>
          <span>榜单</span>
        </Link>
        <Link href="/subscriptions" prefetch={false} aria-current={pathMatches(pathname, "/subscriptions") ? "page" : undefined}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
          </svg>
          <span>订阅</span>
        </Link>
        <Link href="/ai" prefetch={false} aria-current={pathMatches(pathname, "/ai") ? "page" : undefined}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3 2 9l10 6 10-6-10-6Z" />
            <path d="m2 15 10 6 10-6" />
          </svg>
          <span>教程</span>
        </Link>
        <Link href="/oracle" prefetch={false} aria-current={pathMatches(pathname, "/oracle") ? "page" : undefined}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="2" y="4" width="20" height="7" rx="2" />
            <rect x="2" y="13" width="20" height="7" rx="2" />
            <path d="M6 7.5h.01M6 16.5h.01" />
          </svg>
          <span>云主机</span>
        </Link>
      </nav>
    </>
  );
}
