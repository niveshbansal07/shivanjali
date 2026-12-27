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
const CANONICAL_ROUTES = ["/", ...PAGE_DIRS.map((dir) => `/${dir}/`)];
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

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function serviceFragmentId(item) {
  return `pricing-${String(item.id).replace(/[^a-z0-9_-]/gi, "-")}`;
}

const inr = (value) => typeof value === "number" ? `₹${new Intl.NumberFormat("en-IN").format(value)}` : "Price on request";

function serviceRows(items, headingTag = "h3") {
  const groups = new Map();
  for (const item of items) {
    const key = item.subcategory || item.sourceCategory || "Services";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return [...groups].map(([name, rows]) => `<section class="pricing-group"><${headingTag} class="pricing-group__title">${escapeHtml(name)}</${headingTag}><ul class="pricing-list">${rows.map((item) => {
    const detail = [item.variant, item.durationMinutes ? `${item.durationMinutes} min` : item.durationLabel, item.priceBasis && item.priceBasis !== "Per service" ? item.priceBasis : ""].filter(Boolean).join(" · ");
    return `<li id="${serviceFragmentId(item)}" class="pricing-row"><div class="pricing-row__info"><span class="pricing-row__name">${escapeHtml(item.name)}</span>${detail ? `<p class="pricing-row__meta">${escapeHtml(detail)}</p>` : ""}${item.description ? `<p class="pricing-row__note">${escapeHtml(item.description)}</p>` : ""}</div><div class="pricing-row__price"><span class="pricing-row__amount">${inr(item.price)}</span><a class="pricing-enquiry" href="${escapeHtml(item.enquiryHref || "/contact/")}">Call to enquire</a></div></li>`;
  }).join("")}</ul></section>`).join("");
}

function addServiceOfferStructuredData(html, services, route) {
  const category = services.categories.find((entry) => entry.url === route);
  const items = services.items.filter((item) => item.isActive && (!category || item.categoryId === category.id));
  const nodes = items.map((item) => {
    const fragment = serviceFragmentId(item);
    const url = `https://shivanjaliwellness.com${route === "/services/" ? "/services/" : route}#${fragment}`;
    const node = {
      "@type": "Service",
      "@id": `https://shivanjaliwellness.com${route}#service-${encodeURIComponent(item.id)}`,
      name: item.name,
      serviceType: item.subcategory || item.sourceCategory || services.categories.find((entry) => entry.id === item.categoryId)?.name || "Salon service",
      provider: { "@id": "https://shivanjaliwellness.com/#business" },
      areaServed: { "@type": "City", name: "Bhavnagar" },
      url,
    };
    if (Number.isFinite(item.durationMinutes) && item.durationMinutes > 0) node.duration = `PT${item.durationMinutes}M`;
    if (typeof item.price === "number" && Number.isFinite(item.price)) {
      node.offers = {
        "@type": "Offer",
        "@id": `${node["@id"]}-offer`,
        url,
        priceCurrency: "INR",
        price: String(item.price),
      };
    }
    return node;
  });
  return html.replace(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i, (_all, source) => {
    const graph = JSON.parse(source);
    graph["@graph"] = [...(graph["@graph"] || []), ...nodes];
    return `<script type="application/ld+json">\n${JSON.stringify(graph, null, 2)}\n</script>`;
  });
}

function generateStaticPricing() {
  const services = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "data/services.json"), "utf8"));
  const packages = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "data/packages.json"), "utf8"));
  const memberships = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "data/memberships.json"), "utf8"));
  const contact = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "data/contact.json"), "utf8"));
  const categories = services.categories || [];
  const phoneHref = contact.phones.find((phone) => phone.href)?.href || "/contact/";
  for (const dir of PAGE_DIRS) {
    const file = path.join(DIST_DIR, dir, "index.html");
    if (!fs.existsSync(file)) continue;
    let html = fs.readFileSync(file, "utf8");
    html = html.replace(/<div\s+data-pricing-category="([^"]+)"[^>]*>[\s\S]*?<\/div>/, (_all, category) => `<div data-pricing-category="${category}">${serviceRows(services.items.filter((item) => item.isActive && item.categoryId === category))}</div>`);
    if (dir === "services") {
      const catalogue = categories.map((category) => {
        const items = services.items.filter((item) => item.isActive && item.categoryId === category.id);
        if (!items.length) return "";
        return `<section class="pricing-category" id="catalogue-${escapeHtml(category.id)}"><h3 class="pricing-category__title">${escapeHtml(category.name)}</h3>${serviceRows(items, "h4")}</section>`;
      }).join("");
      html = html.replace(/<div\s+data-pricing-catalogue[^>]*>[\s\S]*?<\/div>/, `<div data-pricing-catalogue>${catalogue}</div>`);
    }
    const category = categories.find((entry) => entry.url === `/${dir}/`);
    if (dir === "services" || category) html = addServiceOfferStructuredData(html, services, dir === "services" ? "/services/" : `/${dir}/`);
    if (dir === "packages") html = html.replace(/<div\s+data-pricing-packages[^>]*>[\s\S]*?<\/div>/, `<div data-pricing-packages><div class="packages-catalogue">${packages.items.filter((x) => x.isActive).map((x) => `<article class="package-card"><h3 class="package-card__title">${escapeHtml(x.name)}</h3><p class="package-card__price">${inr(x.price)}</p><ul class="package-card__includes">${(x.includedServices || []).map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul><div class="package-card__footer"><a class="pricing-enquiry btn btn--gradient btn--sm package-enquiry" href="${escapeHtml(phoneHref)}">Enquire Now</a></div></article>`).join("")}</div></div>`);
    if (dir === "membership") html = html.replace(/<div\s+data-pricing-memberships[^>]*>[\s\S]*?<\/div>/, `<div data-pricing-memberships><div class="membership-grid">${memberships.tiers.filter((x) => x.isActive).map((x) => `<article class="membership-card"><h3>${escapeHtml(x.name)}</h3><p class="membership-card__price">${escapeHtml(x.priceLabel || inr(x.price))}</p>${x.serviceValue ? `<p>Service value: ${inr(x.serviceValue)}</p>` : ""}${x.validity ? `<p>Validity: ${escapeHtml(x.validity)}</p>` : ""}</article>`).join("")}</div></div>`);
    fs.writeFileSync(file, html);
  }
}

