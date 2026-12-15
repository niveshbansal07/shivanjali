# WordPress-to-Static Redirect & Migration Map — Shivanjali Wellness

**Live Legacy Platform:** WordPress (`https://shivanjaliwellness.com/`)  
**Target Static Architecture:** 14 Canonical Pages (`https://shivanjaliwellness.com/...`)  
**Implementation Status:** **NOT IMPLEMENTED** (`redirects.json` has `"implemented": false`; do not deploy until Search Console URL inventory is verified).

---

## 1. URLs That Must Remain Unchanged (`200 OK` — Do NOT Redirect)

> [!CAUTION]
> Never compile `200 OK` preserved routes into `301` redirect rules, or `/` → `/` and `/packages/` → `/packages/` will create infinite redirect loops.

| Legacy WordPress URL | Target Static URL | Status | Verification State |
|---|---|---|---|
| `/` | `/` | `200 OK` | Verified in Phase 01 live audit |
| `/packages/` | `/packages/` | `200 OK` | Verified in Phase 01 live audit |

---

## 2. Legacy Core URLs Requiring `301` Permanent Redirects

Observed directly in `page-sitemap.xml` / homepage navigation during the Phase 01 live site audit:

| Legacy WordPress URL | New Canonical Target | Action | Rationale |
|---|---|---|---|
| `/about-us/` | `/about/` | `301` | Shorter canonical slug |
| `/contact-us/` | `/contact/` | `301` | Shorter canonical slug |
| `/salon-treat-for-her/` | `/ladies-salon/` | `301` | Keyword-aligned women's salon URL |
| `/beauty-treat/` | `/ladies-salon/` | `301` | Consolidates thin threading/waxing/bleaching page (~163 words) |
| `/treat-for-your-hand-and-feet/` | `/ladies-salon/` | `301` | Consolidates thin manicure/pedicure page (~176 words) |
| `/salon-treat-for-him/` | `/mens-salon/` | `301` | Keyword-aligned men's salon URL |
| `/make-up-treat/` | `/makeup/` | `301` | Fixes title/slug spacing and aligns to Makeup Services |
| `/restoring-your-skin/` | `/facial/` | `301` | Primary legacy content is facial treatments |
| `/scalp-hair-treat/` | `/hair-treatment/` | `301` | Keyword-aligned hair & scalp treatment URL |
| `/wellness-experience/` | `/spa-wellness/` | `301` | Consolidates western spa rituals |
| `/traditional-ayurvedic-therapy/` | `/spa-wellness/` | `301` | Consolidates Ayurvedic therapy into Spa & Wellness |
| `/gift-cards/` | `/membership/` | `301` | Legacy page already covered Membership & Gift Cards |
| `/little-angles-spa-salon/` | `/services/` | `301` | Retires slug typo (`angles`) & thin 81-word page |
| `/offers/` | `/packages/` | `301` | Consolidates 27-word orphaned page into Packages *(verify GSC links first)* |
| `/coupons/` | `/packages/` | `301` | Retires broken 1-character (`⏸`) page *(verify GSC links first)* |

---

## 3. URLs That Should Return `404` / `410` (Do Not Migrate or Redirect to `/`)

Redirecting unrelated WordPress junk pages to `/` creates soft-404s and dilutes crawl quality. Unless Google Search Console reveals external backlinks, let these return `404` (or `410 Gone` if supported by host):

| Legacy URL / Pattern | Observed Issue | Recommended Status |
|---|---|---|
| `/sample-page/` | Default WordPress sample page left indexed | `404` / `410` |
| `/best-service-in-location-city/` | Unpopulated SEO template with literal `{service}`, `{location}`, `{city}`, `{state}` tokens | `404` / `410` |
| `/2022/03/03/hello-world/` | Default WordPress post with dummy Melbourne/Lorem Ipsum sidebar | `404` / `410` |
| `/author/nitish/` | Author archive listing only `Hello world!` | `404` / `410` |
| Empty `/category/*` (6) & `/tag/*` (5) archives | Empty taxonomy pages (`"It seems we can't find what you're looking for."`) | `404` / `410` |
| `/wp-admin/`, `/wp-login.php`, `/wp-json/`, `/xmlrpc.php`, `/?p=*` | WordPress core/CMS endpoints absent on static site | `404` (normal static 404) |

---

## 4. Legacy Patterns Requiring Search Console Verification Before Final Rule Selection (`Requires Hosting / GSC Access`)

1. **65 Programmatic Locality Pages (`page-sitemap.xml`)**
   - Pattern: `/best-<service>-in-<locality>-bhavnagar-gujarat/` (5 services × 13 localities, including slug typos `nenoplatia` and `waghaeadi-road`).
   - *Rule:* Export 12-month GSC clicks, impressions, and external backlinks first:
     - If **any** page has real organic clicks or backlinks, map a direct single-hop `301` to its matching service page (`best-korean-glass-facial` / `best-hydra-facial` → `/facial/`; `best-nenoplatia` / `best-keratin` → `/hair-treatment/`; `best-bridal-makeup` → `/bridal-makeup/`).
     - If **zero** clicks and zero backlinks, either consolidate cleanly via pattern `301` or let retire (`404`/`410`) per SEO launch preference.
2. **115 Media Attachment Pages (`attachment-sitemap.xml`)**
   - Examples observed: `/hello/slide1-8/`, `/packages/s1/`, `/traditional-ayurvedic-therapy/s19/`.
   - *Rule:* Check GSC for external links or image-search hits; if unused, return `404`/`410` so thin attachment pages drop out of Google's index cleanly.

---

## 5. Redirect Chain & Loop Prevention Rules
1. **Combine Protocol + Host + Path Canonicalization in One Hop:**
   - Ensure `http://www.shivanjaliwellness.com/about-us` redirects directly to `https://shivanjaliwellness.com/about/` in **1 hop** (avoid `http://www.` → `https://www.` → `https://` → `/about-us/` → `/about/` multi-hop chains).
2. **Exact-Match Trailing Slashes in Targets:**
   - Every `301` destination in host config must end with `/` (e.g., `/ladies-salon/`, never `/ladies-salon`).
3. **Never Catch-All Redirect Unknown URLs to `/`:**
   - Only listed legacy URLs get `301`; unknown URLs must hit `/404.html` with HTTP `404` status.
