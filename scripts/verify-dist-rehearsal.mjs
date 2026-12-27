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
const CANONICAL_ROUTES = ["/", "/about/", "/services/", "/ladies-salon/", "/mens-salon/", "/makeup/", "/bridal-makeup/", "/facial/", "/skin-treatment/", "/hair-treatment/", "/spa-wellness/", "/packages/", "/membership/", "/contact/"];
const ORIGIN = "https://shivanjaliwellness.com";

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

  const sourceServices = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "data/services.json"), "utf8"));
  const sourcePackages = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "data/packages.json"), "utf8"));
  const sourceMemberships = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "data/memberships.json"), "utf8"));
  const sourceReviews = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "data/reviews.json"), "utf8"));
  if (svc.items.length !== sourceServices.items.length) issues.push(`Service count mismatch: source ${sourceServices.items.length}, dist ${svc.items.length}`);
  if (pkg.items.length !== sourcePackages.items.length) issues.push(`Package count mismatch: source ${sourcePackages.items.length}, dist ${pkg.items.length}`);
  if (mem.tiers.length !== sourceMemberships.tiers.length) issues.push("Membership tier count mismatch between source and dist");
  if (new Set(svc.items.map((item) => item.id)).size !== svc.items.length) issues.push("Duplicate service IDs found in dist/data/services.json");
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
  const canonicalRoutes = new Set();
  const businessIds = new Set();
  const linkedRoutes = new Set();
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

    for (const [, tag] of html.matchAll(/<img\b([^>]*)>/gi)) {
      if (!/\balt="[^"]*"/i.test(tag)) issues.push(`${rel}: image is missing alt text`);
    }

    const headingLevels = [...html.matchAll(/<h([1-6])\b/gi)].map((match) => Number(match[1]));
    for (let index = 1; index < headingLevels.length; index += 1) {
      if (headingLevels[index] > headingLevels[index - 1] + 1) {
        issues.push(`${rel}: heading level skips from H${headingLevels[index - 1]} to H${headingLevels[index]}`);
        break;
      }
    }

    for (const [, rawHref] of html.matchAll(/<a\b[^>]*\bhref="(\/[^"#?]*)(?:\?[^"#]*)?(?:#[^"]*)?"/gi)) {
      let href;
      try { href = decodeURIComponent(rawHref); } catch { href = rawHref; }
      const target = href === "/" ? path.join(DIST_DIR, "index.html") : href.endsWith("/")
        ? path.join(DIST_DIR, href.replace(/^\//, ""), "index.html")
        : path.join(DIST_DIR, href.replace(/^\//, ""));
      if (!fs.existsSync(target)) issues.push(`${rel}: broken internal link -> ${rawHref}`);
      if (CANONICAL_ROUTES.includes(href)) linkedRoutes.add(href);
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

      const route = rel === "index.html" ? "/" : `/${rel.replace(/\/index\.html$/, "")}/`;
      const expectedCanonical = `${ORIGIN}${route}`;
      const canonical = (html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i) || [])[1] || "";
      if (canonical !== expectedCanonical) issues.push(`${rel}: canonical mismatch (expected ${expectedCanonical}, got ${canonical || "missing"})`);
      canonicalRoutes.add(canonical);
      if (!/<html\b[^>]*\blang="en-IN"/i.test(html)) issues.push(`${rel}: missing lang="en-IN"`);
      if (!/<meta\s+name="viewport"\s+content="width=device-width,\s*initial-scale=1\.0"/i.test(html)) issues.push(`${rel}: missing mobile viewport`);
      if (!/<meta\s+name="robots"\s+content="index,\s*follow"/i.test(html)) issues.push(`${rel}: missing index, follow directive`);
      if (contact.hours?.status === "CONFIRMED" && !html.includes("<strong>Open Daily</strong><br>9:30 AM – 8:00 PM")) {
        issues.push(`${rel}: confirmed daily hours are missing from initial HTML`);
      }
      const ogUrl = (html.match(/<meta\s+property="og:url"\s+content="([^"]+)"/i) || [])[1] || "";
      const ogImage = (html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i) || [])[1] || "";
      if (ogUrl !== expectedCanonical) issues.push(`${rel}: Open Graph URL does not match canonical`);
      if (!ogImage.startsWith(`${ORIGIN}/assets/images/`) || !fs.existsSync(path.join(DIST_DIR, ogImage.slice(ORIGIN.length + 1)))) issues.push(`${rel}: missing or invalid Open Graph image`);

      const ldBlocks = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
      if (!ldBlocks.length) issues.push(`${rel}: missing JSON-LD`);
      for (const [, json] of ldBlocks) {
        try {
          const parsed = JSON.parse(json);
          const nodes = parsed["@graph"] || [parsed];
          for (const node of nodes) {
            if (node["@id"]?.endsWith("#business")) {
              businessIds.add(node["@id"]);
              if (node["@id"] === `${ORIGIN}/#business` && contact.hours?.status === "CONFIRMED") {
                const hoursSpec = (Array.isArray(node.openingHoursSpecification) ? node.openingHoursSpecification : [])
                  .find((entry) => entry["@type"] === "OpeningHoursSpecification");
                const schemaDays = Array.isArray(hoursSpec?.dayOfWeek) ? hoursSpec.dayOfWeek : [hoursSpec?.dayOfWeek];
                const expectedDays = contact.hours.days.map((day) => `https://schema.org/${day}`);
                if (!hoursSpec || hoursSpec.opens !== contact.hours.opens || hoursSpec.closes !== contact.hours.closes
                  || expectedDays.some((day) => !schemaDays.includes(day))) {
                  issues.push(`${rel}: LocalBusiness openingHoursSpecification does not match confirmed contact.json hours`);
                }
              }
            }
            if (node["@type"] === "WebPage" || node["@type"] === "CollectionPage") {
              if (node.url !== expectedCanonical) issues.push(`${rel}: JSON-LD page URL does not match canonical`);
            }
            if (node.aggregateRating || node.review) issues.push(`${rel}: unverified review/rating structured data found`);
          }
        } catch (error) {
          issues.push(`${rel}: invalid JSON-LD (${error.message})`);
        }
      }
    }
  }

  // Sitemap and robots must describe the same canonical route inventory as the production build.
  const sitemap = fs.readFileSync(path.join(DIST_DIR, "sitemap.xml"), "utf8");
  const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/gi)].map((match) => match[1]);
  const expectedUrls = CANONICAL_ROUTES.map((route) => `${ORIGIN}${route}`);
  if (sitemapUrls.length !== expectedUrls.length || new Set(sitemapUrls).size !== sitemapUrls.length || expectedUrls.some((url) => !sitemapUrls.includes(url))) {
    issues.push("Sitemap does not contain each canonical route exactly once");
  }
  if (!/^User-agent:\s*\*\s*\r?\nAllow:\s*\/\s*\r?\n\s*\r?\nSitemap:\s*https:\/\/shivanjaliwellness\.com\/sitemap\.xml\s*$/im.test(fs.readFileSync(path.join(DIST_DIR, "robots.txt"), "utf8"))) {
    issues.push("robots.txt is missing the public allow rule or official sitemap declaration");
  }
  if (canonicalRoutes.size !== CANONICAL_ROUTES.length || expectedUrls.some((url) => !canonicalRoutes.has(url))) issues.push("Production canonical URL inventory does not match the 14 routes");
  const navigation = JSON.parse(fs.readFileSync(path.join(DIST_DIR, "data", "navigation.json"), "utf8"));
  for (const group of [navigation.primary, navigation.footerServices, navigation.footerCompany]) {
    for (const item of group || []) if (CANONICAL_ROUTES.includes(item.url)) linkedRoutes.add(item.url);
  }
  for (const route of CANONICAL_ROUTES) if (route !== "/" && !linkedRoutes.has(route)) issues.push(`Canonical route has no static internal link: ${route}`);
  if (businessIds.size !== 1 || !businessIds.has(`${ORIGIN}/#business`)) issues.push("JSON-LD business entity identifiers are inconsistent");

  // Verify generated JSON-backed content is present in initial production HTML.
  const servicesHtml = fs.readFileSync(path.join(DIST_DIR, "services", "index.html"), "utf8");
  const packageHtml = fs.readFileSync(path.join(DIST_DIR, "packages", "index.html"), "utf8");
  const membershipHtml = fs.readFileSync(path.join(DIST_DIR, "membership", "index.html"), "utf8");
  const activeServices = svc.items.filter((item) => item.isActive);
  const serviceFragments = activeServices.map((item) => `pricing-${String(item.id).replace(/[^a-z0-9_-]/gi, "-")}`);
  if (serviceFragments.some((fragment) => !servicesHtml.includes(`id="${fragment}"`)) || new Set(serviceFragments).size !== activeServices.length) issues.push("Initial services HTML does not contain one stable pricing anchor for every active service record");
  if (!/<table\b[^>]*class="pricing-table"/i.test(servicesHtml)) issues.push("Initial services HTML is missing semantic pricing tables");
  if (/<a\b[^>]*class="pricing-enquiry"[^>]*>Call to enquire/i.test(servicesHtml)) issues.push("Initial service pricing contains individual enquiry links");
  const pricingSectionIds = [...servicesHtml.matchAll(/id="(pricing-subcategory-[^"]+)"/g)].map(([, id]) => id);
  if (new Set(pricingSectionIds).size !== pricingSectionIds.length) issues.push("Initial services HTML contains duplicate pricing subcategory IDs");
  for (const item of activeServices) if (!servicesHtml.includes(item.name.replaceAll("&", "&amp;").replaceAll("'", "&#39;"))) { issues.push(`Service missing from initial production HTML: ${item.name}`); break; }
  const servicesJsonLd = [...servicesHtml.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)]
    .map(([, source]) => JSON.parse(source))
    .flatMap((graph) => graph["@graph"] || [graph])
    .filter((node) => node["@type"] === "Service");
  if (servicesJsonLd.length !== activeServices.length) issues.push(`Services page structured data has ${servicesJsonLd.length} Service entries; expected ${activeServices.length}`);
  for (const item of activeServices) {
    const node = servicesJsonLd.find((entry) => entry["@id"] === `${ORIGIN}/services/#service-${encodeURIComponent(item.id)}`);
    const fragment = `pricing-${String(item.id).replace(/[^a-z0-9_-]/gi, "-")}`;
    if (!servicesHtml.includes(`id="${fragment}"`)) { issues.push(`Service pricing row has no stable fragment: ${item.id}`); break; }
    if (!node || node.name !== item.name || !node.url?.endsWith(`#${fragment}`)) { issues.push(`Service structured data does not match visible pricing row: ${item.id}`); break; }
    if (typeof item.price === "number" && (node.offers?.priceCurrency !== "INR" || node.offers?.price !== String(item.price))) { issues.push(`Service Offer price does not match JSON for ${item.id}`); break; }
  }
  for (const item of pkg.items.filter((entry) => entry.isActive)) if (!packageHtml.includes(item.name.replaceAll("&", "&amp;"))) { issues.push(`Package missing from initial production HTML: ${item.name}`); break; }
  for (const item of mem.tiers.filter((entry) => entry.isActive)) if (!membershipHtml.includes(item.name.replaceAll("&", "&amp;"))) { issues.push(`Membership missing from initial production HTML: ${item.name}`); break; }
  const homepageHtml = fs.readFileSync(path.join(DIST_DIR, "index.html"), "utf8");
  const homepageSourceHtml = fs.readFileSync(path.join(PROJECT_ROOT, "index.html"), "utf8");
  const reviewHeadingIndex = homepageHtml.indexOf('class="section reviews-section"');
  const treatmentGalleryIndex = homepageHtml.indexOf('id="treatment-gallery-heading"');
  const salonGalleryIndex = homepageHtml.indexOf('id="salon-gallery-heading"');
  if (treatmentGalleryIndex < 0 || reviewHeadingIndex < 0 || treatmentGalleryIndex > reviewHeadingIndex) issues.push("Treatment gallery is missing or is not before customer reviews");
  if (salonGalleryIndex < 0 || reviewHeadingIndex < 0 || salonGalleryIndex < reviewHeadingIndex) issues.push("Salon gallery is missing or is not after customer reviews");
  if (!homepageHtml.includes('class="photo-marquee__track photo-marquee__track--left-to-right"') || !homepageHtml.includes('class="photo-marquee__track photo-marquee__track--right-to-left"')) issues.push("Homepage image gallery motion directions are missing");
  const realImagesDir = path.join(DIST_DIR, "assets", "images", "webp", "real");
  const optimizedRealImages = fs.existsSync(realImagesDir) ? fs.readdirSync(realImagesDir).filter((name) => name.endsWith(".webp")) : [];
  if (optimizedRealImages.length !== 42) issues.push(`Expected 42 optimized business photos, got ${optimizedRealImages.length}`);
  if (fs.existsSync(path.join(DIST_DIR, "assets", "images", "Salon")) || fs.existsSync(path.join(DIST_DIR, "assets", "images", "Treatment"))) issues.push("Unoptimized source photo folders were copied into production output");
  if (/\/assets\/images\/(?:brand-studio-interior|hero-female-portrait|hero-male-portrait|service-ladies-salon|service-mens-salon|service-hair-treatment|service-makeup-editorial|service-bridal-makeup|service-facial-skin|service-spa-wellness)\.(?:jpg|webp)/i.test(homepageHtml)) issues.push("Homepage still references a replaced non-real image asset");
  for (const [label, html] of [["source", homepageSourceHtml], ["dist", homepageHtml]]) {
    if (/id="why-choose"|04\s*&middot;\s*The Standard|Why Choose Shivanjali Wellness/i.test(html)) issues.push(`Homepage Section 04 remains in ${label} HTML`);
  }
  const reviewCardCount = sourceReviews.reviews.filter((entry) => entry.rating > 4.5).slice(0, 30).length * 2;
  for (const [label, html] of [["source", homepageSourceHtml], ["dist", homepageHtml]]) {
    if ((html.match(/class="review-card"/g) || []).length !== reviewCardCount) issues.push(`Homepage ${label} HTML does not contain both complete static review groups`);
  }
  const simplifiedRoutes = ["services", "ladies-salon", "mens-salon", "makeup", "bridal-makeup", "facial", "skin-treatment", "hair-treatment", "spa-wellness"];
  for (const route of simplifiedRoutes) {
    for (const [label, base] of [["source", PROJECT_ROOT], ["dist", DIST_DIR]]) {
      const file = path.join(base, route, "index.html");
      if (!fs.existsSync(file)) continue;
      const html = fs.readFileSync(file, "utf8");
      if (/Core Areas|The Approach|inner-hero__lead|inner-hero__actions|inner-hero__media/.test(html)) issues.push(`${route}/index.html (${label}): obsolete service introduction remains`);
      if (route === "services" && /pricing-category-nav/.test(html)) issues.push(`services/index.html (${label}): category strip remains`);
    }
  }
  for (const review of sourceReviews.reviews.filter((entry) => entry.rating > 4.5).slice(0, 30)) {
    const escapedExcerpt = review.text.slice(0, Math.min(review.text.length, 80)).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
    if (!homepageHtml.includes(escapedExcerpt)) { issues.push(`Review content missing from initial homepage HTML: ${review.name}`); break; }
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
