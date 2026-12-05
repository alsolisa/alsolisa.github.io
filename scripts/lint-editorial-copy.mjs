import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const editorialFiles = [
  "app/page.tsx",
  "app/layout.tsx",
  "app/nodes/page.tsx",
  "app/speedtest/page.tsx",
  "app/benchmarks/page.tsx",
  "app/subscriptions/page.tsx",
  "app/resources/page.tsx",
  "app/oracle/page.tsx",
  "app/muse/page.tsx",
  "app/intel/page.tsx",
];

const forbidden = [
  { pattern: /赋能|颠覆|一站式|无缝衔接|极致体验|海量资源|轻松实现|智能升级|全生态|闭环/g, reason: "空泛 AI/营销腔词" },
  { pattern: /打开我的推广购买页|推广入口已自动核验|推广码已保留/g, reason: "面向内部的推广核验文案" },
  { pattern: /悠兔|BoostNet|WgetCloud|TAG\s*商店/g, reason: "已移除旧机场残留" },
  { pattern: /14\.99\s*元.*充满|保证充满/g, reason: "未核实的 Muse 充值承诺" },
  { pattern: /go\.88lin\.eu\.org/g, reason: "禁止收录的 VIP 解析地址" },
];

const failures = [];

for (const relative of editorialFiles) {
  const source = await readFile(path.join(root, relative), "utf8");
  for (const rule of forbidden) {
    for (const match of source.matchAll(rule.pattern)) {
      const line = source.slice(0, match.index).split("\n").length;
      failures.push(`${relative}:${line} ${rule.reason}：${match[0]}`);
    }
  }
}

const siteCss = await readFile(path.join(root, "app/site.css"), "utf8");
if (!siteCss.includes('@import "./atlas-v3.css"')) {
  failures.push("app/site.css 缺少 Atlas 3.0 主设计样式入口");
}

for (const heroAsset of ["nodes-hero-v6.jpg", "speedtest-hero-v6.jpg", "resources-hero-v6.jpg"]) {
  const assetPath = path.join(root, "public", "illustrations", heroAsset);
  const info = await stat(assetPath).catch(() => null);
  if (!info || info.size < 20_000) {
    failures.push(`缺少旗舰视觉资源：public/illustrations/${heroAsset}`);
  }
}

const catalog = await readFile(path.join(root, "data/catalog.ts"), "utf8");
const manualReviewDate = catalog.match(/const checkedAt = "(\d{4}-\d{2}-\d{2})"/)?.[1];
if (!manualReviewDate) {
  failures.push("data/catalog.ts 缺少人工复核日期");
} else {
  const ageDays = Math.floor((Date.now() - Date.parse(`${manualReviewDate}T00:00:00+08:00`)) / 86_400_000);
  if (ageDays < 0 || ageDays > 45) failures.push(`人工编辑资料已 ${ageDays} 天未复核；发布上限为 45 天`);
}

if (failures.length) {
  console.error("内容与视觉门禁未通过：");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`内容与视觉门禁通过：已校验 ${editorialFiles.length} 个核心页面、3 张旗舰 3D 主视觉与无旧机场/AI 腔规则（复核日 ${manualReviewDate}）。`);