function generateStaticLocations() {
  const contact = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "data/contact.json"), "utf8"));
  const template = fs.readFileSync(path.join(PROJECT_ROOT, "components/location-section.html"), "utf8");
  const phoneHref = contact.phones.find((phone) => phone.href)?.href || "#";
  const phoneMarkup = contact.phones.map((phone) => `<p><a href="${escapeHtml(phone.href)}">${escapeHtml(phone.display)}</a></p>`).join("");
  const formatTime = (value) => {
    const match = /^(\d{2}):(\d{2})$/.exec(value || "");
    if (!match) return "";
    const hour = Number(match[1]);
    const minute = Number(match[2]);
    if (hour > 23 || minute > 59) return "";
    const suffix = hour < 12 ? "AM" : "PM";
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${match[2]} ${suffix}`;
  };
  const expectedDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const hasConfirmedDailyHours = contact.hours?.status === "CONFIRMED"
    && Array.isArray(contact.hours.days)
    && expectedDays.every((day) => contact.hours.days.includes(day))
    && formatTime(contact.hours.opens)
    && formatTime(contact.hours.closes);
  const formattedHours = hasConfirmedDailyHours ? `${formatTime(contact.hours.opens)} – ${formatTime(contact.hours.closes)}` : "";
  const hours = formattedHours
    ? `<p class="location-section__hours"><strong>Open Daily</strong><br>${escapeHtml(formattedHours)}</p>` : "";
  const whatsapp = contact.whatsapp?.number
    ? `<a class="btn btn--whatsapp" href="https://wa.me/${String(contact.whatsapp.number).replace(/\D/g, "")}" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : "";
  const section = template
    .replaceAll("{{ADDRESS}}", escapeHtml(contact.address.full))
    .replaceAll("{{PHONES}}", phoneMarkup)
    .replaceAll("{{EMAIL}}", escapeHtml(contact.email))
    .replaceAll("{{HOURS}}", hours)
    .replaceAll("{{MAPS_URL}}", escapeHtml(contact.googleMapsUrl))
    .replaceAll("{{PHONE_HREF}}", escapeHtml(phoneHref))
    .replaceAll("{{WHATSAPP}}", whatsapp);
  for (const route of ["", ...PAGE_DIRS]) {
    const file = route ? path.join(DIST_DIR, route, "index.html") : path.join(DIST_DIR, "index.html");
    if (!fs.existsSync(file)) continue;
    let html = fs.readFileSync(file, "utf8");
    if (!html.includes('class="location-section"')) html = html.replace("</main>", `${section}\n  </main>`);
    if (hasConfirmedDailyHours) {
      html = html.replace(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i, (_all, source) => {
        const graph = JSON.parse(source);
        const nodes = graph["@graph"] || [];
        const business = nodes.find((node) => node["@id"] === "https://shivanjaliwellness.com/#business");
        if (business) {
          business.openingHoursSpecification = [{
            "@type": "OpeningHoursSpecification",
            dayOfWeek: contact.hours.days.map((day) => `https://schema.org/${day}`),
            opens: contact.hours.opens,
            closes: contact.hours.closes,
          }];
        }
        return `<script type="application/ld+json">\n${JSON.stringify(graph, null, 2)}\n</script>`;
      });
    }
    fs.writeFileSync(file, html);
  }
}

