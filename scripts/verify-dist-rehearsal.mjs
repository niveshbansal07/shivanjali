/**
 * Complete Dist Build & Pre-Launch Security/Asset Rehearsal Auditor — Shivanjali Wellness
 * Uses Node.js built-in modules ONLY.
 * Usage: node scripts/verify-dist-rehearsal.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(PROJECT_ROOT, "dist");

const PRIVATE_ENTRIES = [".git", ".gitignore", "docs", "scripts", "pages", "redirects.json", "README.md"];

function walkFiles(dir) {
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out = out.concat(walkFiles(full));
    else out.push(full);
  }
  return out;
}

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error("[ERROR] dist/ does not exist. Run node scripts/build-dist.mjs first.");
    process.exitCode = 1;
    return;
  }

  const issues = [];

  // 1. Private/dev exposure check
  for (const entry of PRIVATE_ENTRIES) {
    if (fs.existsSync(path.join(DIST_DIR, entry))) {
      issues.push(`Private/dev entry exposed in dist/: ${entry}`);
    }
  }

  // 2. Inventory & Payload sizes by asset type
  const allFiles = walkFiles(DIST_DIR);
  const byType = new Map();
  let totalBytes = 0;

  for (const filePath of allFiles) {
    const stat = fs.statSync(filePath);
    totalBytes += stat.size;
    const ext = path.extname(filePath).toLowerCase() || "(none)";
    const cur = byType.get(ext) || { count: 0, bytes: 0 };
    cur.count += 1;
    cur.bytes += stat.size;
    byType.set(ext, cur);
  }

  // 3. Pricing, packages, membership & contact data integrity inside dist/
  const svc = JSON.parse(fs.readFileSync(path.join(DIST_DIR, "data", "services.json"), "utf8"));
  const pkg = JSON.parse(fs.readFileSync(path.join(DIST_DIR, "data", "packages.json"), "utf8"));
  const mem = JSON.parse(fs.readFileSync(path.join(DIST_DIR, "data", "memberships.json"), "utf8"));
  const contact = JSON.parse(fs.readFileSync(path.join(DIST_DIR, "data", "contact.json"), "utf8"));
  const site = JSON.parse(fs.readFileSync(path.join(DIST_DIR, "data", "site.json"), "utf8"));

  if (svc.items.length !== 171) issues.push(`Expected 171 services in dist/data/services.json, got ${svc.items.length}`);
  if (pkg.items.length !== 3) issues.push(`Expected 3 packages in dist/data/packages.json, got ${pkg.items.length}`);
  if (mem.tiers.length !== 4 || mem.giftCards.length !== 1) {
    issues.push(`Unexpected memberships counts in dist/data/memberships.json: ${mem.tiers.length} tiers, ${mem.giftCards.length} giftCards`);
  }

  // Verify logo & favicon paths exist inside dist/
  for (const requiredAsset of [
    site.logo?.src,
    site.logo?.webpSrc,
    site.logo?.favicon?.src,
    site.logo?.favicon?.appleTouchIcon,
  ]) {
    if (!requiredAsset || !fs.existsSync(path.join(DIST_DIR, requiredAsset.replace(/^\//, "")))) {
      issues.push(`Missing brand asset in dist/: ${requiredAsset}`);
    }
  }

  // 4. Security, SEO, Script/Font/DOM audit on all 15 HTML document pages (excluding fragments in components/)
  const allHtmlFiles = allFiles.filter((f) => f.endsWith(".html"));
  const pageHtmlFiles = allHtmlFiles.filter((f) => !path.relative(DIST_DIR, f).replace(/\\/g, "/").startsWith("components/"));
  if (pageHtmlFiles.length !== 15) issues.push(`Expected 15 full HTML page files in dist/ (14 canonical + 404), got ${pageHtmlFiles.length}`);

  const titles = new Set();
  const descriptions = new Set();
  let inlineStyleCount = 0;
  let inlineExecScriptCount = 0;
  let unsafeBlankLinks = 0;
  let nonDeferredScripts = 0;
  let localhostHits = 0;

  for (const htmlFile of allHtmlFiles) {
    const rel = path.relative(DIST_DIR, htmlFile).replace(/\\/g, "/");
    const html = fs.readFileSync(htmlFile, "utf8");
    const isFragment = rel.startsWith("components/");
    const is404 = rel === "404.html";

    if (/(localhost|127\.0\.0\.1)/i.test(html)) localhostHits += 1;

    // Inline styles check
    const styles = html.match(/\sstyle="/gi) || [];
    inlineStyleCount += styles.length;

    // Inline executable script check (non-JSON-LD)
    const scripts = html.match(/<script\b([^>]*)>/gi) || [];
    for (const s of scripts) {
      if (!s.includes('type="application/ld+json"') && !s.includes(" src=")) {
        inlineExecScriptCount += 1;
      }
      if (s.includes(" src=") && !s.includes(" defer") && !s.includes(" async")) {
        nonDeferredScripts += 1;
      }
    }

    // External target=_blank rel="noopener noreferrer" check
    const blankTags = html.match(/<a\b[^>]*target="_blank"[^>]*>/gi) || [];
    for (const tag of blankTags) {
      if (!/rel="[^"]*noopener[^"]*noreferrer/i.test(tag) && !/rel="[^"]*noreferrer[^"]*noopener/i.test(tag)) {
        unsafeBlankLinks += 1;
      }
    }

    // Verify local img/srcset/href references resolve inside dist/
    const assetRefs = [...html.matchAll(/(?:src|srcset)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
    for (const ref of assetRefs) {
      const target = path.join(DIST_DIR, ref.replace(/^\//, ""));
      if (!fs.existsSync(target)) issues.push(`${rel}: missing local asset in dist -> ${ref}`);
    }

    if (isFragment) continue;

    // H1 & Metadata uniqueness for full page documents
    const h1Count = (html.match(/<h1\b/gi) || []).length;
    if (h1Count !== 1) issues.push(`${rel}: H1 count=${h1Count}`);

    const title = (html.match(/<title>([^<]+)<\/title>/i) || [])[1] || "";
    const desc = (html.match(/<meta name="description" content="([^"]+)"/i) || [])[1] || "";
    if (!is404) {
      if (!title || titles.has(title)) issues.push(`${rel}: missing or duplicate title`);
      titles.add(title);
      if (!desc || descriptions.has(desc)) issues.push(`${rel}: missing or duplicate description`);
      descriptions.add(desc);
      if (!html.includes('href="/assets/images/favicon.png"')) issues.push(`${rel}: missing favicon.png`);
      if (!html.includes('href="/assets/images/apple-touch-icon.png"')) issues.push(`${rel}: missing apple-touch-icon.png`);
    }
  }

  // 5. Security secret/credential grep across dist JS/JSON
  for (const f of allFiles.filter((p) => p.endsWith(".js") || p.endsWith(".json"))) {
    const content = fs.readFileSync(f, "utf8");
    if (/(api_key|apikey|secret|password|bearer\s+[a-z0-9]{12,})/i.test(content)) {
      issues.push(`Potential credential string in ${path.relative(DIST_DIR, f)}`);
    }
  }

  console.log("=== DIST REHEARSAL INVENTORY ===");
  console.log(`Files: ${allFiles.length} | Total Uncompressed Size: ${(totalBytes / 1024).toFixed(1)} KB`);
  for (const [ext, info] of Array.from(byType.entries()).sort()) {
    console.log(`  ${ext.padEnd(7)} : ${String(info.count).padStart(2)} file(s), ${(info.bytes / 1024).toFixed(1)} KB`);
  }
  console.log("=== DATA & SECURITY CHECKS ===");
  console.log(
    `Services: ${svc.items.length} | Packages: ${pkg.items.length} | Membership Tiers: ${mem.tiers.length} + GiftCards: ${mem.giftCards.length}`
  );
  console.log(
    `Contact Phones: ${contact.phones.length} | InlineStyles: ${inlineStyleCount} | InlineExecScripts: ${inlineExecScriptCount} | NonDeferredScripts: ${nonDeferredScripts} | UnsafeTargetBlank: ${unsafeBlankLinks} | LocalhostHits: ${localhostHits}`
  );

  if (inlineStyleCount || inlineExecScriptCount || nonDeferredScripts || unsafeBlankLinks || localhostHits) {
    issues.push("One or more HTML security/performance hygiene counters exceeded 0.");
  }

  if (issues.length > 0) {
    console.error(`[DIST REHEARSAL FAILED] ${issues.length} issue(s):`);
    for (const i of issues) console.error(`  - ${i}`);
    process.exitCode = 1;
    return;
  }

  console.log("[DIST REHEARSAL OK] All static HTML, SEO, Pricing, Asset & Security gates passed.");
}

main();
