# Technical SEO Architecture & Implementation Checklist — Shivanjali Wellness

**Architecture:** Pure HTML5 + CSS3 + Vanilla JavaScript + Centralized JSON  
**Canonical Origin:** `https://shivanjaliwellness.com`  
**Target Location:** Iscon Branch, Bhavnagar, Gujarat, India

---

## 1. The 15 Technical SEO Requirements

| # | Requirement | Implementation Specification |
|---|---|---|
| 1 | **Clean, lowercase URLs with trailing slash consistency** | All canonical URLs use lowercase kebab-case with trailing slashes (`/ladies-salon/`, `/hair-treatment/`). Host redirects enforce HTTPS, non-www, and trailing-slash consistency. |
| 2 | **Unique SEO titles & meta descriptions** | Every page defines a unique `<title>` (`50–60` chars target) and unique `<meta name="description">` (`140–158` chars target) directly in static HTML `<head>`, mapped to `docs/keyword-mapping.md`. |
| 3 | **One clear `<h1>` per page** | Strictly one semantic `<h1>` per HTML document matching search intent, followed by logical `<h2>`/`<h3>` hierarchy (no skipped levels, no empty headings). |
| 4 | **Canonical URLs** | Every indexable page includes a self-referencing `<link rel="canonical" href="https://shivanjaliwellness.com/...">` in static `<head>`. Utility `404.html` uses `noindex, follow` without canonicalizing to `/`. |
| 5 | **XML sitemap** | Hand-maintained or pre-launch validated `/sitemap.xml` listing **only** the 14 clean canonical indexable pages (`200 OK`) — zero media attachments, empty archives, or 404/noindex URLs. |
| 6 | **`robots.txt`** | Root `/robots.txt` allowing full crawling (`User-agent: *`, `Allow: /`) and referencing `Sitemap: https://shivanjaliwellness.com/sitemap.xml`. |
| 7 | **Breadcrumb navigation** | Visible `<nav aria-label="Breadcrumb">` via `components/breadcrumbs.html` + static `BreadcrumbList` JSON-LD in `<head>` matching the exact visible hierarchy. |
| 8 | **Internal linking** | Static HTML links from `/` → primary pillars, `/services/` → all categories, and contextual cross-links between related categories (e.g., `/ladies-salon/` ↔ `/hair-treatment/`, `/makeup/` ↔ `/bridal-makeup/`). Ensure key navigation links also degrade cleanly if JS is slow/disabled. |
| 9 | **Open Graph metadata** | Complete `og:title`, `og:description`, `og:type` (`website`), `og:url`, `og:site_name` (`Shivanjali Wellness`), `og:locale` (`en_IN`), and `og:image` (once verified brand photography is ready). |
| 10 | **Image `alt` text & descriptive filenames** | Descriptive lowercase kebab-case filenames (e.g., `unisex-salon-bhavnagar-hero.webp`), meaningful `alt` attributes on all content images (`alt=""` only for decorative elements), and explicit `width`/`height` attributes to prevent CLS. |
| 11 | **`LocalBusiness` schema** | JSON-LD embedded directly in static `<head>` (`@type: ["BeautySalon", "DaySpa"]` — see Section 2 below for strict verified-data rules). |
| 12 | **Salon / `BeautySalon` structured data** | Combine `BeautySalon` + `DaySpa` (`LocalBusiness` subtype) with `hasOfferCatalog` / `Service` entries **only** after the Excel pricing sheet populates verified service names, currencies (`INR`), and prices. |
| 13 | **Mobile-friendly design** | Mobile-first responsive CSS (`viewport` meta, `>= 44x44px` tap targets, readable `>= 16px` base font, accessible `Menu` drawer, zero horizontal overflow). |
| 14 | **Fast-loading pages** | Zero frontend frameworks or CSS libraries; modular CSS; deferred vanilla JS; compressed WebP/AVIF imagery with `loading="lazy"` below the fold and `fetchpriority="high"` on the hero image. |
| 15 | **Correct 404 handling** | Branded `/404.html` served with actual HTTP `404` status on missing routes (verified in `scripts/serve.mjs`; configure matching `ErrorDocument 404 /404.html` or host equivalent in production), using `<meta name="robots" content="noindex, follow">`. |

---

## 2. Static-First SEO Rule for Shared Components
Because shared UI fragments (`header.html`, `footer.html`) load via `fetch()` in `assets/js/components.js`:
- **Never** rely on client-side `fetch()` for `<title>`, `<meta>`, `<link rel="canonical">`, JSON-LD schema, `<h1>`, or service pricing tables that search engines must index immediately.
- Place all SEO metadata, JSON-LD, `<h1>`, core copy, and primary pricing content **directly in each static `.html` page**, keeping `components.js` strictly for shared chrome hydration (and verify with Google Search Console URL Inspection / rendered HTML before launch).

---

## 3. Verified `LocalBusiness` / `BeautySalon` JSON-LD Template

Uses business data from `data/site.json`, `data/contact.json`, and `data/social.json`. As of Phase 23, owner-confirmed daily opening hours are generated from `data/contact.json`; aggregate ratings, review markup, and geo-coordinates remain omitted unless verified and appropriate.

```json
{
  "@context": "https://schema.org",
  "@type": ["BeautySalon", "DaySpa"],
  "name": "Shivanjali Wellness",
  "url": "https://shivanjaliwellness.com/",
  "email": "shivanjaliwellness@gmail.com",
  "telephone": [
    "+91 9726849191",
    "+91 7434905000",
    "02786640400"
  ],
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Iscon The Fern Resort & Spa, Near Sunderawas Bungalow, Boltalav, Jewels Circle",
    "addressLocality": "Bhavnagar",
    "addressRegion": "Gujarat",
    "postalCode": "364003",
    "addressCountry": "IN"
  },
  "hasMap": "https://www.google.com/maps/search/Shivanjali+Wellness,+Iscon+The+Fern+Resort+%26+Spa+Near+Sunderawas+Bunglow,+Boltalav+Jewels+Circle+Bhavnagar+364003+Gujarat/@21.751588,72.124754,15z?hl=en-GB",
  "sameAs": [
    "https://www.instagram.com/shivanjaliwellness/",
    "https://www.facebook.com/bestsalonspa/",
    "https://www.youtube.com/channel/UCo_H3VWUHHGss1PzTQkJSCQ",
    "https://x.com/s_spawellness"
  ]
}
```

### Fields Pending Client Confirmation (Do Not Invent)
- `openingHoursSpecification` (official salon/spa operating days & hours)
- `geo` (`latitude`, `longitude` verified pin coordinates)
- `aggregateRating` / `review` (only if verified Google Business Profile figures are provided and visible on page per Google review snippet guidelines)
- `priceRange` / `hasOfferCatalog` (once Excel pricing catalogue is imported)
- `image` / `logo` (once official logo file and salon photography are placed in `assets/images/`)
