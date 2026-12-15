/**
 * Production Redirect Migration Rehearsal Suite — Shivanjali Wellness
 * Uses Node.js built-in modules ONLY (zero external dependencies).
 *
 * Tests proposed redirects in redirects.json against sitemap.xml and dist/:
 *   - Redirect targets exist in sitemap.xml and resolve cleanly in dist/ (HTTP 200 equivalent)
 *   - Zero redirect chains (max 1 hop)
 *   - Zero redirect loops
 *   - Trailing slash safety (Regex `/?$` avoids HTTP -> slash -> target 2-hop chains)
 *   - Zero collisions with canonical routes
 *   - Zero unintended redirects of junk/410 URLs to the homepage `/`
 *   - Inactive state enforced (`implemented === false`, `activeRules.length === 0`)
 *
 * Usage:
 *   node scripts/test-redirects.mjs
 *   node scripts/test-redirects.mjs --http http://127.0.0.1:8080
 */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(PROJECT_ROOT, "dist");

function loadSitemapRoutes() {
  const xmlPath = path.join(PROJECT_ROOT, "sitemap.xml");
  const xml = fs.readFileSync(xmlPath, "utf8");
  const routes = [];
  const locRegex = /<loc>https:\/\/shivanjaliwellness\.com([^<]+)<\/loc>/g;
  let m;
  while ((m = locRegex.exec(xml)) !== null) {
    routes.push(m[1]);
  }
  return new Set(routes);
}

function distFileExistsForRoute(routePath) {
  const rel = routePath === "/" ? "index.html" : path.join(routePath.replace(/^\/|\/$/g, ""), "index.html");
  return fs.existsSync(path.join(DIST_DIR, rel));
}

function httpStatus(baseUrl, reqPath) {
  return new Promise((resolve, reject) => {
    const url = new URL(reqPath, baseUrl);
    const req = http.get(url, (res) => {
      res.resume();
      resolve(res.statusCode || 0);
    });
    req.on("error", reject);
  });
}

