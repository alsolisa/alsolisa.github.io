"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

function scrollToCurrentHash() {
  if (!window.location.hash) return;
  let id = window.location.hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    // Keep raw id if malformed percent encoding
  }
  document.getElementById(id)?.scrollIntoView({ block: "start", behavior: "auto" });
}

function scrollToPageTop() {
  window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

export default function HashScrollRestorer() {
  const pathname = usePathname();
  const isFirstRenderRef = useRef(true);
  const isPopStateRef = useRef(false);
  const skipTopResetRef = useRef(false);

  useEffect(() => {
    const onPopState = () => {
      isPopStateRef.current = true;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Reset scroll to top immediately on every client-side route navigation without a hash
  useLayoutEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      skipTopResetRef.current = true;
      return;
    }
    const wasPop = isPopStateRef.current;
    isPopStateRef.current = false;
    if (window.location.hash || wasPop) {
      skipTopResetRef.current = true;
      return;
    }
    skipTopResetRef.current = false;
    scrollToPageTop();
  }, [pathname]);

  useEffect(() => {
    const timeouts: number[] = [];
    let firstFrame = 0;
    let secondFrame = 0;
    let observer: ResizeObserver | null = null;
    let observerTimeout = 0;

    function scheduleScroll() {
      if (!window.location.hash) return;
      firstFrame = window.requestAnimationFrame(() => {
        secondFrame = window.requestAnimationFrame(scrollToCurrentHash);
      });
      for (const delay of [120, 350, 800, 1600]) {
        timeouts.push(window.setTimeout(scrollToCurrentHash, delay));
      }
      document.fonts?.ready.then(scrollToCurrentHash).catch(() => {});
      observer?.disconnect();
      window.clearTimeout(observerTimeout);
      if ("ResizeObserver" in window) {
        observer = new ResizeObserver(scrollToCurrentHash);
        observer.observe(document.body);
        observerTimeout = window.setTimeout(() => observer?.disconnect(), 3000);
      }
    }

    if (window.location.hash) {
      scheduleScroll();
    } else if (!skipTopResetRef.current) {
      // Belt-and-suspenders top reset after React paint in case Next.js layout shifts
      firstFrame = window.requestAnimationFrame(() => {
        if (!window.location.hash && window.scrollY > 0) {
          scrollToPageTop();
        }
      });
    }

    window.addEventListener("hashchange", scheduleScroll);
    window.addEventListener("popstate", scheduleScroll);
    return () => {
      window.removeEventListener("hashchange", scheduleScroll);
      window.removeEventListener("popstate", scheduleScroll);
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
      for (const timeout of timeouts) window.clearTimeout(timeout);
      observer?.disconnect();
      window.clearTimeout(observerTimeout);
    };
  }, [pathname]);

  return null;
}
