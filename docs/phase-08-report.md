# Phase 08 Report — Pricing Catalogue & Excel Integration Readiness

**Project:** `D:\Salon\website`  
**Status:** Preparation Complete — Pending Official Excel Pricing Workbook

---

## 1. Existing Data Schemas Audited

All three pricing JSON files remain untouched in their clean pending state (`"status": "PENDING_EXCEL_IMPORT"`, currency `"INR"`, symbol `"₹"`):

- **`data/services.json`**: `{ status, currency, currencySymbol, lastUpdated, categories: [], items: [] }`
  - Service item contract: `{ id, name, categoryId, description (optional, null), durationMinutes (optional, null), price (mandatory positive number), status, isActive }`.
- **`data/packages.json`**: `{ status, currency, currencySymbol, lastUpdated, items: [], offers: [] }`
  - Package item contract: `{ id, name, includedServices (Service ID array), price, validity (optional, null), terms (optional, null), status, isActive }`.
  - Offer item contract: `{ id, name, applicableTargets, discountValue, startDate (YYYY-MM-DD), endDate (YYYY-MM-DD), terms, status, isActive }`.
- **`data/memberships.json`**: `{ status, currency, currencySymbol, lastUpdated, tiers: [], giftCards: [] }`
  - Membership tier contract: `{ id, name, price, benefits (array), validity, terms, status, isActive }`.

---

## 2. Importer Audit Findings (`scripts/import-pricing.mjs`)

### Findings Before Phase 08
- Only checked top-level JSON keys in `data/*.json` and lacked CSV parsing, numeric price rejection, optional duration handling, duplicate-ID detection, category validation, offer date verification, and atomic write protection.

### Upgrades Implemented (Zero External Dependencies)
- Added a dependency-free **RFC 4180 UTF-8 CSV parser** (`parseCsv`) stripping optional UTF-8 BOM and preserving Unicode (`₹`, accented/regional characters).
- Added **`--input <csv-dir> [--validate | --dry-run]`** importing `services.csv`, `packages.csv`, `memberships.csv`, and `offers.csv`.
- **Strict Validation Rules:**
  - Rejects missing, empty, zero, negative, or non-numeric prices (`parseStrictPrice`).
  - Treats `Duration` as strictly optional (`null` when blank; rejects invalid strings without assuming durations).
  - Detects duplicate `Service ID`, `Package ID`, `Membership ID`, and `Offer ID` values (case-insensitive).
  - Validates `Category` against the 8 canonical site categories (and documented aliases), `Included Services` against `services.csv` IDs, and `Offers` targets against `services.csv`/`packages.csv` IDs (or `ALL`).
  - Validates `Start Date` / `End Date` as valid `YYYY-MM-DD` calendar dates with `End Date >= Start Date`.
  - **Atomic Write Guarantee:** Validates all 4 sheets in memory before writing; on any error or `--validate`/`--dry-run`, exits with code `1` and writes zero files.
  - Explicitly detects `.xlsx` paths and instructs exporting tabs as **CSV UTF-8 (`.csv`)** rather than adding npm packages.

---

## 3. Excel Template Specification

Documented in full in `docs/pricing-excel-template.md`, defining mandatory vs. optional columns, accepted formats, and validation rules for all four worksheets:
1. `Services` (`services.csv`)
2. `Packages` (`packages.csv`)
3. `Memberships` (`memberships.csv`)
4. `Offers` (`offers.csv`)

---

## 4. Pricing Display Audit Across Existing Pages