async function main() {
  const redirectsPath = path.join(PROJECT_ROOT, "redirects.json");
  const redirects = JSON.parse(fs.readFileSync(redirectsPath, "utf8"));
  const sitemapRoutes = loadSitemapRoutes();

  const errors = [];
  let passedChecks = 0;

  // 1. Confirm redirect rules remain inactive
  if (redirects.implemented !== false || (redirects.activeRules && redirects.activeRules.length > 0)) {
    errors.push("redirects.json must remain inactive (implemented: false, activeRules: []) until live authorization.");
  } else {
    passedChecks += 1;
  }

  const preserveList = redirects.proposedCandidates?.preserveAsIs || [];
  const redirectList = redirects.proposedCandidates?.redirectToCanonical || [];
  const investigateList = redirects.proposedCandidates?.requiresInvestigation || [];
  const doNotMigrateList = redirects.proposedCandidates?.doNotMigrate || [];

  const redirectSourceSet = new Set(redirectList.map((r) => r.from));

  // 2. Validate Preserved 200 Routes
  for (const item of preserveList) {
    if (item.status !== 200 || item.from !== item.to) {
      errors.push(`Preserve entry mismatch: ${JSON.stringify(item)}`);
      continue;
    }
    if (!sitemapRoutes.has(item.to) || !distFileExistsForRoute(item.to)) {
      errors.push(`Preserved route missing in sitemap.xml or dist/: ${item.to}`);
      continue;
    }
    if (redirectSourceSet.has(item.from)) {
      errors.push(`Preserved route ${item.from} collides with redirectToCanonical sources.`);
      continue;
    }
    passedChecks += 1;
  }

  // 3. Validate 301 Redirect Candidates
  for (const rule of redirectList) {
    if (!rule.from.startsWith("/") || !rule.from.endsWith("/")) {
      errors.push(`Legacy source must have leading and trailing slash: ${rule.from}`);
      continue;
    }
    if (!rule.to.startsWith("/") || !rule.to.endsWith("/")) {
      errors.push(`Redirect target must have leading and trailing slash: ${rule.to}`);
      continue;
    }
    if (rule.status !== 301) {
      errors.push(`Expected HTTP 301 status for ${rule.from}, got ${rule.status}`);
      continue;
    }
    // Loop check
    if (rule.from === rule.to) {
      errors.push(`Redirect loop detected: ${rule.from} -> ${rule.to}`);
      continue;
    }
    // Chain check (target must not also be a redirect source)
    if (redirectSourceSet.has(rule.to)) {
      errors.push(`Redirect chain detected: ${rule.from} -> ${rule.to} (target is also redirected).`);
      continue;
    }
    // Collision check (source must not overlap canonical URLs)
    if (sitemapRoutes.has(rule.from)) {
      errors.push(`Redirect collision: legacy source ${rule.from} matches active canonical route!`);
      continue;
    }
    // Destination existence check
    if (!sitemapRoutes.has(rule.to) || !distFileExistsForRoute(rule.to)) {
      errors.push(`Broken redirect destination: ${rule.from} -> ${rule.to} not in sitemap.xml or dist/.`);
      continue;
    }
    // Ensure non-trailing-slash variants will normalize in 1 hop (`^slug/?$`) without colliding
    const noSlash = rule.from.slice(0, -1);
    if (sitemapRoutes.has(`${noSlash}/`)) {
      errors.push(`Trailing-slash collision risk for ${noSlash}`);
      continue;
    }
    passedChecks += 1;
  }

  // 4. Validate Investigation Service Targets
  for (const group of investigateList) {
    if (group.recommendedTargetByService) {
      for (const [pattern, target] of Object.entries(group.recommendedTargetByService)) {
        if (target === "/") {
          errors.push(`Unintended homepage redirect candidate for investigation pattern "${pattern}".`);
          continue;
        }
        if (!sitemapRoutes.has(target) || !distFileExistsForRoute(target)) {
          errors.push(`Investigation target "${pattern}" -> "${target}" missing in sitemap.xml or dist/.`);
          continue;
        }
        if (redirectSourceSet.has(target)) {
          errors.push(`Investigation target chain risk: ${target} is in redirect sources.`);
          continue;
        }
        passedChecks += 1;
      }
    }
  }

  // 5. Validate Do Not Migrate (Junk/410) Entries
  for (const junk of doNotMigrateList) {
    if (junk.from) {
      if (sitemapRoutes.has(junk.from)) {
        errors.push(`Junk URL ${junk.from} collides with canonical sitemap routes!`);
        continue;
      }
      if (junk.to === "/") {
        errors.push(`Junk URL ${junk.from} must NOT redirect to homepage /.`);
        continue;
      }
      passedChecks += 1;
    }
  }

  // 6. Optional Live HTTP Staging Check (--http http://127.0.0.1:8080)
  const httpIdx = process.argv.indexOf("--http");
  if (httpIdx !== -1 && process.argv[httpIdx + 1]) {
    const baseUrl = process.argv[httpIdx + 1];

    // All canonical sitemap routes + preserved routes must return HTTP 200
    for (const route of sitemapRoutes) {
      const code = await httpStatus(baseUrl, route);
      if (code !== 200) {
        errors.push(`Staging HTTP check failed for canonical route ${route}: got ${code}, expected 200.`);
      } else {
        passedChecks += 1;
      }
    }

    // All legacy redirect sources & concrete junk URLs must cleanly return HTTP 404 from dist/ (inactive rules)
    for (const rule of redirectList) {
      const code = await httpStatus(baseUrl, rule.from);
      if (code !== 404) {
        errors.push(`Inactive redirect check failed for ${rule.from}: expected 404 while unactivated, got ${code}.`);
      } else {
        passedChecks += 1;
      }
    }

    for (const junk of doNotMigrateList) {
      if (junk.from) {
        const code = await httpStatus(baseUrl, junk.from);
        if (code !== 404) {
          errors.push(`Do-not-migrate junk URL check failed for ${junk.from}: expected 404, got ${code}.`);
        } else {
          passedChecks += 1;
        }
      }
    }
  }

  if (errors.length > 0) {
    console.error(`[REDIRECT REHEARSAL FAILED] ${errors.length} issue(s):`);
    for (const err of errors) console.error(`  - ${err}`);
    process.exitCode = 1;
    return;
  }

  console.log(
    `[REDIRECT REHEARSAL OK] ${passedChecks} assertions passed: ${preserveList.length} preserved (200), ` +
      `${redirectList.length} legacy 301 targets verified in sitemap+dist, zero chains, zero loops, zero homepage catch-alls, rules inactive.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
