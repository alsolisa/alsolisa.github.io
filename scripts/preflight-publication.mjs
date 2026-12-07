import { execFile } from "node:child_process";
import { readFile, stat } from "node:fs/promises";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const secretPatterns = [
  { label: "OpenAI API 密钥", pattern: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/ },
  { label: "GitHub 访问令牌", pattern: /\b(?:ghp|github_pat)_[A-Za-z0-9_]{20,}\b/ },
  { label: "AWS 访问密钥", pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { label: "Google API 密钥", pattern: /\bAIza[0-9A-Za-z_-]{30,}\b/ },
  { label: "私钥", pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { label: "Bearer 令牌", pattern: /Authorization\s*:\s*Bearer\s+["']?[A-Za-z0-9._-]{20,}/i },
  { label: "个人 Modal 私有后台链接", pattern: /modal\.com\/apps\/malei/i },
  { label: "Oracle 登录后大阪 VCN 控制台链接", pattern: /cloud\.oracle\.com\/networking\/vcns/i },
  { label: "Telegram / Automata 连接器私有密钥", pattern: /automata[^\n]{0,40}(?:token|secret|key)\s*[:=]\s*["']?[A-Za-z0-9_-]{16,}/i },
  { label: "Telegram api_hash 凭据", pattern: /\bapi_hash\s*[:=]\s*["'][0-9a-f]{32}["']/i },
  { label: "Cloudflare API 令牌", pattern: /\bcf(?:ut|at)_[A-Za-z0-9_-]{20,}\b/ },
  { label: "TOTP 2FA 密钥链接", pattern: /otpauth:\/\/totp\//i },
  { label: "PBKDF2 密码哈希", pattern: /pbkdf2_sha256\$\d+\$[0-9a-f]{32,}\$[0-9a-f]{64}/i },
  { label: "个人隐私子域名前缀", pattern: new RegExp(["1502608", "7259ml"].join(""), "i") },
];

const scannableExtensions = new Set([".cjs", ".css", ".env", ".html", ".js", ".json", ".jsx", ".md", ".mjs", ".scss", ".svg", ".toml", ".ts", ".tsx", ".txt", ".xml", ".yaml", ".yml"]);

async function scanPublishableTextForSecrets(rootUrl) {
  const rootPath = fileURLToPath(rootUrl);
  const { stdout } = await execFileAsync("git", ["ls-files", "-co", "--exclude-standard", "-z"], {
    cwd: rootPath,
    encoding: "utf8",
    maxBuffer: 8 * 1024 * 1024,
  });
  const findings = [];
  for (const relativePath of stdout.split("\0").filter(Boolean)) {
    const normalized = relativePath.replaceAll("\\", "/");
    if (normalized.startsWith("docs/gpt-handoff/")) continue;
    const filename = normalized.split("/").at(-1) || "";
    if (!scannableExtensions.has(extname(filename).toLowerCase()) && !filename.startsWith(".env")) continue;
    const fileUrl = new URL(normalized, rootUrl);
    let fileInfo;
    try {
      fileInfo = await stat(fileUrl);
    } catch (err) {
      if (err?.code === "ENOENT") continue;
      throw err;
    }
    if (fileInfo.size > 2 * 1024 * 1024) continue;
    const source = await readFile(fileUrl, "utf8");
    for (const candidate of secretPatterns) {
      if (candidate.pattern.test(source)) findings.push({ file: normalized, label: candidate.label });
    }
  }
  return findings;
}

const root = new URL("../", import.meta.url);
const [airports, clients, gamsgo, aiResources, promotionManifest] = await Promise.all([
  readFile(new URL("data/airports-v2.json", root), "utf8").then(JSON.parse),
  readFile(new URL("data/clients-v2.json", root), "utf8").then(JSON.parse),
  readFile(new URL("data/gamsgo-v2.json", root), "utf8").then(JSON.parse),
  readFile(new URL("data/ai-resources.json", root), "utf8").then(JSON.parse),
  readFile(new URL("data/promotion-links.json", root), "utf8").then(JSON.parse),
]);

const failures = [];

try {
  const secretFindings = await scanPublishableTextForSecrets(root);
  for (const finding of secretFindings) failures.push(`${finding.file} 疑似包含${finding.label}，禁止发布`);
} catch {
  failures.push("无法完成敏感信息与私有链接扫描，禁止发布");
}

// 1. Airports strictly WestData + Nexitally only
const airportIds = airports.map((item) => item.id).sort();
if (airportIds.length !== 2 || airportIds[0] !== "nexitally" || airportIds[1] !== "westdata") {
  failures.push(`机场数据必须且只能包含 westdata 与 nexitally，当前为：${airportIds.join(", ")}`);
}

// 2. Clients cover all 4 platforms (Windows, Mac, iOS single + Android FlClash & Clash Meta for Android)
const platformIds = [...new Set(clients.map((item) => item.platformId))].sort();
if (platformIds.join(",") !== "android,ios,macos,windows") {
  failures.push(`开源客户端必须覆盖四个平台，当前为：${platformIds.join(", ")}`);
}
for (const c of clients) {
  if (!c.isFreeAndOpenSource) failures.push(`客户端 ${c.name} 不是免费开源软件`);
}

// 3. GamsGo AI catalog strictly matches the 10 curated AI subscriptions and EVERY buy link carries affiliate code BTzCM
const expectedGamsgoSlugs = [
  "chatgpt",
  "claude",
  "codex",
  "cursor",
  "gemini",
  "gemini-recharge",
  "google-antigravity",
  "grok",
  "grok-bot",
  "perplexity",
];
const gamsgoSlugs = gamsgo.map((item) => item.slug).sort();
if (gamsgoSlugs.join(",") !== expectedGamsgoSlugs.join(",")) {
  failures.push(`GamsGo AI 订阅清单必须为指定 10 款，当前为：${gamsgoSlugs.join(", ")}`);
}
for (const offer of gamsgo) {
  if (!offer.links?.affiliateUrl || !offer.links.affiliateUrl.includes("BTzCM")) {
    failures.push(`GamsGo 商品 ${offer.name} 主推广链接缺少推广码 BTzCM`);
  }
  for (const sku of offer.skus || []) {
    if (!sku.buyUrl || !sku.buyUrl.includes("BTzCM")) {
      failures.push(`GamsGo 商品 ${offer.name} 规格 ${sku.durationLabel}/${sku.variantLabel} 购买链接缺少推广码 BTzCM`);
    }
  }
}

// 4. AI Resources strictly 5 curated items + mandatory referral codes preserved
if (aiResources.length !== 5) {
  failures.push(`AI 模型与生成资源当前数量为 ${aiResources.length}，预期 5 项`);
}
const requiredResourceReferrals = {
  unlid: "exjqa3xd",
  experiential: "pnzcvc0y",
  venice: "sXiiDk",
};
for (const [id, code] of Object.entries(requiredResourceReferrals)) {
  const item = aiResources.find((entry) => entry.id === id);
  if (!item || !item.links?.affiliateEnabled || !item.links?.affiliateUrl?.includes(code)) {
    failures.push(`自由模型资源 ${id} 缺少必需推广码 ${code}`);
  }
}

// 5. Promotion links strictly clean (no old removed airports)
for (const link of promotionManifest.links || []) {
  if (["youtu", "boostnet", "tag", "wgetcloud"].includes(link.id)) {
    failures.push(`推广清单仍残留旧机场：${link.id}`);
  }
}

// 7. Public navigation & search index MUST NEVER expose /admin or private stats links
const publicNavChecks = [
  "app/components/PrimaryNavigation.tsx",
  "app/components/SiteChrome.tsx",
  "app/page.tsx",
  "data/search-index.ts",
];
for (const rel of publicNavChecks) {
  const txt = await readFile(new URL(rel, root), "utf8");
  if (/href\s*[:=]\s*["'`][^"'`]*\/admin\b/i.test(txt)) {
    failures.push(`${rel} 疑似在公开界面暴露 /admin 管理入口，禁止发布`);
  }
}

if (failures.length) {
  console.error("发布前安全与数据检查未通过：");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`发布前安全与数据检查通过：${airports.length} 家机场、${clients.length} 平台单开源客户端、${gamsgo.length} 款 GamsGo 精选、${aiResources.length} 项 AI 资源均无敏感信息泄露。`);
