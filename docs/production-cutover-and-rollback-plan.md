# Production Cutover & Rollback Plan — Shivanjali Wellness

**Live Production Domain:** `https://shivanjaliwellness.com/`  
**Current Live Stack:** WordPress (must remain backed up and unmodified until explicit Phase 14 approval)  
**Target Stack:** Pure static HTML5/CSS3/Vanilla JS/JSON output from `D:\Salon\website\dist\`

---

## 1. Pre-Cutover Gates (Mandatory Before Any Production Change)

1. **Full Live WordPress Snapshot:**
   - Export full WordPress file tree (`wp-content/`, themes, uploads, plugins, `.htaccess`) and full MySQL/MariaDB database backup cleanly off-server.
   - Save the backup in a timestamped archival location alongside current DNS zone records (`A`, `AAAA`, `CNAME`, `MX`, `TXT`).
2. **Google Search Console Legacy URL Audit (`docs/wordpress-redirect-migration-map.md`):**
   - Review legacy WordPress URLs receiving real traffic/backlinks:
     - Preserve identical clean routes (`/` , `/about/`, `/packages/`, `/contact/`, `/spa-wellness/`, `/mens-salon/`, `/ladies-salon/`, `/facial/` — per verified sitemap).
     - Confirm finalized 301 targets for the `15` legacy WordPress URLs requiring migration.
     - Audit the `65` locality URLs and `115` media attachment pages in GSC; confirm thin/junk WP artifacts return clean `404` (or `410` if explicitly decided) rather than misleading homepage redirects.
3. **Final Artifact Freshness Check:**
   - Re-run `node scripts/import-pricing.mjs --validate`
   - Re-run `node scripts/build-dist.mjs`

---

## 2. Safe Cutover Sequence (Zero WordPress Database Destruction)

**Option A — Blue/Green Host Switch or Virtual Host DocumentRoot Cutover (Preferred):**
1. Upload the verified contents of `D:\Salon\website\dist\` into a clean static web root directory on the production server (separate from the existing WordPress directory — **do not overwrite the WordPress folder**).
2. Configure production server rules from `docs/templates/apache.htaccess.template` or `docs/templates/nginx.conf.template`, enabling **only verified** single-hop 301 redirects from `docs/wordpress-redirect-migration-map.md` (zero redirect chains/loops).
3. Verify SSL (`https://shivanjaliwellness.com/` and `https://www.shivanjaliwellness.com/` -> 301 non-www HTTPS) and HTTP/2 + compression.
4. Switch VirtualHost `DocumentRoot` / `root` (or DNS `A`/`AAAA` record after lowering DNS TTL to 300s 24 hours prior) to the new static root.

**Immediate Post-Cutover Smoke Checks (Within 10 Minutes):**
- Verify `HTTP 200` on all 14 canonical URLs, `/sitemap.xml`, and `/robots.txt`.
- Verify `HTTP 301` single-hop resolution for `http://`, `www.`, and verified legacy WordPress URLs.
- Verify `HTTP 404` for unknown paths renders `/404.html`.
- Verify Header/Footer logo, `/services/` catalogue search (`171` items), `/packages/`, `/membership/`, and `/contact/` email/phone links in browser.
- Submit `https://shivanjaliwellness.com/sitemap.xml` inside Google Search Console and verify there are no unexpected 5xx/4xx spikes.

---

## 3. Rollback Strategy (Target Recovery Time: Under 5 Minutes)

Because the old WordPress directory and database remain **untouched and intact** during cutover:

1. **Instant DocumentRoot / VirtualHost Rollback (Same Server):**
   - Point VirtualHost `DocumentRoot` / `root` back to the untouched WordPress directory and reload Apache/Nginx (`systemctl reload nginx` or `apache2ctl graceful`).
2. **DNS Rollback (Separate Host):**
   - Revert `A` / `AAAA` DNS record back to the WordPress origin IP (TTL lowered to 300s prior to cutover ensures rapid propagation).
3. **Emergency Archive Restore (If Server Replaced):**
   - Restore the pre-cutover WordPress filesystem snapshot and MySQL `.sql` dump, then verify `https://shivanjaliwellness.com/wp-login.php` and public pages.

---

## 4. Cutover Restrictions Reminder

- Never activate bulk wildcard redirects (`RewriteRule .* / [R=301]`).
- Never delete legacy WordPress backups until at least 60–90 days of stable post-cutover Google Search Console coverage and traffic verification.
