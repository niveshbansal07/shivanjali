# Phase 14 Report — Production Migration Rehearsal & Pre-Launch Audit

**Project:** `D:\Salon\website`  
**Status Classification Key:** `Verified` | `Prepared` | `Requires access` | `Requires client approval` | `Not verified`  
**Live WordPress Domain (Untouched):** `https://shivanjaliwellness.com/`

> [!IMPORTANT]
> This rehearsal does **NOT** authorize or execute live deployment. WordPress, DNS, hosting files, and redirect rules remain completely untouched.

---

## 1. Environment Discovery

| Item | Current Finding | Status |
|---|---|---|
| Live CMS & Theme (Observed Publicly in Phase 01) | WordPress `7.0.9`, Customify `0.4.20`, Elementor `4.4.1`, Essential Addons `6.8.11`, SKT Templates `7.0.9` | `Verified` |
| Active Public WP Plugins Observed | Yoast SEO, Google Site Kit (`1.187.0`), Contact Form 7 (`6.1.6`), Coupon Wheel, Popup Maker, Click to Chat for WhatsApp (`4.48`) | `Verified` |
| Public URL Canonicalization Observed | `http://` -> `https://`, `www.` -> non-`www`, non-trailing-slash -> trailing slash | `Verified` |
| Hosting Provider & Account Panel | Hosting vendor & panel access not supplied; no credentials requested or stored | `Requires access` |
| Server Engine (`Apache` / `Nginx` / `LiteSpeed`) | Cannot inspect server response config or panel without hosting access | `Requires access` |
| PHP Version & WordPress Database Credentials | Server-side inspection unavailable without hosting/SSH access | `Requires access` |
| Server `DocumentRoot` Filesystem Path | Exact production directory path unknown until hosting access is granted | `Requires access` |
| DNS Registrar & Zone Records (`A`/`AAAA`/`MX`/`TXT`) | External registrar access not supplied | `Requires access` |
| SSL/TLS Certificate Mechanism & Auto-Renewal | HTTPS active publicly; host renewal setup (Let's Encrypt/AutoSSL) unconfirmed | `Requires access` |
| CDN / Server Page Cache / WAF | Edge CDN or LiteSpeed/Redis server cache unconfirmed without host panel | `Requires access` |
| Dedicated Remote Staging Environment | No public staging host/subdomain provided; local `dist/` staging simulation used instead | `Requires access` |

---

## 2. Google Search Console & SEO Migration Rehearsal

### A. GSC Pre-Cutover Export Checklist (Mandatory Before Redirect Activation)
| GSC Export Item | Purpose | Status |
|---|---|---|
| Top Indexed Pages Export (`Pages` report) | Confirm which legacy URLs currently hold indexation | `Requires access` |
| 16-Month Clicks & Impressions by Page | Identify every legacy URL receiving real organic search traffic | `Requires access` |
| Organic Landing Pages & Top Queries | Preserve rankings on high-performing service/location pages | `Requires access` |
| External Backlinks Export (`Links` -> Top linked pages) | Ensure backlink equity is preserved via single-hop 301s | `Requires access` |
| `65` Locality Landing Pages Check (`/best-<service>-in-<locality>-bhavnagar-gujarat/`) | Determine whether any of the 65 programmatic doorway pages earn non-zero clicks/links before mapping 301 vs 410 | `Requires access` |
| `115` WordPress Media Attachment Pages (`attachment-sitemap.xml`) | Confirm negligible clicks/links and keep retired (`404`/`410`) or image-parent consolidated | `Requires access` |

### B. Automated Redirect Rehearsal Results (`scripts/test-redirects.mjs`)
- **Command Run:** `node scripts/test-redirects.mjs --http http://127.0.0.1:8080`
- **Result:** **`60 / 60` assertions passed** (`Verified`):
  - Redirect config remains strictly inactive (`implemented: false`, `activeRules: []`).
  - `2` preserved routes (`/` and `/packages/`) match `sitemap.xml` and return `HTTP 200` from `dist/`.
  - All `15` proposed `redirectToCanonical` targets resolve directly to valid canonical `sitemap.xml` routes and existing `dist/` index files (`HTTP 200` ready).
  - All `5` investigation service category targets (`facial/`, `hair-treatment/`, `bridal-makeup/`) resolve cleanly with zero redirects to `/`.
  - **`0` redirect chains**, **`0` redirect loops**, **`0` canonical collisions**, **`0` homepage catch-all redirects**, and trailing-slash pattern consistency (`^slug/?$`) confirmed so non-trailing-slash legacy URLs will normalize in 1 hop.
  - All concrete legacy/junk URLs (`/about-us/`, `/sample-page/`, `/best-service-in-location-city/`, `/2022/03/03/hello-world/`, `/author/nitish/`, etc.) cleanly return `HTTP 404` while rules remain unactivated.
- **Host Redirect Activation:** Apache (`docs/templates/apache.htaccess.template`) and Nginx (`docs/templates/nginx.conf.template`) rule templates are prepared and kept commented/inactive until server type is verified (`Prepared` / `Requires access`).

---

## 3. Dist Build, Asset & Security Rehearsal (`scripts/verify-dist-rehearsal.mjs`)

- **Pricing Validation (`node scripts/import-pricing.mjs --validate`):** Passed (`Verified` — `services.json`: `171` active services, `packages.json`: `3` bridal/groom packages, `memberships.json`: `4` membership tiers + `1` giftcard entry).
- **Clean Build (`node scripts/build-dist.mjs`):** Built `62` files totaling `7,042.4 KB` uncompressed (`Verified`):
  - `.html`: `21` files (`217.8 KB` — `14` canonical route files + `404.html` + `6` reusable fragments in `components/`)
  - `.css`: `5` files (`48.4 KB`)
  - `.js`: `3` files (`34.8 KB`)
  - `.json`: `7` files (`92.3 KB`)
  - `.webp`: `11` files (`734.1 KB`)
  - `.jpg`: `11` image fallback files (`5,900.1 KB`)
  - `.png`: `2` brand icons (`13.7 KB` — `favicon.png`, `apple-touch-icon.png`)
  - `.xml` + `.txt`: `2` files (`1.2 KB` — `sitemap.xml`, `robots.txt`)
- **Performance & Asset Readiness:**
  - Google Fonts loaded with `preconnect` + `display=swap` (`Verified`).
  - `NonDeferredScripts: 0`, `InlineExecScripts: 0`, `InlineStyles: 0` (`Verified`).
  - Hero LCP portraits load eagerly with `fetchpriority="high"`; below-the-fold images use WebP `<picture>` sources, `width`/`height` dimensions, and `loading="lazy"` (`Verified`).
  - Lab Lighthouse / Core Web Vitals (LCP ms, CLS, INP ms): **`Not verified`** (requires browser Lighthouse run against compressed HTTPS host; not fabricated).
- **Security & Exposure Gates (`dist/`):**
  - `.git/`, `.gitignore`, `docs/`, `scripts/`, `pages/`, `redirects.json`, `README.md`, and `.env` completely absent from `dist/` (`Verified`).
  - `UnsafeTargetBlank: 0`, `LocalhostHits: 0`, exposed secrets/credentials `0` (`Verified`).
  - Static contact integration (honest `mailto:`, `tel:`, verified Google Maps link, and `?topic=` context without unverified backend POST claims) (`Verified`).
  - Server-level headers (`Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, Gzip/Brotli, `Cache-Control`) documented in server templates (`Prepared`, deployment `Requires access`).

---

## 4. Final Staging Browser QA Matrix (`http://127.0.0.1:8080/`)

- **Scope:** All `14` canonical routes across `5` viewports (`360×780`, `390×844`, `768×1024`, `1280×800`, `1440×900` = **`70` checks**) served strictly from `dist/`:
  - **Result:** `70/70` passed (`Verified`) — `HTTP 200`, `0` console errors, `0` failed asset requests, `0` horizontal overflow, official brand logo loaded in header and footer on every page.
  - Confirmed interactive category filters + live search across `171` services on `/services/`, itemized INR pricing on all `8` category pages, `3` Bridal/Groom packages + `14` multi-sitting programs on `/packages/`, `4` membership tiers + `Giftcards` on `/membership/`, `?topic=` preselection and `tel:`/`mailto:` links on `/contact/`, `HTTP 200` on `/sitemap.xml` & `/robots.txt`, and `HTTP 404` on `/sample-page/` & `/nonexistent-404/`.

---

## 5. Companion Phase 14 Documents

- [production-cutover-runbook.md](file:///D:/Salon/website/docs/production-cutover-runbook.md) (`Prepared`)
- [wordpress-backup-and-restore-guide.md](file:///D:/Salon/website/docs/wordpress-backup-and-restore-guide.md) (`Prepared`)
- [final-launch-authorization-checklist.md](file:///D:/Salon/website/docs/final-launch-authorization-checklist.md) (`Prepared`)
