# Existing WordPress URL Migration Plan — Shivanjali Wellness

**Live Production Site:** `https://shivanjaliwellness.com/` (WordPress)  
**Migration Status:** **PROPOSED ONLY — NOT IMPLEMENTED**  
**Safety Rule:** Do not deploy redirects or modify DNS, hosting, WordPress, or Google Search Console until the full live URL inventory and Search Console traffic/backlink data are verified prior to launch.

---

## 1. Source Inventory Limitations
All legacy URLs listed below were observed directly during the Phase 01 live browser audit of `robots.txt`, `sitemap_index.xml` (6 child sitemaps, 212 URLs), and 22 sampled pages. Server-level `.htaccess` rules, WordPress database drafts, and Google Search Console impression/click history have **not** been inspected yet and must be exported before finalizing `redirects.json`.

---

## 2. Existing URLs Worth Preserving (`200 OK`)

| Observed Live URL | New Canonical URL | Notes |
|---|---|---|
| `/` | `/` | Preserves primary domain authority; fix missing `<h1>`, broken `<title>` (`Shivanjali Wellness -`), and empty `<img>` tags in the new static site. |
| `/packages/` | `/packages/` | Exact URL path match; expand beyond bridal-only content to cover all salon, groom, couple, and wellness packages. |

---

## 3. Existing URLs Requiring New Destinations (`301` Proposed)

| Observed Live URL | Proposed New Destination | Action Type | Rationale |
|---|---|---|---|
| `/about-us/` | `/about/` | 301 Redirect | Shorter, cleaner canonical slug. |
| `/contact-us/` | `/contact/` | 301 Redirect | Shorter, cleaner canonical slug. |
| `/salon-treat-for-her/` | `/ladies-salon/` | 301 Redirect | Keyword-aligned URL for `"Ladies salon in Bhavnagar"`. |
| `/beauty-treat/` | `/ladies-salon/` | 301 Consolidate | Consolidates thin threading/bleaching/waxing page (~163 words) into Ladies Salon. |
| `/treat-for-your-hand-and-feet/` | `/ladies-salon/` | 301 Consolidate | Consolidates thin manicure/pedicure page (~176 words) into Ladies Salon. |
| `/salon-treat-for-him/` | `/mens-salon/` | 301 Redirect | Keyword-aligned URL for `"Men's salon in Bhavnagar"`. |
| `/make-up-treat/` | `/makeup/` | 301 Redirect | Fixes spacing typo in title (`MAKE- UP`) and aligns to Makeup Services. |
| `/restoring-your-skin/` | `/facial/` | 301 Redirect | Legacy page primarily houses signature and regular facial tables. |
| `/scalp-hair-treat/` | `/hair-treatment/` | 301 Redirect | Aligns to `"Hair treatment in Bhavnagar"`. |
| `/wellness-experience/` | `/spa-wellness/` | 301 Consolidate | Merges Western spa rituals into unified Spa & Wellness pillar. |
| `/traditional-ayurvedic-therapy/` | `/spa-wellness/` | 301 Consolidate | Merges Ayurvedic therapy into unified Spa & Wellness pillar (anchor `#ayurveda` if split section). |
| `/gift-cards/` | `/membership/` | 301 Consolidate | Legacy page already covers both Membership tiers and Gift Cards (~57 words). |
| `/little-angles-spa-salon/` | `/services/` | 301 Consolidate | Retires URL typo (`angles`) and thin 81-word kids page into master catalogue. |
| `/offers/` | `/packages/` | 301 Consolidate | Consolidates thin 27-word orphaned page into Packages & Offers. |
| `/coupons/` | `/packages/` | 301 Consolidate | Retires broken 1-character (`⏸`) page. |

---

## 4. Duplicate or Suspicious URL Patterns Requiring Investigation

1. **65 Programmatic Local SEO Doorway Pages (`page-sitemap.xml`)**
   - Observed pattern: `/best-<service>-in-<locality>-bhavnagar-gujarat/` across 5 services × 13 Bhavnagar localities (`ambawadi`, `anantwadi`, `chitra`, `crescent`, `iscon-mega-city`, `iscon-sandurya`, `jewels-circle`, `kaliyabid`, `nilambag`, `shishuvihar`, `vidhyanagar`, `vijayrajnagar`, `waghaeadi-road`).
   - Observed defects: Near-identical ~330-word templates, 3 `<h1>` tags per page, and slug typos (`nenoplatia`, `waghaeadi-road`).
   - **Investigation Needed:** Check Google Search Console for any clicks, impressions, or external backlinks on these 65 URLs before cutover.
   - **Proposed Disposition:** Do **not** recreate them; map 301 redirects by service theme (`best-korean-glass-facial` & `best-hydra-facial` → `/facial/`; `best-nenoplatia` & `best-keratin` → `/hair-treatment/`; `best-bridal-makeup` → `/bridal-makeup/`).

2. **115 Media Attachment Pages (`attachment-sitemap.xml`)**
   - Observed examples: `/hello/slide1-8/`, `/packages/s1/`, `/traditional-ayurvedic-therapy/s19/`.
   - **Investigation Needed:** Confirm whether any attachment URLs receive image-search or referral traffic in GSC.
   - **Proposed Disposition:** Redirect (`301`) to their parent service page or `/` (or retire with `410` if zero traffic/links).

---

## 5. Pages That Should NOT Be Migrated (`410 Gone` Candidates)

| Observed Live URL / Pattern | Reason Not to Migrate | Recommended Cutover Status |
|---|---|---|
| `/sample-page/` | Default WordPress boilerplate page left indexed | `410 Gone` |
| `/best-service-in-location-city/` | Unpopulated SEO template with literal `{service}`, `{location}`, `{city}`, `{state}` tokens | `410 Gone` (or `301` → `/services/` if linked externally) |
| `/2022/03/03/hello-world/` | Default WordPress post containing dummy Melbourne address & Lorem Ipsum sidebar | `410 Gone` |
| `/author/nitish/` | Author archive serving only `Hello world!` | `410 Gone` |
| Empty `/category/*` (6) & `/tag/*` (5) archives | Empty taxonomy pages (`"It seems we can't find what you're looking for."`) | `410 Gone` |

---

## 6. Redirect Implementation Requirements (Pre-Launch Gate)
1. Export full URL inventory from WordPress (`wp_posts`) and Google Search Console (*Pages* + *Links* reports).
2. Populate `redirects.json` (`activeRules`) from the verified inventory and generate host-native rules matching the target hosting platform:
   - Apache/cPanel: `.htaccess` `Redirect 301` / `RewriteRule`
   - Nginx: `return 301` map
   - Cloudflare Pages / Netlify: `_redirects`
3. Verify HTTPS non-www canonicalization (`http://` and `www.` → `https://shivanjaliwellness.com/`) stays single-hop without redirect chains.
4. Keep `redirects.json` with `"implemented": false` until final launch approval.
