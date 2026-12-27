# Shivanjali Wellness — Static Website (Pure HTML, CSS & Vanilla JS)

Technical foundation for the **Shivanjali Wellness** (Iscon Branch, Bhavnagar) website using **HTML5**, **CSS3**, **Vanilla JavaScript (ES6+)**, and centralized **JSON** data. No frontend frameworks, template engines, CSS frameworks, or build steps are used.

## Folder Structure

```text
website/
  index.html                  # Technical foundation entry (homepage design pending Phase 03)
  404.html                    # Static 404 page
  redirects.json              # Pending WordPress-to-new-URL 301 redirect map
  pages/                      # Planned subpages directory (pending implementation)
  components/                 # Shared HTML fragments loaded via fetch()
    header.html
    navigation.html
    footer.html
    breadcrumbs.html
    whatsapp-cta.html
    contact-block.html
  assets/
    css/
      reset.css
      tokens.css              # Provisional neutral design tokens (pending logo)
      global.css
      components.css
      responsive.css
    js/
      components.js           # Shared HTML fragment loader & JSON data binder
      main.js                 # Mobile navigation & progressive UI controls
    images/                   # Pending photography
    fonts/                    # Pending self-hosted fonts
  data/                       # Centralized JSON configuration & pending pricing data
    site.json
    contact.json
    social.json
    navigation.json
    services.json
    packages.json
    memberships.json
  scripts/
    serve.mjs                 # Dependency-free Node.js local HTTP server
    import-pricing.mjs        # Dependency-free JSON schema validator
```

## Local Preview (HTTP Server Required)

Shared components in `/components/` and data in `/data/` are loaded with native browser `fetch()`. Opening HTML files via `file://` is blocked by browser CORS policies, so preview over HTTP:

- **Windows:** Double-click `START-WEBSITE.bat`. It starts the dependency-free server if needed and opens the site in your default browser. If this project is already served on port 8080, the launcher reuses it.
- **Command line:** `node scripts/serve.mjs`
- **Preview URL:** `http://127.0.0.1:8080/`
- **Stop local server:** `Ctrl + C`

Do not open `index.html` by double-clicking it. The browser blocks the site's `fetch()` requests to shared components and JSON when pages use the `file://` protocol. Use the HTTP server; it preserves normal browser security and production URL paths.

## Pricing Validation

- **Validate pricing JSON schemas:** `node scripts/import-pricing.mjs --validate`
- **Excel Limitation:** Because this project uses zero third-party npm dependencies, binary `.xlsx` files cannot be parsed directly by `import-pricing.mjs` without exporting the Excel sheets to CSV/JSON first (or running an external conversion step before mapping into `data/services.json`, `data/packages.json`, and `data/memberships.json`).

## Pending Assets (Not Fabricated)

- Official Shivanjali Wellness logo (for final brand HEX colour extraction in `assets/css/tokens.css`).
- Master Excel pricing catalogue (services, prices, durations, packages, memberships, offers).
- Confirmed WhatsApp Business number and permission-cleared current branch photography. Daily opening hours are confirmed in `data/contact.json`.
