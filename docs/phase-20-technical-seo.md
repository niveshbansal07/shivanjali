# Phase 20 — Technical SEO foundation

## Implemented

- Kept the 14 canonical routes and gave each page `lang="en-IN"`, unique title and description, self-referencing HTTPS canonical, page-specific Open Graph URL and local social image, viewport metadata and one descriptive H1.
- Removed the unsupported “Best” claim from the homepage title and aligned the Services title, description, H1 and WebPage name with its salon price-list intent.
- Generated `sitemap.xml` from the route inventory in `scripts/build-dist.mjs`. It contains the 14 HTTPS trailing-slash URLs once each and no fabricated `lastmod` values. `robots.txt` allows crawling and declares the official sitemap.
- Grouped the static Services catalogue by all nine categories and gave each a stable fragment target. Production HTML continues to include all 324 active service names, prices and available durations/variants, plus package, membership and homepage review content.
- Retained the existing shared `#business` and `#website` JSON-LD identifiers, page-specific WebPage/CollectionPage and BreadcrumbList data, and verified business facts. No rating or review schema was added.
- Removed the stale footer Gallery fragment link, pointing that item to the existing About page instead.

## Final validation

- `node --check scripts/build-dist.mjs` — passed.
- `node --check scripts/verify-dist-rehearsal.mjs` — passed.
- `node scripts/build-dist.mjs` — passed; generated 66 production files with zero localhost references.
- `node scripts/verify-dist-rehearsal.mjs` — passed. It checked all 14 route canonicals, unique titles/descriptions, language/viewport/indexability, Open Graph image files, JSON-LD syntax and shared entity IDs, sitemap/robots route consistency, local links, image alt attributes, pricing/package/membership/review HTML, and existing asset/security counters.

## Hosting items not verifiable locally

The production host must enforce HTTPS, the preferred non-www hostname and trailing-slash routes, and return HTTP status 404 for `404.html`. DNS, host redirects, response headers, live indexing and Search Console were not checked. `redirects.json` remains inactive; no deployment was performed.