| Service Category | Relevant Page URL | Suitable Pricing Display Location | Schema Support | Missing Information |
|---|---|---|---|---|
| Overview / Highlights | `/` | Section 4 (`#services` category starting-price pills) & Section 7 (`#packages`) | Yes (`services.json`, `packages.json`, `memberships.json`) | Confirmed Excel SKUs, starting prices, package/membership names & rates |
| All Services Master Menu | `/services/` | Below `#categories` filter bar (itemized category price tables / filterable catalogue) | Yes | Full itemized services, prices, optional durations, GST inclusivity note |
| Ladies Salon | `/ladies-salon/` | Between `01 · Core Areas` (`#ladies-focus-heading`) and `02 · The Approach` | Yes (`categoryId: "ladies-salon"`) | Women's hair, beauty & hand/foot service rows, length tiers (if applicable), prices |
| Men's Salon | `/mens-salon/` | Below `01 · Grooming Pillars` (`#mens-pillars-heading`) | Yes (`categoryId: "mens-salon"`) | Men's haircut, beard & grooming service rows, prices, optional durations |
| Makeup Services | `/makeup/` | Below `01 · Occasions` (`#makeup-occasions-heading`) | Yes (`categoryId: "makeup"`) | Occasion/HD/airbrush/groom makeup items & prices |
| Bridal Makeup | `/bridal-makeup/` | Between `01 · The Bridal Experience` and `02 · Wedding Preparation` | Yes (`categoryId: "bridal-makeup"`) | Bridal & pre-bridal service items, prices, consultation terms |
| Facial Services | `/facial/` | Below `01 · Everyday Facial Rituals` (`#facial-pillars-heading`) | Yes (`categoryId: "facial"`) | Facial menu items, prices, optional durations |
| Skin Treatment | `/skin-treatment/` | Below `01 · Focus Areas` (`#skin-concerns-heading`) | Yes (`categoryId: "skin-treatment"`) | Skin care treatment rows, prices, optional durations |
| Hair Treatment | `/hair-treatment/` | Below `01 · Care Pillars` (`#hair-care-heading`) | Yes (`categoryId: "hair-treatment"`) — *note length tiers if used* | Hair & scalp treatment rows, length-tier structure (if applicable), prices |
| Spa & Wellness | `/spa-wellness/` | Between `01 · The Sanctuary` and `02 · Wellness Focus` | Yes (`categoryId: "spa-wellness"`) | Spa & wellness session items, prices, optional durations |
| Packages & Offers | `/packages/` | Section `01 · Package Discovery` (replacing/upgrading `"Explore Our Packages"` notice) | Yes (`packages.json` `items` & `offers`) | Package names, included Service IDs, prices, validity, active offer dates |
| Membership & Gift Cards | `/membership/` | Section `02 · Membership Information` (replacing/upgrading enquiry block) | Yes (`memberships.json` `tiers` & `giftCards`) | Tier names, prices, benefits, validity, terms, gift card details |
| About Us / Contact Us | `/about/`, `/contact/` | No full pricing tables (link to `/services/` and `/packages/`) | N/A | None |

---

## 5. Validation & Regression Results

- **`node scripts/import-pricing.mjs --validate`:** Exited `0` — `[OK]` for `services.json`, `packages.json`, `memberships.json` (`status=PENDING_EXCEL_IMPORT`, `currency=INR`).
- **Temp CSV Dry-Run Tests (in external scratch folder, zero edits to `data/`):**
  - Valid Unicode CSV (`₹` preserved, optional duration empty): `[DRY-RUN OK] Validated 1 services, 1 packages, 1 memberships, 1 offers.`
  - Invalid CSV (bad category, empty price, invalid duration `"abc"`, duplicate `Service ID`): exited `1` with `[FAILED] 4 validation error(s) found. No files were overwritten.`
- **SEO & JSON-LD Integrity:** All 14 HTML pages confirmed valid JSON-LD with zero fabricated `price`, `priceRange`, `priceSpecification`, or `Offer` schema; all canonicals, titles, descriptions, and internal links remained intact.
- **Live 14-Route QA (`http://127.0.0.1:8080/`):**
  - `14/14` routes returned HTTP `200`, `0` console errors, `0` failed network requests, `53/53` rendered images loaded cleanly.
  - `0` horizontal overflow on `/`, `/services/`, `/packages/`, `/membership/`, `/contact/` at `1440px` and `390px`.
  - Mobile menu toggle (`390px`), `/packages/` & `/membership/` enquiry CTAs (`/contact/?topic=...`), homepage audience filters, and gallery lightbox all passed.

---

## 6. Missing Inputs Required for Next Phase
1. Official Excel pricing workbook (exported to UTF-8 CSV tabs: `services.csv`, `packages.csv`, `memberships.csv`, `offers.csv`).
2. Confirmation on GST inclusivity, hair-length tiered pricing (if any), and Gift Card structure.
3. Remaining operational assets: official logo image file, opening hours, and WhatsApp Business number.

---

## 7. Files Changed
- **Modified:** `scripts/import-pricing.mjs`
- **Created:** `docs/pricing-excel-template.md`, `docs/phase-08-report.md`
- **Unchanged Data Files:** `data/services.json`, `data/packages.json`, `data/memberships.json`
- **Commit Message:** `feat: phase 08 prepare pricing catalogue integration`
