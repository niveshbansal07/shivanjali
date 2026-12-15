# Phase 11 Report — Performance, Accessibility & Quality Audit

**Project:** `D:\Salon\website`  
**Scope:** All 14 canonical website pages + `404.html`, shared HTML components, CSS stylesheets, Vanilla JS, and JSON data.

---

## 1. Testing Method & Measurement Boundaries

- **Static Audits (Node.js):** Checked duplicate `id`s, heading level hierarchy, HTML landmarks, empty attributes, inline styles/scripts, WCAG 2.1 contrast ratios, JSON-LD validity, and exact uncompressed byte payloads across all 14 routes.
- **Live Browser QA (`http://127.0.0.1:8080/`):** Tested all 14 routes across 5 viewports (`360x780`, `390x844`, `768x1024`, `1280x800`, `1440x900` — 70 route-viewport checks), network request counts, HTTP status codes, image rendering, keyboard navigation, skip-link focus, focus trapping, and interactive controls.
- **Unmeasured / Not Invented:** `lighthouse`, `chrome`, and `msedge` CLI binaries are not available on PATH in this environment, and `page.evaluate` is disabled in the browser QA sandbox. Therefore, numeric Lighthouse scores and lab/field Core Web Vitals (**LCP ms**, **CLS score**, **INP ms**) were **not** measured directly and are **not** fabricated here.

---

## 2. Performance Measurements & Findings

### Measured Local Payloads & Request Counts
- **Shared Core Bundle (`assets/css/*` + `assets/js/*` + `components/*` + `data/*`):** `65.9 KB` uncompressed total across 15 reusable files.
- **Per-Page Local Payload (HTML + Shared + Unique WebP Images, uncompressed):**
  - `/`: `35.3 KB` HTML + `710.6 KB` (10 WebP images) + `65.9 KB` shared = **`811.8 KB`** (`22` initial HTTP `200` requests on fresh load: 1 HTML, 5 CSS, 2 JS, 6 initial WebP images, 4 component fragments, 4 JSON files; below-the-fold images lazy-loaded).
  - `/about/`: **`361.3 KB`** (`21` requests)
  - `/services/`: **`606.6 KB`** (`24` requests)
  - `/contact/`: **`140.3 KB`** (`18` requests)
  - `/ladies-salon/`: **`214.1 KB`** (`19` requests)
  - `/mens-salon/`: **`270.0 KB`** (`20` requests)
  - `/makeup/`: **`136.4 KB`** (`18` requests)
  - `/bridal-makeup/`: **`214.9 KB`** (`19` requests)
  - `/facial/`: **`236.2 KB`** (`19` requests)
  - `/skin-treatment/`: **`202.2 KB`** (`19` requests)
  - `/hair-treatment/`: **`245.9 KB`** (`19` requests)
  - `/spa-wellness/`: **`235.7 KB`** (`19` requests)
  - `/packages/`: **`174.1 KB`** (`18` requests)
  - `/membership/`: **`265.5 KB`** (`20` requests)

### Performance Characteristics Verified
- Zero frontend frameworks or CSS libraries; all JS runs with `defer`.
- Above-the-fold hero images load with `fetchpriority="high" loading="eager"`; below-the-fold images use `loading="lazy"` and explicit `width`/`height` attributes.
- Google Fonts load asynchronously with `preconnect` and `display=swap`.

---

## 3. Issues Found & Fixes Implemented

