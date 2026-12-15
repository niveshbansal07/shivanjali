# Excel Pricing Workbook Specification — Shivanjali Wellness

> [!IMPORTANT]
> **Status:** Specification Only — No service names, prices, durations, packages, membership tiers, or offers are currently confirmed. Example formats below illustrate data types only, **not** actual salon pricing.

---

## 1. Workbook Structure & Zero-Dependency Export Workflow

The master Excel workbook must contain four structured worksheets:
1. `Services` → exported as `services.csv`
2. `Packages` → exported as `packages.csv`
3. `Memberships` → exported as `memberships.csv`
4. `Offers` → exported as `offers.csv`

### Export & Import Commands
Because the project uses **zero external npm packages**, binary `.xlsx` files are not parsed directly by Node.js:
1. Export each worksheet from Excel using **Save As → CSV UTF-8 (Comma delimited) (`*.csv`)** into a local staging folder (for example, `data-imports/`).
2. Run validation first (never modifies `data/*.json`):
   ```text
   node scripts/import-pricing.mjs --input <csv-folder> --validate
   ```
3. Once validation passes with zero errors, import into `data/services.json`, `data/packages.json`, and `data/memberships.json`:
   ```text
   node scripts/import-pricing.mjs --input <csv-folder>
   ```

---

## 2. Worksheet 1 — `Services` (`services.csv`)

| Column Header | Requirement | Accepted Format & Validation Rules |
|---|---|---|
| `Service ID` | **Mandatory** | Unique non-empty identifier (e.g., `SVC-HAIR-01`). Case-insensitive duplicates are rejected. |
| `Service Name` | **Mandatory** | Non-empty display name. Preserves UTF-8 / Unicode characters. |
| `Category` | **Mandatory** | Must match a canonical category ID (`ladies-salon`, `mens-salon`, `hair-treatment`, `makeup`, `bridal-makeup`, `facial`, `skin-treatment`, `spa-wellness`) or accepted display alias (e.g., `Ladies Salon`, `Men's Salon`, `Spa & Wellness`). Unknown categories are rejected. |
| `Description` | *Optional* | Concise factual description. Leave blank (`""`) if not needed. |
| `Price` | **Mandatory** | Positive numeric INR value (e.g., `950` or `1250.50`; optional `₹` prefix and commas stripped cleanly). Blank, `0`, negative, or text values (`TBD`, `N/A`) are **rejected**. |
| `Duration` | *Optional* | Positive integer minutes (e.g., `45` or `45 min`). Leave blank if duration does not apply — **never assumed**. Non-numeric strings are rejected. |
| `Availability/status` | **Mandatory** | One of: `active`, `inactive`, `seasonal`, `unavailable`. |

---

## 3. Worksheet 2 — `Packages` (`packages.csv`)

| Column Header | Requirement | Accepted Format & Validation Rules |
|---|---|---|
| `Package ID` | **Mandatory** | Unique non-empty identifier (e.g., `PKG-01`). Duplicates rejected. |
| `Package Name` | **Mandatory** | Non-empty official package title. |
| `Included Services` | **Mandatory** | Pipe-separated (`|`) list of valid `Service ID`s from `services.csv` (e.g., `SVC-01|SVC-04`). Unrecognized IDs are rejected. |
| `Price` | **Mandatory** | Positive numeric INR value (`> 0`). Blank or invalid prices are rejected. |
| `Validity` | *Optional* | Validity window text (e.g., `60 days`) or blank if single-visit. |
| `Terms/conditions` | *Optional* | Factual booking or usage conditions; leave blank if none. |
| `Availability/status` | **Mandatory** | One of: `active`, `inactive`, `seasonal`, `unavailable`. |

---

## 4. Worksheet 3 — `Memberships` (`memberships.csv`)

| Column Header | Requirement | Accepted Format & Validation Rules |
|---|---|---|
| `Membership ID` | **Mandatory** | Unique non-empty identifier (e.g., `MEM-01`). Duplicates rejected. |
| `Membership Name` | **Mandatory** | Non-empty official membership tier name. |
| `Price` | **Mandatory** | Positive numeric INR value (`> 0`). |
| `Benefits` | **Mandatory** | Non-empty summary or pipe-separated (`|`) list of included benefits. |
| `Validity` | **Mandatory** | Explicit validity period (e.g., `12 months`). |
| `Terms/conditions` | **Mandatory** | Explicit membership conditions and applicability rules. |
| `Availability/status` | **Mandatory** | One of: `active`, `inactive`, `seasonal`, `unavailable`. |

---

## 5. Worksheet 4 — `Offers` (`offers.csv`)

| Column Header | Requirement | Accepted Format & Validation Rules |
|---|---|---|
| `Offer ID` | **Mandatory** | Unique non-empty identifier (e.g., `OFF-01`). Duplicates rejected. |
| `Offer Name` | **Mandatory** | Non-empty promotional title. |
| `Applicable Services/Packages` | **Mandatory** | Pipe-separated (`|`) list of valid `Service ID`s and/or `Package ID`s, or `ALL`. Invalid IDs are rejected. |
| `Discount/value` | **Mandatory** | Explicit discount or value string (e.g., `15%` or `₹500 off`). |
| `Start Date` | **Mandatory** | ISO-8601 date (`YYYY-MM-DD`). Invalid calendar dates are rejected. |
| `End Date` | **Mandatory** | ISO-8601 date (`YYYY-MM-DD`), must be on or after `Start Date`. |
| `Terms/conditions` | **Mandatory** | Explicit offer eligibility and redemption terms. |
| `Availability/status` | **Mandatory** | One of: `active`, `inactive`, `seasonal`, `unavailable`. |

---

## 6. Schema & Business Edge Cases to Confirm Before Import
1. **Tiered / Hair-Length Pricing:** If hair services or treatments vary by length (`Short / Medium / Long`) or specialist tier, confirm whether each variant should be exported as its own `Service ID` row or as structured tier columns before the display UI is built.
2. **Tax / GST Presentation:** Confirm whether supplied Excel prices are inclusive or exclusive of GST so the website displays accurate tax notes.
3. **Unisex vs. Gender Split:** Confirm whether shared treatments (e.g., facials or hair spa) have identical prices for men and women or separate `Service ID`s.
4. **Gift Cards:** Confirm whether gift cards are included inside `Memberships` or in a dedicated list.
