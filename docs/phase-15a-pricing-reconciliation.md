# Phase 15A Pricing Reconciliation

Status: Partial. PDF is 36 image-only pages; pages 5, 7 and 9 were individually reviewed using high-resolution local renders in this continuation. Other listed pages remain pending unless noted below.

## Confirmed updates

- PDF page 25: `Be the Bride Package` changed from ₹41,499 to ₹45,999.
- PDF page 25: `Pre-Air Brush Bridal Package` changed from ₹49,499 to ₹69,999.
- PDF page 25: `The Graceful Groom Package` changed from ₹15,999 to ₹24,999.
- PDF page 3 membership values visually agree with existing Silver (₹10,000 for ₹13,000 service value, 12 months), Gold (₹20,000 for ₹27,000, 12 months), Diamond (₹50,000 for ₹75,000, 18 months), and Platinum (on request) records; no changes made.
- PDF pages 5, 7 and 9: updated Basic Clean Up (₹499/30 min), Basic Facial (₹799/45 min), Party Glow/Vitamin C Facial (₹2,899/60 min), Anti-Pollution (₹3,999/60 min), Signature Skin Soothing Treatment (₹5,999/75 min); added 12 facial/skin records read directly from those pages. New records carry `sourcePage`.

## Remaining reconciliation

The 171 original service records have not been fully compared to the brochure. Pages 11, 13, 15, 17, 19, 21, 23, 27, 29, 31 and 33 remain to be reviewed; pages 35–36 conditions/contact details remain unreviewed. No existing service entries were deleted. Page 5 treatment package discounts/validity and page 25 package inclusions/validity have not been fully reconciled. No unreadable values were guessed.

## Preview and validation

- `START-WEBSITE.bat` starts the existing HTTP server when needed and reuses port 8080 when the responding page is this site; README now documents HTTP preview and the `file://` limitation.
- Local HTTP validation was attempted, but this execution environment could not connect to `127.0.0.1:8080` after the server process reported ready. Route/assets and launcher behavior therefore remain unverified.
- `node scripts/import-pricing.mjs --validate` passed for services, packages and memberships after the package price edits.
- After page 5/7/9 updates, `node scripts/import-pricing.mjs --validate` passed again. Service item count is 183; IDs are unique (183/183); 16 records currently carry a `sourcePage` field.

## WhatsApp

No confirmed WhatsApp number was found in current project data. This Phase 15A work did not add WhatsApp links or assume a telephone number is WhatsApp-enabled.

## Final structured-data merge and UI implementation

The user-provided `PHASE-15-REMAINING-PRICING.json` was merged into the existing model. Rows were matched by category, service name and variant where possible; unmatched rows were added with generated IDs and `sourcePage`. Current counts: 324 services across nine categories, 14 packages, and four membership tiers. Null brochure prices remain null and carry notes; the existing validator accepts explicitly noted unpriced services. Page 35 says GST extra (rate unspecified). Page 36 numbers are contact/reservations numbers, not confirmed WhatsApp. No pending contact settings were overwritten.

`pricing.js` builds WhatsApp click-to-chat URLs from `data/contact.json` when a confirmed number is populated, with encoded service/variant/duration/price messages. While unset, service rows, categories, packages and memberships fall back to configured direct phone links. Search terms search across categories. Pricing remains client-rendered into existing slots, so it appears after JavaScript loads rather than in initial HTML.

Final validation: `node scripts/import-pricing.mjs --validate`, `node --check assets/js/pricing.js`, and `node --check scripts/import-pricing.mjs` passed; 324/324 IDs are unique and all service categories map. Local browser/HTTP preview was not tested in this environment.
