import { spawnSync } from "node:child_process";
import path from "node:path";
import { copyFileSync } from "node:fs";

const executable = process.execPath;
const nextCli = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");

const result = spawnSync(executable, [nextCli, "build"], {
  stdio: "inherit",
  env: { ...process.env, GITHUB_PAGES: "true" },
});

if (result.error) throw result.error;
if ((result.status ?? 1) !== 0) process.exit(result.status ?? 1);

copyFileSync("public/.assetsignore", "out/.assetsignore");
