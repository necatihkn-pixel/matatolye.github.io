import { cpSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const STATIC_ENTRIES = ["assets", "gorseller", "soru-deposu", "favicon.jpg"];

function copyStaticRuntimeDirs() {
  return {
    name: "matatolye-copy-static",
    closeBundle() {
      const distDir = path.resolve(rootDir, "dist");
      for (const entry of STATIC_ENTRIES) {
        const src = path.resolve(rootDir, entry);
        const dest = path.resolve(distDir, entry);
        if (existsSync(src)) {
          cpSync(src, dest, { recursive: true, force: true });
        }
      }
    }
  };
}

export default defineConfig({
  base: "./",
  publicDir: false,
  plugins: [copyStaticRuntimeDirs()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2022"
  }
});
