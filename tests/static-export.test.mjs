import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const root = path.resolve("out");
const basePath = "";

async function exists(file) {
  try { await access(file); return true; } catch { return false; }
}

async function htmlFiles(directory = root) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const full = path.join(directory, entry.name);
    return entry.isDirectory() ? htmlFiles(full) : entry.name.endsWith(".html") ? [full] : [];
  }));
  return nested.flat();
}

function exportedTarget(urlPath) {
  const withoutBase = urlPath.slice(basePath.length).split(/[?#]/)[0];
  const decoded = decodeURIComponent(withoutBase || "/");
  if (path.extname(decoded)) return path.join(root, decoded);
  return path.join(root, decoded, "index.html");
}

test("GitHub Pages 静态导出包含全部核心页面且不再生成已移除的 Muse/情报页", async () => {
  const routes = [
    "/", "/nodes/", "/speedtest/", "/benchmarks/", "/subscriptions/",
    "/resources/", "/oracle/",
    "/ai/", "/apps/", "/downloads/", "/stores/", "/status/",
    "/standards/", "/feedback/", "/about/", "/methodology/", "/search/", "/faq/", "/privacy/", "/disclosure/", "/changelog/",
  ];
  for (const route of routes) {
    assert.equal(await exists(path.join(root, route, "index.html")), true, `缺少导出页面 ${route}`);
  }
  for (const removed of ["muse/index.html", "muse/shop/index.html", "intel/index.html", "feed.json"]) {
    assert.equal(await exists(path.join(root, removed)), false, `不应继续导出已移除文件 ${removed}`);
  }
  for (const file of ["sitemap.xml", "robots.txt", "manifest.webmanifest", ".nojekyll", path.join(".well-known", "security.txt")]) {
    assert.equal(await exists(path.join(root, file)), true, `缺少公开文件 ${file}`);
  }
  for (const hero of ["nodes-hero-v6.jpg", "speedtest-hero-v6.jpg", "resources-hero-v6.jpg"]) {
    assert.equal(await exists(path.join(root, "illustrations", hero)), true, `缺少旗舰 3D 主视觉 ${hero}`);
  }
});

test("全部站内链接指向真实导出文件", async () => {
  for (const file of await htmlFiles()) {
    const html = await readFile(file, "utf8");
    const links = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/g)].map((match) => match[1]);
    for (const href of links) {
      if (href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("#")) continue;
      assert.equal(href.startsWith("/"), true, `${path.relative(root, file)} 存在异常相对链接：${href}`);
      assert.equal(await exists(exportedTarget(href)), true, `${href} 没有对应的静态页面或文件`);
    }
  }
});

test("全部导出页面满足基础 SEO、可访问性与外链安全门禁", async () => {
  for (const file of await htmlFiles()) {
    const html = await readFile(file, "utf8");
    const relative = path.relative(root, file);
    assert.match(html, /<html[^>]*\blang="zh-CN"/i, `${relative} 缺少中文语言标记`);
    assert.match(html, /<title>[^<]+<\/title>/i, `${relative} 缺少页面标题`);
    assert.match(html, /<meta[^>]*\bname="description"[^>]*\bcontent="[^"]+"/i, `${relative} 缺少页面说明`);
    assert.match(html, /<meta[^>]*\bhttp-equiv="Content-Security-Policy"[^>]*\bupgrade-insecure-requests/i, `${relative} 缺少严格前端 CSP 声明`);
    assert.match(html, /<meta[^>]*\bname="referrer"[^>]*\bcontent="strict-origin-when-cross-origin"/i, `${relative} 缺少安全 Referrer-Policy`);
    assert.doesNotMatch(html, /unsafe-eval|otpauth:\/\/|pbkdf2_sha256\$/i, `${relative} 包含不安全指令或敏感凭据`);
    assert.equal((html.match(/<h1\b/gi) || []).length, 1, `${relative} 必须且只能有一个 H1`);

    const ids = [...html.matchAll(/\bid="([^"]+)"/gi)].map((match) => match[1]);
    assert.equal(new Set(ids).size, ids.length, `${relative} 存在重复 ID`);

    for (const image of html.match(/<img\b[^>]*>/gi) || []) {
      assert.match(image, /\balt="[^"]*"/i, `${relative} 的图片缺少 alt`);
    }
    for (const anchor of html.match(/<a\b[^>]*\btarget="_blank"[^>]*>/gi) || []) {
      const rel = anchor.match(/\brel="([^"]+)"/i)?.[1] || "";
      assert.match(rel, /(?:^|\s)noopener(?:\s|$)/i, `${relative} 的新窗口链接缺少 noopener`);
    }

    if (!["404.html", path.join("404", "index.html"), path.join("_not-found", "index.html")].includes(relative)) {
      assert.match(html, /<link[^>]*\brel="canonical"[^>]*\bhref="https:\/\/alsolisa\.github\.io\//i, `${relative} 缺少规范网址`);
    }
  }
});

test("静态包不包含旧机场残留、私有敏感链接或管理员后台入口", async () => {
  assert.equal(await exists(path.join(root, "admin", "index.html")), false, "静态公开包绝不能包含 /admin 页面");
  for (const route of ["index.html", path.join("nodes", "index.html"), path.join("resources", "index.html"), path.join("oracle", "index.html")]) {
    const html = await readFile(path.join(root, route), "utf8");
    assert.doesNotMatch(html, /悠兔|BoostNet|WgetCloud|tagss\.pro|modal\.com\/apps\/malei|cloud\.oracle\.com\/networking\/vcns|go\.88lin\.eu\.org/, `${route} 包含禁止残留内容`);
    assert.doesNotMatch(html, /href=["'][^"']*\/admin\b/i, `${route} 绝不能暴露 /admin 入口`);
  }
});
