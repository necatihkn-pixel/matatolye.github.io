import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const TARGET_DIRS = ["frontend/js", "backend", "scripts"];
const files = ["vite.config.js"].filter((f) => existsSync(f));

for (const dir of TARGET_DIRS) {
  if (!existsSync(dir)) continue;
  for (const name of readdirSync(dir)) {
    if (name.endsWith(".js") || name.endsWith(".mjs")) {
      files.push(path.join(dir, name));
    }
  }
}

files.sort();

let failed = false;
for (const file of files) {
  const res = spawnSync(process.execPath, ["--check", file], { stdio: "inherit" });
  if (res.status !== 0) failed = true;
}

if (failed) process.exit(1);
console.log(`Syntax OK (${files.length} files checked).`);
