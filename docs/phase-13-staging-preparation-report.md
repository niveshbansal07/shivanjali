# Phase 13 Report — Official Brand Asset Integration & Staging Deployment Preparation

**Project:** `D:\Salon\website`  
**Phase:** Phase 13 (Staging Preparation & Pre-Production Integration)  
**Target Domain (Live WordPress Untouched):** `https://shivanjaliwellness.com/`  
**Stack:** Pure HTML5, CSS3, Vanilla JavaScript (ES6+), JSON, and Node.js built-in modules only (zero npm runtime/build dependencies).

---

## 1. Official Brand Assets Integrated

| Asset | Source File | Integrated Output(s) | Status |
|---|---|---|---|
| **Official Brand Logo** | `D:\Salon\cropped-shivanjali-logo.jpg` (`841×281` RGB) | `assets/images/shivanjali-wellness-logo.jpg`, `assets/images/webp/shivanjali-wellness-logo.webp` | Integrated in `components/header.html`, `components/footer.html`, `data/site.json`, and `index.html` JSON-LD `Organization.logo`. |
| **Brand Favicon** | Flame-S emblem cropped from official logo (`Pillow`) | `assets/images/favicon.png` (`64×64` PNG) | Replaced temporary `favicon-sw.svg` across all 14 canonical HTML pages + `404.html`; removed unused `favicon-sw.svg`. |
| **Apple Touch Icon** | Flame-S emblem cropped from official logo (`Pillow`) | `assets/images/apple-touch-icon.png` (`180×180` PNG) | Added to `<head>` of all 14 canonical pages + `404.html`. |
| **Approved Palette** | Confirmed `#803090`, `#C03858`, `#D03848`, `#E03830`, `#FFFFFF` | `assets/css/tokens.css` | Preserved unchanged; matches official logo gradient. |

### Assets Still Optional / Missing
- **Vector SVG Brand Logo:** Only raster JPG (`841×281`) was supplied. Raster JPG + WebP render crisply on white header/footer backgrounds without layout shift; a scalable SVG logo can replace it cleanly in `data/site.json` and `components/` whenever supplied.

---

## 2. Verified Business Information Status

Cross-checked `D:\Salon\address.txt`, `D:\Salon\Salon 1.txt`, `D:\Salon\Salon 2.txt`, and `D:\Salon\Salon 3.txt` against `data/contact.json` and `data/social.json`:
- **Preserved Verified Values:**
  - Brand & Branch: `Shivanjali Wellness` — `Iscon Branch`
  - Address: `Iscon The Fern Resort & Spa, Near Sunderawas Bungalow, Boltalav, Jewels Circle, Bhavnagar 364003, Gujarat, India`
  - Phones: `+91 9726849191`, `+91 7434905000`, `02786640400`
  - Email: `shivanjaliwellness@gmail.com`
  - Verified Google Maps & Social URLs (`Instagram`, `Facebook`, `YouTube`, `X`)
- **Explicitly Still Omitted (Not Invented):**
  - Opening / closing hours (absent in `address.txt` and source files)
  - Separate official WhatsApp Business number
  - Quantitative ratings/review schemas

---

## 3. Pricing, Packages & Membership Import Results

### A. Excel Workbook Import (`D:\Salon\main.xlsx`)
Extended `scripts/import-pricing.mjs` with a dependency-free built-in `node:zlib` `.xlsx` parser (`--xlsx <path>`) while preserving CSV (`--input <dir>`) and `--validate` modes:
- **Imported `171` Services into `data/services.json`** across `9` categories (`status: "IMPORTED"`, currency `INR`):
  - `Ladies Salon` (`ladies-salon`): `60` services (`Beauty Treat` + `Salon For Her`)
  - `Men's Salon` (`mens-salon`): `12` services (`Salon For Him`)
  - `Hair Treatment` (`hair-treatment`): `28` services (`Scalp & Hair Treat`, including 6 weekly-sitting programs)
  - `Makeup Services` (`makeup`): `8` services (`Make-Up Treat` occasion, groom & modeling)
  - `Bridal Makeup` (`bridal-makeup`): `4` services (`Make-Up Treat` bridal & engagement)
  - `Facial Services` (`facial`): `17` services (`Express Facial`, `Regular Facial`, `Facial Treatments`)
  - `Skin Treatment` (`skin-treatment`): `12` services (`Signature Facial Treatment` + 8-item `Regular Facial Package`)
  - `Spa & Wellness` (`spa-wellness`): `22` services (`Traditional Ayurvedic Therapy`)
  - `Kids Salon & Spa` (`kids-salon`): `8` services (`Little Angels Spa & Salon`, anchored on `/services/#catalogue-kids-salon`)
