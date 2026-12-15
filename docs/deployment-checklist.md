# Hosting-Independent Static Deployment Checklist — Shivanjali Wellness

**Project:** `D:\Salon\website`  
**Target Origin:** `https://shivanjaliwellness.com`  
**Status:** Pre-Launch Checklist Only (do **not** deploy or modify live WordPress until explicit approval)

---

## 1. Files to Deploy vs. Exclude from Public Web Root

### Include in Public Web Root (`200 OK` Static Hosting)
- `index.html`, `404.html`, `sitemap.xml`, `robots.txt`
- `about/index.html`, `services/index.html`, `contact/index.html`
- `ladies-salon/index.html`, `mens-salon/index.html`, `makeup/index.html`, `bridal-makeup/index.html`, `facial/index.html`, `skin-treatment/index.html`, `hair-treatment/index.html`, `spa-wellness/index.html`
- `packages/index.html`, `membership/index.html`
- `assets/` (`css/`, `js/`, `images/` including `webp/` & `favicon-sw.svg`, `fonts/`)
- `components/` (`header.html`, `navigation.html`, `footer.html`, `breadcrumbs.html`, `whatsapp-cta.html`, `contact-block.html`)
- `data/` (`site.json`, `contact.json`, `social.json`, `navigation.json`, `services.json`, `packages.json`, `memberships.json`)

### Exclude from Public Web Root (Dev / Internal Only)
- `.git/`, `.gitignore`, `README.md`
- `docs/` (internal planning, audit, and SEO documentation)
- `scripts/` (`serve.mjs`, `import-pricing.mjs`)
- `pages/.gitkeep`, `redirects.json` (used to generate host-native redirect config rather than served publicly)

---

## 2. Hosting & Server Configuration Requirements (`Requires Hosting Access`)

| Requirement | Target Behavior | Verification Status |
|---|---|---|
| **Static Directory Index** | Serve `index.html` automatically for `/` and `/<slug>/` | Verified locally (`serve.mjs`); **Requires hosting access** in production |
| **Trailing Slash Consistency** | Redirect non-trailing-slash directory URLs (`/about` → `/about/`) with HTTP `301` | **Requires hosting access** |
| **HTTPS & Canonical Host** | Enforce `https://shivanjaliwellness.com/` (single-hop `http://` & `www.` → `https://shivanjaliwellness.com/`) | **Requires hosting access** |
| **Custom 404 Handling** | Serve `/404.html` with genuine **HTTP `404`** status (never `200` soft-404) | Verified locally (`serve.mjs`); **Requires hosting access** |
| **MIME Types** | `.html` (`text/html`), `.css` (`text/css`), `.js` (`text/javascript`), `.json` (`application/json`), `.xml` (`application/xml`), `.txt` (`text/plain`), `.svg` (`image/svg+xml`), `.webp` (`image/webp`), `.jpg` (`image/jpeg`) | Verified locally (`serve.mjs`); **Requires hosting access** |
| **Gzip / Brotli Compression** | Enable Brotli or Gzip for `.html`, `.css`, `.js`, `.json`, `.xml`, `.txt`, `.svg` | **Requires hosting access** |
| **Cache-Control Policy** | Short cache/revalidation (`max-age=300` or `no-cache`) on `.html`, `sitemap.xml`, `robots.txt`, `components/*.html`, `data/*.json`; longer cache (`max-age=604800`+) on `/assets/images/`, `/assets/css/`, `/assets/js/` (or cache-busted filenames on updates) | **Requires hosting access** |
| **Server Security Headers** | Recommended: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN` (or CSP `frame-ancestors 'self'`), and tailored CSP allowing `fonts.googleapis.com` / `fonts.gstatic.com` | **Requires hosting access** |

---

## 3. Pre-Cutover & Post-Cutover Operational Steps (`Requires Client Approval / Access`)
1. Back up live WordPress files and database (`shivanjaliwellness.com`) completely before any DNS or hosting switch.
2. Export Google Search Console (*Pages*, *Top Queries*, *Links*) and GA4 landing page baselines.
3. Stage the static site on a password-protected or `noindex` preview URL for final visual and mobile device sign-off.
4. Apply verified `301` / `404` / `410` rules from `docs/wordpress-redirect-migration-map.md` in the production server config.
5. Deploy static files (excluding `docs/`, `scripts/`, `.git/`), verify HTTPS + `404` status + redirects with zero chains/loops.
6. Submit `https://shivanjaliwellness.com/sitemap.xml` in Google Search Console and run URL Inspection on `/` and key service pages.
7. Test Lighthouse (Mobile & Desktop) and PageSpeed Insights on live HTTPS URLs.
