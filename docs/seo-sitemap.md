# Website Sitemap & Page Evaluation — Shivanjali Wellness

**Branch:** Iscon Branch, Bhavnagar, Gujarat  
**Status:** Planned Architecture Only (pages not yet built; pricing/service depth pending official Excel catalogue)

---

## 1. Proposed 14-Page Core Sitemap

| # | Page | Planned Canonical URL | Core Role & User Intent | Indexability |
|---|---|---|---|---|
| 1 | Home | `/` | Unisex brand entry, balanced men's + women's positioning, pillar overview & pricing highlights | `index, follow` |
| 2 | About Us | `/about/` | Brand background, Iscon The Fern Resort & Spa branch context, unisex care standards | `index, follow` |
| 3 | All Services | `/services/` | Complete filterable/searchable pricing catalogue across all categories, durations & genders | `index, follow` |
| 4 | Ladies Salon | `/ladies-salon/` | Women's hair styling, coloring, beauty/waxing/threading & hand/feet care | `index, follow` |
| 5 | Men's Salon | `/mens-salon/` | Men's haircuts, beard grooming, shaving, hair color & men's grooming | `index, follow` |
| 6 | Makeup Services | `/makeup/` | Party, engagement, HD, airbrush, groom & editorial/photoshoot makeup | `index, follow` |
| 7 | Bridal Makeup | `/bridal-makeup/` | Dedicated wedding-day bridal looks, trials & pre-bridal journeys | `index, follow` |
| 8 | Facial Services | `/facial/` | Signature & maintenance glow facials (distinct from corrective skin programs) | `index, follow` |
| 9 | Skin Treatments | `/skin-treatment/` | Concern-oriented skin care (acne, pigmentation, de-tan, anti-aging, skin firming) | `index, follow` |
| 10 | Hair Treatments | `/hair-treatment/` | Restorative & scalp therapies (keratin, nanoplastia, hair spa, hair fall/dandruff care) | `index, follow` |
| 11 | Spa & Wellness | `/spa-wellness/` | Body massages, western spa rituals & traditional Ayurvedic therapies | `index, follow` |
| 12 | Packages | `/packages/` | Multi-service bundled packages (bridal, groom, couple, wellness) & active offers | `index, follow` |
| 13 | Membership | `/membership/` | Membership plans & gift card programs | `index, follow` |
| 14 | Contact Us | `/contact/` | Verified Iscon Branch address, phones, email, Google Maps link & booking contact | `index, follow` |

### Technical Utility Files (Excluded from Main Navigation)
- `/404.html` — `noindex, follow` (created as technical placeholder)
- `/sitemap.xml` & `/robots.txt` — Crawl directives & canonical page index (to be generated at implementation)

---

## 2. Page Evaluation & Consolidation Decisions

### Pages Evaluated for Potential Overlap
1. **Facial Services (`/facial/`) vs. Skin Treatments (`/skin-treatment/`)**
   - *Evaluation:* Moderate overlap risk if both pages use generic `"skin & facial"` copy.
   - *Recommendation:* Keep separate **with strict intent boundaries** — `/facial/` covers glow, relaxation, and signature facials; `/skin-treatment/` covers concern-led corrective protocols (acne, pigmentation, sun tan, anti-aging).
   - *Consolidation Trigger:* If the upcoming Excel pricing sheet contains fewer than 4 distinct non-facial skin treatments, consolidate both into a single `/skin-treatment/` (or `/facial-skin-care/`) page to prevent thin content.

2. **Makeup Services (`/makeup/`) vs. Bridal Makeup (`/bridal-makeup/`)**
   - *Evaluation:* Distinct commercial intent — general occasion/party/HD/airbrush/groom makeup vs. full bridal & pre-bridal wedding bookings.
   - *Recommendation:* Keep separate, ensuring `/makeup/` does not target `"bridal makeup"` as its primary H1/title and cross-links to `/bridal-makeup/`.
   - *Consolidation Trigger:* If the Excel sheet lists only 1–2 bridal entries with no pre-bridal breakdown, evaluate merging bridal pricing onto `/makeup/` + `/packages/`.

3. **Ladies Salon (`/ladies-salon/`) & Men's Salon (`/mens-salon/`) vs. Hair Treatments (`/hair-treatment/`)**
   - *Evaluation:* Clear intent split — gender-specific salon styling/cuts/coloring/grooming vs. gender-neutral restorative hair & scalp treatments.
   - *Recommendation:* Keep all three distinct.

4. **Spa & Wellness (`/spa-wellness/`)**
   - *Evaluation:* Legacy WordPress split this into `/wellness-experience/` (138 words) and `/traditional-ayurvedic-therapy/` (816 words).
   - *Recommendation:* Consolidate Western spa rituals and Ayurvedic therapies into one stronger `/spa-wellness/` pillar with clearly anchored subsections unless Excel pricing shows 12+ standalone Ayurvedic therapy SKUs.

### Legacy Categories Intentionally NOT Given Standalone Pages
- **Waxing, Threading & Bleaching** (`legacy /beauty-treat/`) → House inside `/ladies-salon/` (and `/services/`).
- **Manicure & Pedicure** (`legacy /treat-for-your-hand-and-feet/`) → House inside `/ladies-salon/` (and unisex nail care inside `/mens-salon/` + `/services/`).
- **Kids Salon** (`legacy /little-angles-spa-salon/`, 81 words) → House as a Kids section inside `/services/` (avoid thin <100-word standalone pages).
- **Offers & Coupons** (`legacy /offers/`, `/coupons/`) → House inside `/packages/` (no empty/thin promo pages).
- **65 Locality-Swap Pages** (`legacy /best-*-in-<locality>-bhavnagar-gujarat/`) → Do **not** recreate; consolidate via 301 redirects once verified.

---

## 3. Pure Static HTML Routing Note (Structural Decision)
In a framework-free HTML/CSS/JS site:
- Creating directory-index folders (`/about/index.html`, `/services/index.html`, `/ladies-salon/index.html`, etc.) makes every canonical trailing-slash URL work natively on any static host and on `node scripts/serve.mjs` without server rewrite rules.
- Alternatively, keeping flat files in `/pages/*.html` requires host-level rewrite rules (`.htaccess` / Nginx / CDN config) to serve `/about/` cleanly.
- **Recommended:** Use directory-index folders (`/about/index.html` → `/about/`) when building pages in Phase 04+, or confirm hosting rewrite support before creating `pages/*.html`.
