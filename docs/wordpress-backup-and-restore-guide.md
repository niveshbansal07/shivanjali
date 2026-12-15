# WordPress Backup & Restore Guide — Shivanjali Wellness

**Target Site:** `https://shivanjaliwellness.com/` (Live WordPress `7.0.9`)  
**Status Key:** `Verified` | `Prepared` | `Requires access` | `Not verified`

> [!IMPORTANT]
> No backup, export, modification, or deletion operations were executed against live WordPress during Phase 14. All items requiring server credentials are marked `Requires access`.

---

## 1. Complete WordPress Pre-Cutover Backup Checklist

Before any static site deployment touches the production server, export and store the following **off-server** (both local archival storage and encrypted cloud backup):

| # | Backup Component | Details / Scope | Status |
|---|---|---|---|
| **1** | **WordPress Database** | Full MySQL/MariaDB dump (all `wp_*` core tables + Elementor, Yoast SEO, Contact Form 7, Coupon Wheel, Popup Maker, Site Kit plugin tables) | `Requires access` |
| **2** | **`wp-content/` Directory** | Complete `wp-content/` folder (excluding transient cache folders if bloated, keep exact archive copy cleanly) | `Requires access` |
| **3** | **Uploads & Media** | Full `wp-content/uploads/` tree (preserving year/month hierarchy for legacy media URLs and `115` attachment assets) | `Requires access` |
| **4** | **Plugins & Themes** | All active & inactive folders under `wp-content/plugins/` (Customify, Elementor `4.4.1`, Essential Addons `6.8.11`, SKT Templates `7.0.9`, Yoast SEO, CF7 `6.1.6`, Site Kit, etc.) and `wp-content/themes/customify/` + any child theme | `Requires access` |
| **5** | **`wp-config.php` & Core Salts** | `wp-config.php` (database credentials, table prefix, salts, custom constants) stored securely in secrets vault — never committed to Git | `Requires access` |
| **6** | **Existing Server & Plugin Redirects** | Root `.htaccess`, any Nginx vhost redirects, and export of any Yoast/Redirection database tables (`wp_redirection_items`, etc.) | `Requires access` |
| **7** | **Existing SEO Metadata** | Export Yoast SEO titles, meta descriptions, canonicals, and focus keywords (`wp_yoast_indexable`, postmeta, CSV export via Yoast Tools) | `Requires access` |
| **8** | **Existing XML Sitemaps** | Archive live copy of `/sitemap_index.xml` and all 6 child sitemaps (`page-sitemap.xml`, `attachment-sitemap.xml`, `category-sitemap.xml`, `post_tag-sitemap.xml`, `post-sitemap.xml`, `author-sitemap.xml`) observed in Phase 01 (`212` URLs) | `Prepared` (child URLs require raw archival export: `Requires access`) |
| **9** | **Existing Permalink Structure** | Screenshot/record `Settings -> Permalinks` (`/%postname%/`, post/category/tag bases) and WordPress `Settings -> General` (`WordPress Address`, `Site Address`) | `Requires access` |

---

## 2. Backup Integrity Verification Procedure (Pre-Cutover)

1. Verify archive completeness (`tar -tzf` / `zipinfo`) and non-empty SQL dump size; verify checksums (`Get-FileHash` / `sha256sum`).
2. Inspect first and last lines of the `.sql` dump (`CREATE TABLE` / `-- Dump completed`) to confirm clean completion without timeout truncation.
3. Perform a **test restore onto an isolated local/staging WordPress instance** (`Not verified` until executed) to prove the database dump and `wp-content/` files boot without fatal PHP or missing-table errors.

---

## 3. Full WordPress Restoration Steps (If Required)

### Scenario A — Untouched WordPress Folder Still on Server (Fastest)
1. Re-point hosting VirtualHost `DocumentRoot` (or directory path) back to the original WordPress installation directory.
2. Confirm original `.htaccess` and `wp-config.php` are present and unmodified.
3. Clear server/CDN caches and run rollback smoke tests (`docs/production-cutover-runbook.md` Section 2C).

### Scenario B — Clean Server / Archive Restore Needed
1. Provision matching PHP version (`Requires access` — confirm version in Step 1 of cutover) and clean MySQL/MariaDB database matching table prefix in `wp-config.php`.
2. Restore WordPress core files + `wp-content/` (`themes/`, `plugins/`, `uploads/`), `wp-config.php`, and original `.htaccess`.
3. Import pre-cutover database archive cleanly into target DB.
4. Set secure filesystem permissions (directories `755`, files `644`, `wp-config.php` `600`/`640`).
5. Verify public routes, permalinks, Contact Form 7, media assets, and `wp-admin` health (`Not verified` until restore drill runs).
