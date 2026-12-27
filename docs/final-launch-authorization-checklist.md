# Final Launch Authorization Checklist — Shivanjali Wellness

**Project:** `D:\Salon\website`  
**Phase:** Phase 14 (Final Pre-Launch Gate)  
**Strict Status Classification:** `Verified` | `Prepared` | `Requires access` | `Requires client approval` | `Not verified`

---

## 1. Static Website, Content & Asset Readiness

| Check | Evidence / Notes | Classification |
|---|---|---|
| Pure HTML5 + CSS3 + Vanilla JS + JSON stack | Zero npm runtime dependencies, zero frontend frameworks | `Verified` |
| Isolated `dist/` build generated (`62` files, `7,042.4 KB`) | Cleanly excludes `.git/`, `docs/`, `scripts/`, `redirects.json`, `.gitignore` | `Verified` |
| Zero `localhost` / `127.0.0.1` references in `dist/` | Automated `build-dist.mjs` + `verify-dist-rehearsal.mjs` pass | `Verified` |
| Official Brand Logo integrated cleanly | `shivanjali-wellness-logo.jpg` + `.webp` in header, footer & JSON-LD | `Verified` |
| Official Favicon & Apple Touch Icon (`64×64` & `180×180` PNG) | Linked across all `14` canonical HTML pages + `404.html` | `Verified` |
| Vector `.svg` Logo Source | Only raster JPG supplied; optional upgrade if client provides `.svg` | `Requires client approval` (Optional) |
| Verified Business NAP, 3 Phones, Email, Maps & 4 Social URLs | Matched against `D:\Salon\address.txt` and JSON data | `Verified` |
| Business Opening Hours | Confirmed by owner and present in the source JSON; production build renders daily hours and LocalBusiness schema | `Implemented Phase 23; verify on production after cutover` |
| WhatsApp Business Number | Not confirmed; existing telephone fallback remains | `Requires client confirmation` |
| `171` Services Pricing Imported from `D:\Salon\main.xlsx` | `node scripts/import-pricing.mjs --validate` passes; rendered on `/services/` + `8` category pages | `Verified` |
| `3` Bridal & Groom Packages + `14` Multi-Sitting Programs | Exact INR pricing & inclusions rendered on `/packages/` | `Verified` |
| `4` Membership Cards (`Silver`–`Platinum`) + `Giftcards` | Exact verified values from `Salon 3.txt` rendered on `/membership/` | `Verified` |

---

## 2. Technical SEO, QA & Migration Readiness

| Check | Evidence / Notes | Classification |
|---|---|---|
| Unique `<title>`, `<meta description>`, 1 `<h1>`, self-canonical on all `14` pages | Static audit `14/14` passed with `0` issues | `Verified` |
| `sitemap.xml` (`14` HTTPS URLs) & `robots.txt` | Returning `HTTP 200` in staging simulation | `Verified` |
| Valid JSON-LD (`BeautySalon`, `DaySpa`, `Organization`, `WebSite`, `WebPage`, `BreadcrumbList`) | Validated on all `14` pages; zero fabricated ratings/hours/prices | `Verified` |
| `14 × 5` Responsive & Interactive QA (`360px`–`1440px`) | `70/70` passed: `0` console errors, `0` failed requests, `0` overflow | `Verified` |
| Client-Side Contact Behavior (`mailto:`, `tel:`, `?topic=`) | Honest links verified; no fake backend form claim | `Verified` |
| Redirect Rehearsal Suite (`scripts/test-redirects.mjs`) | `60/60` assertions passed against `sitemap.xml` and `dist/` (`0` chains/loops/collisions) | `Verified` |
| Production Redirect Rules Remain Inactive (`redirects.json`) | `implemented: false`, `activeRules: []` | `Verified` |
| Apache & Nginx Configuration Templates | Written in `docs/templates/`; not deployed | `Prepared` |
| Lab Lighthouse / Real-Device Core Web Vitals | Requires live HTTPS + gzip/Brotli host + real devices | `Not verified` |

---

## 3. Hosting, Backups & Google Search Console Prerequisites (Blockers Before Go-Live)

| Prerequisite / Blocker | Required Action | Classification |
|---|---|---|
| Hosting Provider, Server Engine (`Apache`/`Nginx`/`LiteSpeed`), `DocumentRoot`, PHP/DB Access | Provide verified hosting panel / SSH access | `Requires access` |
| DNS Registrar & SSL Certificate Management Access | Provide DNS zone export + low-TTL window confirmation | `Requires access` |
| Remote Staging Subdomain Verification | Deploy `dist/` to staging host and confirm HTTPS + server headers | `Requires access` |
| Google Search Console Legacy URL Export (65 Locality + 115 Attachment + 15 Legacy URLs) | Verify real traffic/backlinks before enabling 301 redirects | `Requires access` |
| Full Off-Server WordPress Database & `wp-content/` Backup | Execute Section 1 of `wordpress-backup-and-restore-guide.md` | `Requires access` |
| Test Restore of WordPress Backup Archive | Prove backup restoration works on scratch target | `Not verified` |
| Cutover Window & Maintenance Sign-Off | Client sign-off for cutover schedule & WordPress freeze | `Requires client approval` |
| Live Production Cutover Execution Authorization | Explicit written authorization required to begin Phase 15 / Go-Live | `Requires client approval` |

---

## 4. Launch Authorization Gate

> **DO NOT DEPLOY YET.** Production cutover cannot begin until:
> 1. Hosting panel/SSH, DNS registrar, and Google Search Console access are granted (`Requires access`).
> 2. Full off-server WordPress database & filesystem backups are taken and restore-verified (`Not verified`).
> 3. Legacy WordPress redirect rules are verified against GSC click/backlink data (`Requires access`).
> 4. Explicit client approval is provided to switch the live `DocumentRoot` (`Requires client approval`).