- **Edge Case Handling Verified:** `Deep Cleaning – Express Facial` (`₹1,699`) preserves `durationMinutes: null` and `durationLabel: "Not clearly specified"` without fabricating minutes.
- **Imported `3` Packages into `data/packages.json`:**
  - `Be the Bride Package`: `₹41,499` (`15` itemized inclusions)
  - `Pre-Air Brush Bridal Package`: `₹49,499` (`15` itemized inclusions)
  - `The Graceful Groom Package`: `₹15,999` (`8` itemized inclusions)

### B. Verified Membership & Giftcards (`D:\Salon\Salon 3.txt`)
Populated `data/memberships.json` (`status: "IMPORTED"`):
- `Silver Card*`: `₹10,000` (Service value `₹13,000`, Validity `12 months`)
- `Golden Card*`: `₹20,000` (Service value `₹27,000`, Validity `12 months`)
- `Diamond Card*`: `₹50,000` (Service value `₹75,000`, Validity `18 months`)
- `Platinum Card*`: `On Request` (`price: null`, `priceLabel: "On Request"`)
- `Giftcards`: `Customize ₹1,000 Onwards` (`minPrice: 1000`)

### C. Pricing Validation Command
- `node scripts/import-pricing.mjs --validate` -> exited `0` (`[OK]` for `services.json`, `packages.json`, `memberships.json`).

---

## 4. Isolated Staging Build (`dist/`)

Created `scripts/build-dist.mjs` and added `dist/` to `.gitignore` so compiled/staged deployment packages never pollute Git commits:
- **Output Path:** `D:\Salon\website\dist\`
- **Included Files:** `62` clean static files (`7,042.4 KB` total) — `index.html`, `404.html`, `sitemap.xml`, `robots.txt`, 13 subpage `*/index.html` directories, `assets/` (CSS, JS, JPG/WebP images, `favicon.png`, `apple-touch-icon.png`), `components/`, and `data/`.
- **Excluded Private/Dev Files:** `.git/`, `.gitignore`, `README.md`, `docs/`, `scripts/`, `pages/`, `redirects.json`, `.gitkeep`s.
- **Automated Scan:** `0` `localhost` or `127.0.0.1` references found anywhere inside `dist/`.

### Server Configuration Templates Prepared (Unactivated)
- `docs/templates/apache.htaccess.template`
- `docs/templates/nginx.conf.template`
Both templates remain unactivated documentation files until hosting provider and Search Console legacy URL verification are confirmed.

---

## 5. Staging Simulation & Full QA Results (`node scripts/serve.mjs --root dist`)

### Static SEO & HTML Integrity Audit (`dist/`)
- `14 / 14` canonical routes checked: `14` unique `<title>` tags, `14` unique `<meta name="description">` tags, `14` exact HTTPS self-referencing canonicals (`https://shivanjaliwellness.com/...`), `1` `<h1>` per page, valid JSON-LD on every page, official `favicon.png` + `apple-touch-icon.png` on every page, and `0` duplicate `id` attributes.

### Live Browser QA Matrix (14 Routes × 5 Viewports = 70 Checks)
Viewports verified on staging server (`http://127.0.0.1:8080/` served strictly from `dist/`):
`360×780`, `390×844`, `768×1024`, `1280×800`, `1440×900`
- **HTTP Statuses:** All 14 canonical routes returned `HTTP 200`; `/sitemap.xml` and `/robots.txt` returned `HTTP 200`; nonexistent path `/nonexistent-staging-check/` returned `HTTP 404` serving `404.html`.
- **Layout & Console:** `0` horizontal overflow on all `70/70` checks, `0` console errors, `0` failed requests, official header/footer logo images loaded (`complete === true`, `naturalWidth > 0`).
- **Interactive Features Verified:**
  - `/services/`: Category filter pills across 171 services (`All (171)` + 9 categories) and live search input (`#catalogue-search-input`).
  - All 8 individual category pages: subcategory filter pills and itemized INR rows.
  - `/packages/`: 3 Bridal/Groom packages + 14 Multi-Sitting hair/skin programs.
  - `/membership/`: 4 Membership tiers (`Silver Card*` through `Platinum Card*`) + `Giftcards` banner.
  - Mobile menu (`390×844`) toggle + `Escape` close; homepage gallery lightbox open, focus trap, and `Escape` close; enquiry topic propagation to `/contact/?topic=...`.

---

## 6. Remaining Manual / Client Dependencies Before Phase 14 Production Cutover

1. **Hosting Environment Confirmation:** Confirm production web server type (Apache, Nginx, LiteSpeed, or managed static host/CDN) before applying `docs/templates/`.
2. **Search Console Audit:** Export indexed URLs from live WordPress (`https://shivanjaliwellness.com/`) to validate whether any of the 65 legacy locality URLs, 115 media attachments, or 15 category/service URLs listed in `docs/wordpress-redirect-migration-map.md` receive impressions or external backlinks before activating 301 rules.
3. **Optional Additions:** Supply vector `.svg` brand logo, official business opening hours, and WhatsApp Business number if desired prior to go-live.
4. **Live WordPress Safety Confirmed:** Zero edits were made to live WordPress files, database, DNS, or public hosting.
