import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";

const files = readdirSync(".")
  .filter((f) => f.endsWith(".js") || f.endsWith(".mjs"))
  .sort();

let failed = false;
for (const file of files) {
  const res = spawnSync(process.execPath, ["--check", file], { stdio: "inherit" });
  if (res.status !== 0) failed = true;
}

if (failed) process.exit(1);
console.log(`Syntax OK (${files.length} files checked).`);
