/**
 * Staging Deployment Packager — Shivanjali Wellness
 * Copies ONLY clean static production files into dist/ using Node.js built-ins only.
 * Usage: node scripts/build-dist.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(PROJECT_ROOT, "dist");

const ROOT_FILES = ["index.html", "404.html", "sitemap.xml", "robots.txt"];
const PAGE_DIRS = [
  "about",
  "services",
  "ladies-salon",
  "mens-salon",
  "makeup",
  "bridal-makeup",
  "facial",
  "skin-treatment",
  "hair-treatment",
  "spa-wellness",
  "packages",
  "membership",
  "contact",
];
const ASSET_DIRS = ["assets", "components", "data"];

const IGNORED_BASENAMES = new Set([".gitkeep", ".DS_Store", "Thumbs.db"]);
const TEXT_EXTENSIONS = new Set([".html", ".css", ".js", ".mjs", ".json", ".xml", ".txt"]);

function copyFilteredRecursive(src, dest, stats) {
  const entryStat = fs.statSync(src);
  const name = path.basename(src);
  if (IGNORED_BASENAMES.has(name)) return;

  if (entryStat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const child of fs.readdirSync(src)) {
      copyFilteredRecursive(path.join(src, child), path.join(dest, child), stats);
    }
    return;
  }

  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  stats.files += 1;
  stats.bytes += entryStat.size;

  const ext = path.extname(dest).toLowerCase();
  if (TEXT_EXTENSIONS.has(ext)) {
    const content = fs.readFileSync(dest, "utf8");
    if (/(localhost|127\.0\.0\.1)/i.test(content)) {
      stats.localRefs.push(path.relative(DIST_DIR, dest));
    }
  }
}

function main() {
  if (fs.existsSync(DIST_DIR)) {
    fs.rmSync(DIST_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(DIST_DIR, { recursive: true });

  const stats = { files: 0, bytes: 0, missing: [], localRefs: [] };

  for (const file of ROOT_FILES) {
    const src = path.join(PROJECT_ROOT, file);
    if (!fs.existsSync(src)) {
      stats.missing.push(file);
      continue;
    }
    copyFilteredRecursive(src, path.join(DIST_DIR, file), stats);
  }

  for (const dir of PAGE_DIRS) {
    const src = path.join(PROJECT_ROOT, dir, "index.html");
    if (!fs.existsSync(src)) {
      stats.missing.push(`${dir}/index.html`);
      continue;
    }
    copyFilteredRecursive(src, path.join(DIST_DIR, dir, "index.html"), stats);
  }

  for (const dir of ASSET_DIRS) {
    const src = path.join(PROJECT_ROOT, dir);
    if (!fs.existsSync(src)) {
      stats.missing.push(dir);
      continue;
    }
    copyFilteredRecursive(src, path.join(DIST_DIR, dir), stats);
  }

  if (stats.missing.length > 0) {
    console.error("[ERROR] Missing required production files:", stats.missing.join(", "));
    process.exitCode = 1;
    return;
  }

  if (stats.localRefs.length > 0) {
    console.error("[ERROR] Development localhost/127.0.0.1 references detected in dist:", stats.localRefs.join(", "));
    process.exitCode = 1;
    return;
  }

  const kb = (stats.bytes / 1024).toFixed(1);
  console.log(`[DIST READY] Built ${DIST_DIR} (${stats.files} clean production files, ${kb} KB total, 0 localhost refs).`);
}

main();