| # | Area | Issue Found | Fix Implemented |
|---|---|---|---|
| 1 | **Responsive (`360px`)** | Long email string `shivanjaliwellness@gmail.com` inside large serif `<h2>` caused horizontal overflow on `/packages/` (`17.33px`) and `/membership/` (`12px`) at `360x780`. | Added `min-width: 0` on `.cta-band__card > div` and `overflow-wrap: anywhere` on `.cta-band__card .section-title`, `.contact-card__value`, and `address` in `assets/css/global.css`. Re-verified `0px` overflow at `360x780`. |
| 2 | **Accessibility (Skip-Link)** | Pressing `Enter` on `"Skip to content"` scrolled to `<main id="main-content">`, but `:focus` became `null` because `<main>` lacked `tabindex="-1"`. | Added `tabindex="-1"` to `<main id="main-content">` across all 15 HTML files and `main[tabindex="-1"]:focus { outline: none; }` in `assets/css/global.css`. Re-verified `:focus` lands directly on `#main-content`. |
| 3 | **Accessibility (Modal Lightbox)** | Pressing `Tab` inside `#gallery-lightbox` could escape to background elements behind the overlay. | Added `Tab` / `Shift+Tab` focus trap and background `inert` + `aria-hidden="true"` isolation on header/main/footer while `#gallery-lightbox` is open in `assets/js/main.js`. |
| 4 | **Usability (Sticky Header Anchors)** | Anchor links (`#about`, `#services`, `#contact`, etc.) could land headings partially beneath the sticky header (`~67px`). | Added `scroll-margin-top: 5.5rem` to `section[id], article[id]` in `assets/css/global.css`. |
| 5 | **Accessibility (Color Contrast)** | WCAG 2.1 check showed `#E03830` (brand red endpoint) on `#FFFFFF` is `4.40:1` (large-text AA only, below `4.5:1` for small link hover text). | Updated `.service-tile__link:hover` in `assets/css/components.css` to `--color-brand-berry` (`#C03858`, `5.32:1` AA pass) and added subtle `text-shadow` on `.btn--gradient` without altering official brand palette values. |
| 6 | **Code Quality / Cleanup** | Unused `.nav-toggle__line` markup/CSS and unclosed mobile drawer state if viewport widened from mobile to desktop (`>= 1152px`). | Removed unused `.nav-toggle__line` spans (`components/header.html`) and CSS (`components.css`); added `resize` reset handler in `assets/js/main.js`. |

---

## 4. Accessibility Audit Summary

- **Landmarks & Headings:** Every page contains semantic `<header>`, `<nav>`, `<main id="main-content" tabindex="-1">`, and `<footer>` landmarks, 1 `<h1>`, and zero skipped heading levels across all 15 HTML files.
- **Duplicate IDs / Empty Attrs / Inline Code:** `0` duplicate IDs, `0` unintended empty attributes, `0` inline `style=""` attributes, and `0` executable inline `<script>` tags across all 15 HTML files.
- **WCAG 2.1 Contrast Ratios (Verified):**
  - `#1F1E24` on `#FFFFFF` (`16.54:1`) & `#FAF9F7` (`15.72:1`) — Pass
  - `#4E4C54` on `#FFFFFF` (`8.45:1`) & `#FAF9F7` (`8.03:1`) — Pass
  - `#706D75` on `#FFFFFF` (`5.08:1`) & `#FAF9F7` (`4.83:1`) — Pass
  - `#803090` on `#FFFFFF` (`7.65:1`), `#FAF9F7` (`7.28:1`), `#F7F1F9` (`6.89:1`) — Pass
  - `#FFFFFF` on `#803090` (`7.65:1`), `#C03858` (`5.32:1`), `#D03848` (`4.84:1`) — Pass
- **Keyboard & Reduced Motion:** Verified skip-link, mobile `Menu` `Escape` close + focus return, gallery lightbox focus trap + `ArrowLeft`/`ArrowRight` + `Escape` close + focus return, and `prefers-reduced-motion: reduce` support in CSS and `main.js`.

---

## 5. Final Regression & Responsive Matrix Results

- **`node scripts/import-pricing.mjs --validate`:** Exited `0` (`services.json`, `packages.json`, `memberships.json` intact with `PENDING_EXCEL_IMPORT`).
- **14 Routes × 5 Viewports (`360x780`, `390x844`, `768x1024`, `1280x800`, `1440x900`):** `70/70` combinations passed with **0 horizontal overflow**, **HTTP `200`**, **0 console errors**, **0 failed requests**, and all visible images loaded.

---

## 6. Remaining Limitations & Real-Device Testing Needed

1. **Lab & Field Core Web Vitals (Unmeasured Here):** Run Chrome DevTools Lighthouse (Mobile & Desktop) and PageSpeed Insights once deployed to a public HTTPS host with gzip/Brotli compression enabled to measure real LCP, CLS, and INP.
2. **Real-Device & Assistive Tech Checks:** Test actual touch scrolling, iOS Safari `100vh` / sticky backdrop-filter rendering, TalkBack (Android), and NVDA/VoiceOver screen reader announcement on physical phones and tablets.
3. **Production Server Caching & Compression:** Ensure production Apache/Nginx/CDN serves HTTP/2+, Gzip/Brotli for HTML/CSS/JS/JSON/SVG, and `Cache-Control` headers for `/assets/`.
