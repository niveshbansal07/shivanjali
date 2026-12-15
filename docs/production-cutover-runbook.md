# Production Cutover Runbook & Rollback Test Plan — Shivanjali Wellness

**Classification Key:** `Verified` | `Prepared` | `Requires access` | `Requires client approval` | `Not verified`  
**Target Domain:** `https://shivanjaliwellness.com/`  
**Deployment Source Artifact:** `D:\Salon\website\dist\`

> [!CAUTION]
> **DO NOT EXECUTE** steps 1–14 below without explicit Phase 14 launch authorization, verified hosting/GSC access, and completed off-server WordPress backups.

---

## 1. Exact 14-Step Production Cutover Sequence

| Step | Action | Gate / Expected Evidence | Current Status |
|---|---|---|---|
| **1** | **Take full WordPress backup** | Complete SQL dump + full filesystem archive (`wp-content/`, `uploads/`, `wp-config.php`, `.htaccess`, plugins, themes) stored off-server. | `Requires access` |
| **2** | **Verify backup restoration procedure** | Test restore of backup archive + SQL DB on isolated scratch/staging instance to prove integrity before touching production. | `Not verified` |
| **3** | **Freeze content changes** | Lock `wp-admin` edits, plugin updates, and media uploads during migration window. | `Requires client approval` |
| **4** | **Verify final static build** | Run `node scripts/import-pricing.mjs --validate`, `node scripts/build-dist.mjs`, `node scripts/verify-dist-rehearsal.mjs`, and `node scripts/test-redirects.mjs`. | `Verified` |
| **5** | **Configure staging** | Upload `dist/` contents to isolated staging environment using matching Apache/Nginx template and non-indexable staging access (`X-Robots-Tag: noindex`). | `Requires access` |
| **6** | **Verify staging** | Confirm all 14 canonical routes, `404.html`, `sitemap.xml`, `robots.txt`, JSON-LD, official logo, and 171 pricing entries over HTTPS on remote staging. | `Requires access` |
| **7** | **Prepare redirect rules** | Finalize single-hop 301 map against GSC export (`docs/wordpress-redirect-migration-map.md`) inside hosting Apache/Nginx config (`docs/templates/`), still inactive until cutover. | `Prepared` / `Requires access` |
| **8** | **Schedule maintenance window** | Lower DNS TTL to `300s` (24h ahead if changing IP/host) and confirm low-traffic maintenance window with client. | `Requires client approval` |
| **9** | **Switch `DocumentRoot` only with authorization** | Point VirtualHost/WebRoot to new clean static directory (`dist/` contents) **without overwriting or deleting** the legacy WordPress directory. | `Requires client approval` + `Requires access` |
| **10** | **Verify HTTPS and canonical redirects** | Verify `http://` -> `https://` (`301`), `www.` -> non-`www` (`301`), trailing-slash normalization (`301`), and confirmed single-hop legacy WP 301s. | `Not verified` (Pre-Cutover) |
| **11** | **Verify all critical routes** | Confirm `HTTP 200` across `/`, `/services/`, `/packages/`, `/membership/`, `/contact/`, all 8 category pages, `/about/`, `/sitemap.xml`, `/robots.txt`, and `HTTP 404` on `/404.html` trigger paths. | `Not verified` (Pre-Cutover) |
| **12** | **Submit updated sitemap to Google Search Console** | Submit `https://shivanjaliwellness.com/sitemap.xml` (14 clean URLs) and monitor removal/404 consolidation of legacy junk WP URLs. | `Requires access` |
| **13** | **Monitor indexing and traffic** | Monitor GSC Coverage, 404/Server error logs, Core Web Vitals field data, phone/email click events for 14–30 days. | `Not verified` (Post-Cutover) |
| **14** | **Roll back immediately if critical checks fail** | Execute Section 2 rollback sequence immediately if TLS, canonical routing, pricing assets, or critical routes fail smoke tests. | `Prepared` |

---

## 2. Rollback Test Plan & Verification Checklist

### A. Pre-Cutover State Record (Capture Before Step 9)
| Rollback Artifact | What Must Be Recorded Prior to Cutover | Status |
|---|---|---|
| **Previous `DocumentRoot`** | Exact WordPress web root filesystem path (e.g., `/home/<user>/public_html` or VirtualHost `DocumentRoot`) | `Requires access` |
| **Previous Database Backup** | File path, timestamp, and SHA-256 checksum of pre-cutover WordPress MySQL dump | `Requires access` |
| **Previous DNS State** | Complete exported zone file (`A`, `AAAA`, `CNAME`, `MX`, `TXT` SPF/DKIM/DMARC, NS records) | `Requires access` |
| **Existing Redirect Configuration** | Copy of original WordPress `.htaccess`, Yoast/Redirection plugin rules, and Nginx/host vhost config | `Requires access` |

### B. Immediate Rollback Restore Sequence
1. **VirtualHost / `DocumentRoot` Revert (Preferred when WP directory untouched):**
   - Point server `DocumentRoot` / `root` back to the untouched WordPress directory and restore original server `.htaccess` / vhost file.
   - Reload web server cleanly (`systemctl reload nginx` or `apache2ctl graceful`) and flush any CDN/edge cache.
2. **DNS Revert (Only if migrated to a new server IP):**
   - Switch `A` / `AAAA` records back to recorded WordPress origin IP.
3. **Full Archive Restore (Only if files/DB were modified or host changed):**
   - Restore WordPress filesystem snapshot (`wp-content/`, `uploads/`, `wp-config.php`, `.htaccess`) and import verified SQL dump (`mysql < backup.sql`).

### C. Post-Rollback Verification Checklist
> [!NOTE]
> **Actual Rollback Execution Status:** **`Not verified`** — No live restore test has occurred because hosting/WordPress access is not active in Phase 14.

- [ ] `https://shivanjaliwellness.com/` returns `HTTP 200` serving original WordPress homepage (`Not verified`).
- [ ] Legacy WordPress inner pages (`/about-us/`, `/packages/`, `/contact-us/`) resolve as before cutover (`Not verified`).
- [ ] WordPress Contact Form 7 / WhatsApp widget / database connection operates without errors (`Not verified`).
- [ ] SSL certificate and HTTP -> HTTPS / `www` -> non-`www` redirects remain intact (`Not verified`).
- [ ] `wp-admin` login loads cleanly without PHP errors (`Not verified`).
