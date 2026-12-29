import { cpSync, createReadStream, existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(rootDir, "frontend");
const databaseDir = path.resolve(rootDir, "database");
const distDir = path.resolve(rootDir, "dist");

const STATIC_MAPPINGS = [
  [path.resolve(frontendDir, "assets"), path.resolve(distDir, "assets")],
  [path.resolve(frontendDir, "gorseller"), path.resolve(distDir, "gorseller")],
  [path.resolve(frontendDir, "favicon.jpg"), path.resolve(distDir, "favicon.jpg")],
  [path.resolve(databaseDir, "soru-deposu"), path.resolve(distDir, "soru-deposu")]
];

const MIME_TYPES = {
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml"
};

function matatolyeStaticPlugin() {
  return {
    name: "matatolye-static-layers",
    configureServer(server) {
      const repoDir = path.resolve(databaseDir, "soru-deposu");
      server.middlewares.use("/soru-deposu", (req, res, next) => {
        const clean = decodeURIComponent((req.url || "/").split("?")[0]);
        const target = path.resolve(repoDir, "." + clean);
        if (!target.startsWith(repoDir) || !existsSync(target) || !statSync(target).isFile()) {
          return next();
        }
        const ext = path.extname(target).toLowerCase();
        if (MIME_TYPES[ext]) res.setHeader("Content-Type", MIME_TYPES[ext]);
        createReadStream(target).pipe(res);
      });
    },
    closeBundle() {
      for (const [src, dest] of STATIC_MAPPINGS) {
        if (existsSync(src)) {
          cpSync(src, dest, { recursive: true, force: true });
        }
      }
    }
  };
}

export default defineConfig({
  root: frontendDir,
  envDir: rootDir,
  base: "./",
  publicDir: false,
  plugins: [matatolyeStaticPlugin()],
  server: {
    fs: {
      allow: [rootDir]
    }
  },
  build: {
    outDir: distDir,
    emptyOutDir: true,
    target: "es2022"
  }
});
