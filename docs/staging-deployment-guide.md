# Staging Deployment Guide — Shivanjali Wellness

**Website Stack:** Static HTML5 + CSS3 + Vanilla JavaScript + JSON (no server-side runtime, no PHP, no Node.js required in production hosting).

---

## 1. Generating the Clean Staging Artifact (`dist/`)

From `D:\Salon\website\`:

```powershell
# 1. Validate centralized pricing & membership JSON
node scripts/import-pricing.mjs --validate

# 2. Build clean isolated production directory (dist/)
node scripts/build-dist.mjs
```

Expected output:
- `D:\Salon\website\dist\` populated with the 62 deployable static files (`index.html`, `404.html`, `sitemap.xml`, `robots.txt`, 13 clean route directories, `assets/`, `components/`, `data/`).
- Automatically excludes `.git/`, `docs/`, `scripts/`, `pages/`, `redirects.json`, `README.md`, and `.gitignore`.
- Fails if any missing required file or `localhost` / `127.0.0.1` reference is detected inside `dist/`.

---

## 2. Running Local Staging Verification

Preview strictly from `dist/` (not the workspace root) using the built-in Node.js static server:

```powershell
node scripts/serve.mjs --root dist --port 8080
```

Visit `http://127.0.0.1:8080/` to verify routes, client-side component hydration (`components/`), JSON catalogue rendering (`data/*.json`), `sitemap.xml`, `robots.txt`, and `404.html` handling. Stop with `Ctrl + C`.

---

## 3. Deploying to a Remote Staging Subdomain / Preview Host

1. Upload the **contents inside** `D:\Salon\website\dist\` directly into the staging web root (for example `/var/www/staging.shivanjaliwellness.com/` or static host artifact root).
   - **Important:** Do **not** deploy `dist/` as a nested subdirectory unless intentionally subpath-hosted; root-relative URLs (`/assets/...`, `/components/...`, `/data/...`) expect domain-root mounting.
2. **Prevent Staging Indexing (Recommended on Public Staging URLs):**
   - Block staging subdomain crawling at the HTTP header or server level (`X-Robots-Tag: noindex, nofollow` or HTTP Basic Auth) rather than modifying `dist/robots.txt` or page `<meta name="robots">` tags, so production SEO files stay untouched.
3. **Server Configuration Templates:**
   - **Apache / LiteSpeed:** Start from `docs/templates/apache.htaccess.template` (keep WordPress 301 redirect rules commented out on staging unless explicitly testing redirect rules).
   - **Nginx:** Start from `docs/templates/nginx.conf.template` targeting the staging `root` path and staging SSL certificate.

---

## 4. Minimum Hosting Requirements

- Standard static file web server over HTTPS (`TLS 1.2+` / `HTTP/2`).
- Native directory index support (`DirectoryIndex index.html` / `index index.html`).
- Custom `404` status response serving `/404.html`.
- Accurate MIME types for `.html`, `.css`, `.js`, `.json`, `.xml`, `.txt`, `.webp`, `.png`, `.jpg`, `.svg`, `.woff2`.
- Gzip or Brotli compression for text/JSON/XML/SVG responses and cache headers for `/assets/`.
- **Do not host on Node/build tools:** Production only serves plain files from `dist/`.

---

## 5. Pre-Approval Staging Sign-Off Checklist

- [ ] All 14 canonical directory routes load over HTTPS without mixed-content warnings.
- [ ] Shared Header, Navigation, Footer, and official logo load cleanly on desktop and mobile.
- [ ] All 171 services render cleanly on `/services/` and the 8 category pages.
- [ ] All 3 Bridal/Groom packages + 14 multi-sitting programs render cleanly on `/packages/`.
- [ ] All 4 membership tiers + `Giftcards` render cleanly on `/membership/`.
- [ ] Contact query topics (`?topic=...`), phone `tel:` links, email `mailto:` links, and Google Maps link work.
- [ ] Staging returns `HTTP 404` (serving `/404.html`) for nonexistent URLs.
