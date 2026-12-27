# Phase 21 — Local SEO and content authority

## Completed on the website

- Replaced the outdated homepage statement that prices were still being finalised. Homepage copy now identifies the unisex salon and Bhavnagar location and points customers to the INR price list.
- Added concise visible FAQs to the Makeup, Bridal Makeup, Facial, Hair Treatment, Men's Salon and Spa & Wellness pages. Answers use current service data, avoid health-outcome claims, and link to the relevant adjacent service page.
- Added contextual links from Ladies Salon to Makeup and Packages, Makeup to Skin Treatment and Packages, and Hair Treatment to Packages. Existing men's salon links continue to Hair Treatment and Spa & Wellness.
- Added reusable FAQ styling using the existing design tokens.
- Rebuilt `docs/keyword-mapping.md` with distinct primary intent, secondary and related terms, local and commercial intent, customer questions and relevant internal links for all 14 canonical routes. It explicitly treats “best” as a search phrase, not an unsupported ranking claim.
- Business name, contact and address remain sourced from existing JSON and visible site content. Pricing records and package data were not changed. Existing customer reviews remain as supplied; no rating markup or fabricated trust claims were added.

## Public listing review and owner actions

This review is a public-web snapshot, not account access or business-owner verification.

- **Grexa:** the public microsite uses “Shivanjali Wellness ( Salon & Ayurveda )”, a differently formatted address, one phone number, daily 9:30am–8pm hours and claims/services not all present in the authoritative site data. The owner should verify and align those fields, add the official website reference, and confirm hours and each claim before edits. [Grexa profile](https://shivanjali-wellness.grexa.site/)
- **Justdial:** public Bhavnagar salon results show the business with a Bhavnagar Para / Near Sundarvas Bungalow location description and a 9:30am opening indication. Result counts and details vary between search views. The owner should claim and verify name, exact pin/address, all confirmed phone numbers, hours, services and official website. [Justdial results](https://www.justdial.com/Bhavnagar/Salons/nct-10418299?stype=category_list)
- **Tripadvisor:** a listing exists under this name, but the retrieved “About” copy mentions “Mane Attraction”. Confirm the listing is the same entity and request correction or removal if it is mismatched. Do not reuse its rating or reviews on the website. [Tripadvisor listing](https://www.tripadvisor.com/Attraction_Review-g679050-d12563887-Reviews-Shivanjali_Wellness-Bhavnagar_Bhavnagar_District_Gujarat.html)
- **WeddingBazaar:** the vendor page publishes bridal prices and claims about experience, completed events, products, payment policies and travel. These are third-party values, not current approved source data. The owner should verify the profile and every field before updating it. [WeddingBazaar profile](https://www.weddingbazaar.com/bridal-makeup-artists/bhavnagar/shivanjaliwellness)
- **Instagram and Facebook:** the site’s existing profile URLs are in `data/social.json`, but direct profile content was not independently verified during this review. Confirm official ownership and current profile details.
- **Google Business Profile:** no account access was available, so ownership, categories, appointment URL, address/pin, hours, services, photos, reviews and posts were not changed. An actionable owner checklist is in `docs/keyword-mapping.md`.

The owner checklist also covers genuine review requests and responses, original permission-cleared photos, service/pricing consistency, and avoiding keyword additions to the real-world business name. No external account or listing was edited and no directory submissions or backlinks were created. **Phase 23 update:** the owner has since confirmed daily 9:30 AM–8:00 PM Asia/Kolkata hours; see `docs/off-page-seo-tracker.md` for the refreshed listing snapshot and corrections.

## Final validation

- `node --check scripts/build-dist.mjs` and `node --check scripts/verify-dist-rehearsal.mjs` — passed.
- `node scripts/build-dist.mjs` — passed; generated 66 files and reported zero localhost references.
- `node scripts/verify-dist-rehearsal.mjs` — passed, including SEO metadata/canonical/sitemap/JSON-LD checks, internal links, image alt text, and crawlable pricing, package, membership and review content.

No deployment or Git push was performed.
