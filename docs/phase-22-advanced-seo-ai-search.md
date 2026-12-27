# Phase 22 — Advanced SEO, AI Search & Production Readiness

## Implemented

- The dependency-free production build now emits stable fragment IDs on generated service rows and matching Schema.org `Service` nodes with `Offer` prices in INR. Names, category/subcategory, known durations, provider ID, Bhavnagar service area, offer price and visible row URL come from the existing JSON catalogue. No availability, ratings, medical claims or unsupported price-validity claims are added. The Services page contains the full catalogue; category pages contain their own service records.
- Existing page-specific copy and FAQs, canonical routes, business/contact information, sitemap and JSON-backed initial HTML remain in place. The existing website states who the business is, its Bhavnagar location, service categories, prices and enquiry routes without creating keyword-variation pages.
- `robots.txt` remains `User-agent: * / Allow: /` with the official sitemap. This permits OAI-SearchBot and GPTBot through the published robots policy. OpenAI documents OAI-SearchBot for ChatGPT Search discovery and GPTBot for potential model training as separate controls; they have not been conflated or changed. Robots policy alone cannot verify hosting, CDN or firewall behavior.
- Existing image loading remains aligned with page position: the homepage hero is preloaded/eager with dimensions and high fetch priority; below-fold images and the map iframe are lazy-loaded. Local fonts use one Google Fonts CSS request with preconnect and `display=swap`. Existing CSS carousel/category animations use transforms and reduced-motion rules. No field or Lighthouse score is claimed.
- A representative 390px mobile preview and desktop layout were reviewed. No obvious clipping or horizontal overflow appeared in the inspected viewport. This is a visual spot check, not a route-by-route device matrix or real-user performance measurement.

## Competitor and AI-search notes

Public Bhavnagar search results included [Super Hair Salon](https://superhairsalon.in/) and [Empire The Unisex Salon](https://pro.makeup/salon/india/bhavnagar/empire-the-unisex-salon). Their pages demonstrate local service/category presentation and direct contact or booking paths. Shivanjali’s differentiator in this comparison is its static, itemized price catalogue and listed package/membership details. Competitor claims, prices, reviews and ranking positions were not copied or represented as Shivanjali facts. Search position and AI recommendation outcomes were not measured.

OpenAI explains the separate crawler roles in its [bot documentation](https://developers.openai.com/api/docs/bots); Google documents [Googlebot access and crawling](https://developers.google.com/search/docs/crawling-indexing/googlebot). Bing has announced an [AI Performance report in Webmaster Tools](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/); availability depends on account/domain eligibility. These tools and crawl permissions do not guarantee citation, ranking or recommendation.

## Final local quality gate

The production build generated 66 files. The dependency-free rehearsal verifier passed: 14 canonical routes, unique metadata, robots/sitemap consistency, valid JSON-LD, static service/package/membership/review content, asset/internal-link resolution, no unintended `noindex`, no localhost references, and every active Services-page `Service` node and numeric INR `Offer` matching source JSON and its visible pricing-row fragment. Counts: 324 services, 14 packages, 4 membership tiers and 1 gift card. The pricing data validator passed for services, packages and memberships. Production hosting, HTTP headers, CDN/firewall access, field Core Web Vitals and Search Console state remain unverified.

## Migration readiness

- `redirects.json` remains `implemented: false` with no active rules. Its legacy paths and the previously observed locality and attachment URL groups are proposals, not a complete verified inventory.
- Before cutover, export the current WordPress URL inventory and Search Console Pages/Links evidence; map each valuable URL to the closest equivalent page; check indexed URLs, backlinks and media traffic; then generate host-native permanent redirects only for verified mappings. Keep direct routes where they match and return a real 404/410 for retired URLs as appropriate. Do not redirect all legacy URLs to the homepage.
- Keep the existing WordPress backup and restore test, DNS/host access, and launch authorization gates from the migration runbook. No production changes were made.

## Post-deployment Search Console checklist

1. Preserve existing domain-property ownership and verify the production domain.
2. Submit `https://shivanjaliwellness.com/sitemap.xml` and inspect the homepage, Services, each category page, packages, membership and contact URLs.
3. Review indexing/page exclusions, crawl errors, canonical selection and mobile rendering; compare Search Performance only after deployment has accumulated data.
4. Review Search Console Core Web Vitals from field data when available, alongside real-device checks. Do not substitute this local rehearsal for field metrics.
5. If available in the account, inspect Bing Webmaster Tools AI Performance separately from normal search reporting.

## Repeatable AI visibility check

For each clean session, record date, platform, exact query, location, whether the business is mentioned, whether `shivanjaliwellness.com` is cited, competing businesses and cited source URLs. Repeat on ChatGPT Search, Google AI search experiences, Gemini, Perplexity and Microsoft Copilot. Suggested query set: best unisex/ladies'/men's salon in Bhavnagar; bridal makeup artist; facial or skin treatment salon; hair treatment salon; spa in Bhavnagar; and “What are Shivanjali Wellness salon prices?” Do not combine results across platforms or treat one response as a ranking.

## Owner / hosting actions still needed

- Confirm the WhatsApp Business number in the existing contact configuration.
- Confirm hosting/CDN does not block legitimate public crawlers and serves the production sitemap, canonical routes and real 404 responses.
- Supply Search Console access/evidence and the full legacy URL/media inventory before approving redirects.
- Preserve and test the WordPress backup and recovery path before any same-domain cutover.
- Check field Core Web Vitals and the AI visibility log after launch; no deployment or external profile change was performed in this phase.