function generateStaticReviews() {
  const file = path.join(DIST_DIR, "index.html");
  const json = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "data/reviews.json"), "utf8"));
  const contact = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "data/contact.json"), "utf8"));
  const reviews = json.reviews.filter((review) => review.rating > 4.5).slice(0, 30);
  const card = (review) => {
    const initials = review.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
    const text = escapeHtml(review.text);
    const preview = review.text.length > 220 ? `${escapeHtml(review.text.slice(0, 220).trimEnd())}…` : text;
    return `<article class="review-card"><div class="review-card__top"><span class="review-card__avatar" aria-hidden="true">${escapeHtml(initials)}</span><div class="review-card__identity"><h3>${escapeHtml(review.name)}</h3><span class="review-card__source">Google Review</span></div><img class="review-card__google" src="/assets/images/google-g.svg" width="24" height="24" alt="Google"></div><p class="review-card__stars" aria-label="${review.rating} out of 5 stars">★★★★★</p><p class="review-card__text">${preview}</p>${review.text.length > 220 ? `<details class="review-card__details"><summary>Read more</summary><p>${text}</p></details>` : ""}${review.excerptMayBeIncomplete ? `<span class="review-card__excerpt">Review excerpt</span>` : ""}</article>`;
  };
  const group = `<div class="reviews-track__group">${reviews.map(card).join("")}</div>`;
  let html = fs.readFileSync(file, "utf8");
  html = html.replace("<div data-reviews-track></div>", `<div class="reviews-track" data-reviews-track>${group}<div class="reviews-track__group" aria-hidden="true" inert>${reviews.map((review) => card(review).replace(/<article class="review-card"/, '<article class="review-card" tabindex="-1"')).join("")}</div></div>`);
  html = html.replace(/href="https:\/\/www\.google\.com\/maps\/search\/Shivanjali[^\"]+" target="_blank" rel="noopener noreferrer">View More Reviews on Google/, `href="${escapeHtml(contact.googleMapsUrl)}" target="_blank" rel="noopener noreferrer">View More Reviews on Google`);
  fs.writeFileSync(file, html);
}

function generateSitemap() {
  const urls = CANONICAL_ROUTES.map((route) => `  <url><loc>https://shivanjaliwellness.com${route}</loc></url>`).join("\n");
  fs.writeFileSync(path.join(PROJECT_ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
}

function main() {
  generateSitemap();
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

  generateStaticPricing();
  generateStaticReviews();
  generateStaticLocations();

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
