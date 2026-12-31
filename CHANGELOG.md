# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Removed
- **Temporary Holiday Closure Banners & Notices**:
  - Removed the top `.holiday-closure-banner`, in-checkout `.checkout-holiday-banner` elements (`#cart-drawer` and `#checkout-modal`), auto-expiration logic (`public/site.js`), unused holiday CSS rules (`public/styles.css`), and Stripe Checkout holiday submit message (`functions/src/stripe.ts`), restoring standard weekly Tuesday-noon cutoff / Saturday-pickup wording in the English and Spanish homepage announcement bars (`public/index.html`, `public/es/index.html`).
  - Bumped `/styles.css` and `/site.js` cache-buster query strings to `?v=20261231`.
- **Roasted Yam Brownies & Oat & Date Chocolate Loaf**:
  - Removed `roasted-yam-brownies`, `brownie-box-6`, and `oat-date-chocolate-loaf` from the backend Stripe catalog and allocation logic (`functions/src/catalog.ts`) and from the bilingual Cookie Box cart (`public/cart.js`), leaving the 10 signature cookies (6 classic + 4 gluten-free/no-sugar-added) and `$37.50 CAD` 6-Cookie Box / `$6.50 CAD` single cookie pricing.
  - Removed both product cards, JSON-LD entries, waitlist craving options, and references across the English/Spanish storefronts (`public/index.html`, `public/es/index.html`), blog pages (`public/blog/index.html`, `public/es/blog/index.html`), admin flavor dropdown (`public/admin/index.html`), default tasty-monial seeds (`public/tastemonials.js`, `functions/src/tastemonials.ts`), SEO/discovery files (`public/sitemap.xml`, `public/llms.txt`, `public/.well-known/ard.json`), unused sticker styles (`public/styles.css`), and `README.md`.
  - Retained the four image assets (`public/images/brownie-roasted-yam.*`, `public/images/loaf-oat-date-chocolate.*`) on disk so historical customer order confirmation emails keep working images.
  - Bumped `/cart.js` and `/tastemonials.js` cache-buster query strings to `?v=20261221`.

### Added
- **Tasty-monials Carousel, Firebase JSON Store & Hidden Admin CRUD Screen**:
  - Added 2nd Gen Cloud Function `tastemonialsApi` (`functions/src/tastemonials.ts`, exported in `functions/src/index.ts`, wired via `/api/tastemonials/**` in `firebase.json`) storing the tasty-monials JSON document in Firestore (`siteContent/tastemonials`) with 5 seeded LOUBites sample reviews (`quote`, optional `quoteEs`, `Firstname L.` attribution, optional `flavor`, `published`, and `order`) and `TASTEMONIALS_ADMIN_PASSCODE` Secret Manager protection (`POST /auth`, `GET /`, `POST /`, `PUT /bulk`, `PUT /:id`, `DELETE /:id`).
  - Added an accessible looping scroll-snap Tasty-monials carousel (`public/tastemonials.js`, `public/styles.css`) to both English (`public/index.html`) and Spanish (`public/es/index.html`) storefronts, plus a hidden baker admin trigger (5 clicks on `.footer-logo-img` or `Ctrl+Shift+L`) across all storefront and blog pages.
  - Added a passcode-gated CRUD screen (`public/admin/index.html`, `public/admin/admin.js`, rewritten at `/admin/**` with `X-Robots-Tag: noindex, nofollow`) supporting create, edit, reorder, publish/hide, delete confirmation, and JSON export/import.
- **Server-Side GA4 `purchase` Conversion & Revenue Tracking**:
  - Updated `public/cart.js` (`/cart.js?v=20261201e`) to read the visitor's GA4 `client_id` and `session_id` (`G-11WRTS57QT`) when creating production Checkout Sessions so server-side conversions preserve traffic-source attribution without blocking checkout startup.
  - Added `functions/src/analytics.ts` (`sendGa4PurchaseEvent`) and wired `stripeWebhook` (`functions/src/stripe.ts`, `GA_MEASUREMENT_PROTOCOL_SECRET`) to send idempotent GA4 Measurement Protocol `purchase` events (`transaction_id`, CAD `value`, `tax`, and line items) on paid production orders (never staging).
- **Bakery Email Brand Header & Printable Half-Page Landscape B&W Box Label PDF**:
  - Added the LOUBites wordmark logo header (`https://loubites.ca/images/logo-brown-trimmed.png?v=20261201`) to the top of the `"New Paid Order"` bakery email (`functions/src/orderEmails.ts`).
  - Added a zero-dependency pure black-and-white PDF label generator (`functions/src/shippingLabelPdf.ts`) that renders an `8.5×5.5"` half-page landscape label on the top half of a portrait US Letter (`8.5×11"`) sheet with a center cut/fold guide (`LOUBites-Label-<OrderId>.pdf`).
  - Added attachment forwarding support (`message.attachments`) to `processMailQueue` in `functions/src/index.ts`.
- **Isolated Staging Checkout & Transactional Email Environment**:
  - Extracted order email templates into `functions/src/orderEmails.ts` (`buildBakeryOrderEmail`, `buildCustomerOrderEmail`, `resolveOrderedEmailItems`, `renderOrderedItemsHtml`) so email formatting and copy can be iterated in one module without touching production checkout logic.
  - Exported dedicated staging Cloud Functions (`createCheckoutSessionStaging`, `getCheckoutSessionStaging`, `stripeWebhookStaging`) backed by separate Secret Manager credentials (`STRIPE_SECRET_KEY_STAGING`, `STRIPE_WEBHOOK_SECRET_STAGING`), Firestore collections (`orders_staging`, `counters/orders_staging`), sequential `STG-1001`+ Order IDs, `[STAGING]` subject prefixes, and bakery email routing to `kevindclarke@gmail.com`.
  - Added `/api/staging/*` Firebase Hosting rewrites in `firebase.json`, hostname-based test-mode detection in `public/cart.js` (`lou-bites--*.web.app`, sandbox publishable key, isolated `lou_bites_cart_staging_v1` storage, and modal test-mode indicator), cache-busted `/cart.js?v=20261201d`, and `deploy:staging` / `deploy:prod` npm scripts in `functions/package.json`.

### Changed
- **Holiday Break & January 23, 2027 Pickup Schedule Notices**:
  - Updated the temporary holiday banner, top announcement bar, in-checkout notices (`#cart-drawer`, `#checkout-modal`), and Stripe Checkout submit message across English/Spanish storefront pages (`public/index.html`, `public/es/index.html`, `public/blog/index.html`, `public/es/blog/index.html`) and `functions/src/stripe.ts` to communicate the holiday break schedule (orders through Tuesday, January 19, 2027 at noon PT ready for pickup Saturday, January 23, 2027; auto-expiring at `2027-01-19T20:00:00Z`).
- **Compact Mobile Checkout Closure & Pickup Notices**:
  - Collapsed checkout pickup instructions into a native `<details class="checkout-pickup-details">` disclosure and tightened the in-checkout holiday closure banner across `#cart-drawer` and `#checkout-modal` on all English and Spanish pages (`public/index.html`, `public/es/index.html`, `public/blog/index.html`, `public/es/blog/index.html`).
  - Added responsive mobile checkout spacing (`@media (max-width: 48rem)`), empty-note collapsing, and a protective `min-block-size: 10rem` floor for `.cart-items-list` in `public/styles.css`, and bumped `/styles.css?v=20261202`.
- **Hero Specification Callouts Single-Row Layout**:
  - Updated `.hero-highlights` in `public/styles.css` from a wrapping flex container to a 3-column CSS Grid (`container-type: inline-size` with `cqi`-scaled fluid typography) so *5 oz*, *Home Kitchen*, and *Canadian Sourced 🍁* (and their Spanish equivalents) stay aligned side by side on one row, and bumped `styles.css?v=20261201b` across HTML pages.
- **First Batch Announcement Banner**:
  - Updated the top announcement bar copy on the English and Spanish homepages (`public/index.html`, `public/es/index.html`) to announce first-batch ordering before December 15th for pickup on December 20, 2026.
- **Order ID, Linked Cookie Thumbnails & New Paid Order Email Layout**:
  - Assigned atomic sequential `LB-1001`+ Order IDs via Firestore `counters/orders` across paid order fulfillment, customer confirmation emails (`en`/`es`), and the post-checkout confirmation modal (`public/cart.js`).
  - Updated the bakery `"New Paid Order"` email (`functions/src/stripe.ts`) to display the `LB-...` Order ID at the top, move the raw Stripe Checkout Session ID (`cs_...`) to the footer at the bottom, and render linked bake thumbnail images (in both bakery and customer confirmation emails) that link directly to each `#bake-<slug>` Cookie Card on `https://loubites.ca/` (`public/index.html`, `public/es/index.html`, `public/styles.css`).
- **Staging Preview Channel Sync & Checkout Origin Support**:
  - Added `https://lou-bites--*.web.app` preview channel origin support in `createCheckoutSession` (`functions/src/stripe.ts`) and synchronized the Firebase Hosting `staging` preview channel with current production assets.

### Security
- **Full Security Hardening Pass (Secrets, Rules, CSP, Auth Rate Limiting & Dependencies)**:
  - Migrated `SMTP_CONNECTION_URI` in `functions/src/index.ts` from `defineString` to `defineSecret` bound exclusively to `processMailQueue`, enforced `from: defaultFrom`, and added header newline stripping (`sanitizeHeaderValue`).
  - Locked `/mail/{mailId}` in `firestore.rules` to Admin SDK only (`allow read, write: if false;`) and added the `onWaitlistCreated` Firestore trigger (`functions/src/index.ts`) using `escapeHtml` so client scripts no longer write HTML emails directly to `/mail`.
  - Upgraded `nodemailer` to `10.x` (`npm audit` clean of all critical, high, and low advisories).
  - Added Firestore-backed per-IP failure rate limiting on `POST /api/tastemonials/auth` (`securityRateLimits`, max 5 failures per 15-minute window -> HTTP `429` + `Retry-After`) in `functions/src/tastemonials.ts`.
  - Added `Cache-Control: no-store` to `createCheckoutSession` and `getCheckoutSession` (`functions/src/stripe.ts`), and removed `customerEmail`, `pickupNotes`, and last names from `getCheckoutSession` responses.
  - Eliminated all inline `<script>` tags, inline `onclick` handlers, and `innerHTML` sinks across `public/*.html` and `public/cart.js` (extracted `public/gtag-init.js` and `public/site.js`), and tightened `Content-Security-Policy` in `firebase.json` by removing `'unsafe-inline'` from `script-src` and adding `object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';`.
- **Removed Hardcoded Mailgun SMTP Default**:
  - Removed the hardcoded `SMTP_CONNECTION_URI` default from `functions/src/index.ts` so outbound SMTP credentials are sourced strictly from gitignored environment configuration (`functions/.env.lou-bites` / runtime env).

## [0.6.1] - 2026-12-01

### Changed
- **Order Pickup Instructions**:
  - Updated bilingual pickup instructions across the English and Spanish storefronts (`public/index.html`, `public/es/index.html`), blog pages (`public/blog/index.html`, `public/es/blog/index.html`), cart & confirmation modal (`public/cart.js`), Stripe Checkout & customer confirmation emails (`functions/src/stripe.ts`), `public/llms.txt`, and `public/.well-known/ard.json` to state the Tuesday noon cutoff for Saturday pickup (orders received after Tuesday noon are ready the Saturday following) at `LOUBites, 1150 Burnaby Street, Vancouver BC V6E 1P2` with email coordination for a convenient time (private suite and buzzer numbers removed from public pickup copy).

### Fixed
- **Mobile Image Cache Busting & Revalidation Headers**:
  - Updated `firebase.json` to replace 1-year `immutable` caching on `/images/**` with `public, max-age=86400, stale-while-revalidate=604800` and added bfcache-safe `public, max-age=0, must-revalidate` `Cache-Control` headers across HTML routes (`/`, `/es`, `/es/**`, `/blog`, `/blog/**`, `**/*.html`).
  - Appended `?v=20261201` cache-busting query strings to all `/images/...` references across the English and Spanish storefronts (`public/index.html`, `public/es/index.html`), blog pages (`public/blog/index.html`, `public/es/blog/index.html`), cart catalog (`public/cart.js`), web app manifest (`public/manifest.webmanifest`), and Stripe Checkout product line items (`functions/src/catalog.ts`), and bumped `cart.js?v=20261201b` so mobile browsers immediately fetch current bakery photography.
- **Mobile Image Cache Busting & Revalidation Headers**:
  - Updated `firebase.json` to replace 1-year `immutable` caching on `/images/**` with `public, max-age=86400, stale-while-revalidate=604800` and added bfcache-safe `public, max-age=0, must-revalidate` `Cache-Control` headers across HTML routes (`/`, `/es`, `/es/**`, `/blog`, `/blog/**`, `**/*.html`).
  - Appended `?v=20261201` cache-busting query strings to all `/images/...` references across the English and Spanish storefronts (`public/index.html`, `public/es/index.html`), blog pages (`public/blog/index.html`, `public/es/blog/index.html`), cart catalog (`public/cart.js`), web app manifest (`public/manifest.webmanifest`), and Stripe Checkout product line items (`functions/src/catalog.ts`), and bumped `cart.js?v=20261201b` so mobile browsers immediately fetch current bakery photography.
- **Cart Drawer Persistence on Quantity Adjustments**:
  - Updated `public/cart.js` to reconcile cart item rows in place (instead of clearing `innerHTML` mid-click) and evaluate outside clicks with `event.composedPath()`, keeping the slide-over cart drawer open across `+`, `−`, and `Remove` clicks until the user proceeds to checkout or explicitly dismisses the drawer.

### Security
- **Google Cloud Secret Manager Migration**:
  - Migrated `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` out of `functions/.env.lou-bites` into Google Cloud Secret Manager via `defineSecret()` in `functions/src/stripe.ts`, binding least-privilege secret access to `createCheckoutSession`, `getCheckoutSession`, and `stripeWebhook` (with local emulator secrets moved to gitignored `functions/.secret.local`).
  - Updated `functions/package.json` `stripe:listen` script to read `functions/.secret.local`, and documented local copy/branching, building, testing, and Secret Manager key rotation in `README.md` and `functions/README.md`.

## [0.6.0] - 2026-11-30

### Added
- **Live Stripe Frontend Key & Multi-Mode Checkout Readiness**:
  - Updated [`public/cart.js`](file:///Users/kevinclarke/code/lou-bites/public/cart.js) with the live Stripe publishable key (`pk_live_51UfgQ3AyDVWYdFhN...`), keyed Stripe.js initialization, `Cache-Control: public, max-age=0, must-revalidate` header in [`firebase.json`](file:///Users/kevinclarke/code/lou-bites/firebase.json), and clean `503` handling while live backend activation completes.
  - Updated [`functions/src/catalog.ts`](file:///Users/kevinclarke/code/lou-bites/functions/src/catalog.ts) to build authoritative inline CAD `price_data` line items (`txcd_40070006`, `tax_behavior: "exclusive"`) when operating with live `LOUBites.ca` API credentials, alongside production test-key safety gating in [`functions/src/stripe.ts`](file:///Users/kevinclarke/code/lou-bites/functions/src/stripe.ts).
- **Temporary Christmas Holiday Closure Banner**:
  - Added a temporary top-of-site holiday closure banner and matching Cart Drawer / Stripe Checkout banners (`Dec 20th 2026 to Jan 10th, 2027`, auto-expiring after Jan 10, 2027) across English (`/`, `/blog/`), Spanish (`/es/`, `/es/blog/`), and Stripe Checkout (`functions/src/stripe.ts`).
- **Dietary & "No Sugar Added" Filter Pills**:
  - Re-enabled interactive dietary filter pills above the 12-item collection across English (`/`) and Spanish (`/es/`) with **`No Sugar Added (6)`**, **`Classic Sweetened (6)`**, **`Nut-Free (7)`**, **`Gluten-Free (6)`**, and **`All Bakes (12)`**, `aria-pressed` toggle states, `:focus-visible` outlines, and exact token matching.
- **Oat & Date Chocolate Loaf (No Sugar Added Wholesome Loaf)**:
  - Added **Oat & Date Chocolate Loaf** (`23 oz / 650 g`, **$15.00 CAD**; naturally sweetened with pitted dates and baked with oat flour, warm milk, cocoa powder, coconut oil, and sugar-free chocolate chunks) with a **Midnight Navy** (`.sticker-midnight`, `#1c3144`) `23 oz` sticker badge and authentic bakery photography (`loaf-oat-date-chocolate.webp` and `.png`) across English (`/`), Spanish (`/es/`), blog posts, cart/checkout catalog (`price_1Uhf1jRPuHEUuWpiRRNkPwF8`), `firestore.rules`, Schema.org metadata, `sitemap.xml`, and `llms.txt`.
- **Roasted Yam Brownies (No Sugar Added Cacao Brownie Bake)**:
  - Added **Roasted Yam Brownies** (fudgy no-sugar-added cacao brownies crafted with roasted yam purée, almond butter, dark chocolate chunks, toasted pecans, sugar-free maple syrup, and flaky sea salt) with a new **Roasted Yam Terracotta** (`.sticker-yam`, `#b5441c`) 5 oz sticker badge and authentic bakery photography (`brownie-roasted-yam.webp` and `.png`) across English (`/`), Spanish (`/es/`), blog posts, cart/checkout catalog, `firestore.rules`, Schema.org metadata, `sitemap.xml`, and `llms.txt`.
- **Pistachio Dream Cookie (No Sugar Added Pistachio Cream Bake)**:
  - Added **Pistachio Dream** (sugar-free pistachio-butter cookie folded with sugar-free chocolate chunks and roasted chopped pistachios, topped with a velvety pistachio cream swirl) with a new **Pistachio Green** (`.sticker-pistachio`, `#b7d968` / `#1f2e0c`) 5 oz sticker badge and authentic bakery photography (`cookie-pistachio-dream-v2.webp` and `.png`) across English (`/`), Spanish (`/es/`), blog posts, cart/checkout catalog, `firestore.rules`, Schema.org metadata, `sitemap.xml`, and `llms.txt`.
- **Double Chocolate Cookie (No Sugar Added Brownie Bake)**:
  - Added **Double Chocolate** (sugar-free, diabetic-friendly fudgy brownie cookie with melted 100% dark chocolate, cocoa powder, sugar-free dark chocolate chunks & drizzle, almond and oat flours, allulose, monk fruit, and whey protein isolate) with a new **Royal Violet** (`.sticker-violet`, `#5b2c6f`) 5 oz sticker badge and authentic bakery photography (`cookie-double-chocolate.webp` and `.png`) across English (`/`), Spanish (`/es/`), blog posts, cart/checkout catalog, `firestore.rules`, Schema.org metadata, `sitemap.xml`, and `llms.txt`.
- **Farmers Market Pickup Blog (`/blog/` & `/es/blog/`)**:
  - Added bilingual Bakery Blog & Farmers Market Pickup Schedule pages ([`public/blog/index.html`](file:///Users/kevinclarke/code/lou-bites/public/blog/index.html) and [`public/es/blog/index.html`](file:///Users/kevinclarke/code/lou-bites/public/es/blog/index.html)) with header/footer navigation links, container-responsive `<article class="blog-card">` posts, 3-step market pickup workflow, Schema.org `Blog` structured data, Firebase Hosting rewrites, and `sitemap.xml` / `llms.txt` / `ard.json` indexing.
  - Updated storefront promo banners, cart drawer, post-checkout receipt modal (`public/cart.js`), and Stripe Checkout + transactional order confirmation emails (`functions/src/stripe.ts`) to reflect in-person pickup at a local farmers market with details posted in advance on `/blog/`.
- **Facebook Page Footer Link**:
  - Added official LOUBites Facebook page link (`https://www.facebook.com/profile.php?id=61596020835712`) with inline SVG icon to a semantic `.footer-social-list` alongside Instagram across English (`/`) and Spanish (`/es/`) editions, Schema.org `sameAs` structured data, and `public/llms.txt`.
- **Food Handler Certificate Footer Link**:
  - Hosted [`public/docs/food-handler-certificate.pdf`](file:///Users/kevinclarke/code/lou-bites/public/docs/food-handler-certificate.pdf) directly under `/docs/` with 24-hour `Cache-Control` headers in [`firebase.json`](file:///Users/kevinclarke/code/lou-bites/firebase.json), and added accessible footer links on both English (`/`) and Spanish (`/es/`) editions.
- **Stripe Payments & Stripe Tax Online Ordering**:
  - Added bilingual "Add to Box" cookie cart drawer (`public/cart.js`, `public/styles.css`) and Stripe Embedded Checkout modal across English (`/`) and Spanish (`/es/`) storefronts, supporting Build-a-Box 6-Packs (`$37.50 CAD`, `$1.50 CAD` bundle savings) and Single Cookies (`$6.50 CAD`) for BC Local Pickup.
  - Implemented 2nd Gen Cloud Functions in [`functions/src/catalog.ts`](file:///Users/kevinclarke/code/lou-bites/functions/src/catalog.ts) and [`functions/src/stripe.ts`](file:///Users/kevinclarke/code/lou-bites/functions/src/stripe.ts) (`createCheckoutSession`, `getCheckoutSession`, `stripeWebhook`) with server-side price allocation, `automatic_tax`, and idempotent Firestore `/orders` + `/mail` fulfillment.
  - Configured Firebase Hosting rewrites (`/api/create-checkout-session`, `/api/checkout-session`, `/api/stripe-webhook`), `Permissions-Policy`, `Content-Security-Policy` directives, and explicit emulator ports (`127.0.0.1:5050` for Hosting to avoid macOS ControlCenter on `5000`) in [`firebase.json`](file:///Users/kevinclarke/code/lou-bites/firebase.json), plus `emulate` and `stripe:listen` scripts in [`functions/package.json`](file:///Users/kevinclarke/code/lou-bites/functions/package.json).
- **Expanded Packaging Sticker Color Palette**:
  - Added new `.sticker-*` CSS classes in [`public/styles.css`](file:///Users/kevinclarke/code/lou-bites/public/styles.css) (`.sticker-teal`, `.sticker-forest`, `.sticker-terracotta`, `.sticker-copper`, `.sticker-plum`, `.sticker-gold`, `.sticker-coral`, `.sticker-midnight`).
  - Updated the packaging weight stickers on the last two No-Sugar-Added cookies to distinct custom shades: **Teal** (`.sticker-teal`) for *Browned Butter Chocolate Chip (No sugar added)* and **Warm Copper** (`.sticker-copper`) for *Browned Butter Chocolate Chip & Pecan (No sugar added)*.

### Changed
- **Cart Drawer Checkout Button Label**:
  - Updated the cart drawer checkout button text to **`Check out for Pickup`** (`Pagar para Recoger`) across [index.html](file:///Users/kevinclarke/code/lou-bites/public/index.html), [index.html](file:///Users/kevinclarke/code/lou-bites/public/blog/index.html), [index.html](file:///Users/kevinclarke/code/lou-bites/public/es/index.html), [index.html](file:///Users/kevinclarke/code/lou-bites/public/es/blog/index.html), and [cart.js](file:///Users/kevinclarke/code/lou-bites/public/cart.js).
- **Gluten-Free Designation & Clean Bake Titles**:
  - Marked **Double Chocolate**, **Pistachio Dream**, **Roasted Yam Brownies**, and **Oat & Date Chocolate Loaf** as **Gluten-Free** (all 6 No-Sugar-Added bakes now carry `gluten-free` filtering with `Gluten-Free (6)` / `Sin Gluten (6)` pills, gluten-free oat flour ingredient labels, updated allergen disclosures, and `GlutenFreeDiet` Schema.org metadata).
  - Removed `(No Sugar Added)` / `(Sin Azúcar Añadida)` from cookie titles across English (`/`), Spanish (`/es/`), blog posts, cart/checkout catalog, waitlist RSVP options, `sitemap.xml`, `llms.txt`, and `README.md`, stating **`No Sugar Added`** / **`Sin Azúcar Añadida`** cleanly once in each item's subhead.
- **Roasted Yam Brownies Pricing**:
  - Updated **Roasted Yam Brownies** pricing to **$4.50 CAD** per single brownie and **$25.00 CAD** for a Box of 6 (saving $2.00 CAD), including dedicated Stripe test-mode prices (`price_1UherDRPuHEUuWpi7ES2r8Ct` / `prod_Vj75KyhorcnsMj`), server-side bundle allocation in [`functions/src/catalog.ts`](file:///Users/kevinclarke/code/lou-bites/functions/src/catalog.ts), client cart math in [`public/cart.js`](file:///Users/kevinclarke/code/lou-bites/public/cart.js), and English/Spanish storefront & blog cards.
- **VIP Waitlist Perk Copy**:
  - Updated the VIP waitlist perk line from *"Complimentary signature sea-salt tasting cookie with your first box"* to **"Complimentary signature cookie with your first box"** across English (`/`), Spanish (`/es/`), and `llms.txt`.
- **Canadian Sourced Ingredient Highlights**:
  - Added **"Canadian Sourced 🍁"** hero specifications, updated the **"Our Craft"** pillar #2 to **Canadian-Sourced Ingredients** (highlighting Canadian sourced butter, flour, oats, milk, and eggs wherever possible), appended **`Canadian sourced staples 🍁`** to all 12 expandable product spec badges across English (`/`) and Spanish (`/es/`), and updated SEO meta descriptions/keywords, Open Graph/X cards, Schema.org `Bakery` JSON-LD, `llms.txt`, and `.well-known/ard.json`.
- **Brand Name Standardization (`LOUBites` & `LOUBites.ca`)**:
  - Standardized all visible brand and display-domain references (replacing `"Lou Bites"`, `"LOU Bites"`, `"Lou’s"`, and prose `"loubites.ca"`) to **`LOUBites`** and **`LOUBites.ca`** across English (`/`), Spanish (`/es/`), blog pages (`/blog/`, `/es/blog/`), `manifest.webmanifest`, `sitemap.xml`, `llms.txt`, `robots.txt`, `.well-known/ard.json`, `public/cart.js`, Cloud Functions (`functions/src/index.ts`, `functions/src/stripe.ts`), and documentation while preserving lowercase technical URLs, email addresses, and project IDs.
- **Instagram Social Link**:
  - Updated Instagram profile URLs across English (`/`), Spanish (`/es/`), Schema.org structured data, and `llms.txt` to canonical `https://www.instagram.com/loubites.ca/`.
- **Authentic Bakery Photography**:
  - Replaced the *Browned Butter Chocolate Chip & Pecan (No sugar added)* cookie artwork (`cookie-brown-butter-pecan-nsa.webp` and `cookie-brown-butter-pecan-nsa.png`) with the newly captured high-resolution authentic bakery photo featuring whole pecan halves.
- **Flavor Name Update**:
  - Updated *Browned Butter Chocolate Chip (No Sugar Added)* to **Chocolate Chip Pecan (No Sugar Added)** / **Chocolate Chip Pecan (Sin Azúcar Añadida)** with newly generated `cookie-choc-chip-pecan-nsa.webp` and `.png` artwork featuring whole and chopped roasted pecans across English (`/`), Spanish (`/es/`), blog posts, cart/checkout catalog, Schema.org metadata, `sitemap.xml`, `llms.txt`, and `firestore.rules`.
  - Renamed the *Chocolate Chip & Pecan Cookie* to **Peanut Butter Deluxe (No Sugar Added)** / **Peanut Butter Deluxe (Sin Azúcar Añadida)** across English (`/`) and Spanish (`/es/`) editions, cart and checkout catalog (`public/cart.js`, `functions/src/catalog.ts`), Schema.org metadata, sitemaps, and `llms.txt`.
  - Added `"Peanut Butter Deluxe"`, `"Peanut Butter Deluxe (No sugar added)"`, and `"Peanut Butter Deluxe (No Sugar Added)"` to `firestore.rules` allowed cravings whitelist.

### Removed
- **Browned Butter Chocolate Chip & Pecan (No Sugar Added)**:
  - Removed *Browned Butter Chocolate Chip & Pecan (No Sugar Added)* from English (`/`) and Spanish (`/es/`) storefronts, online cart and Stripe Checkout catalog (`public/cart.js`, `functions/src/catalog.ts`), waitlist RSVP options, `firestore.rules`, Schema.org structured data, `sitemap.xml`, and `llms.txt` (an earlier 8-flavor interim lineup prior to expanding to 12 bakes above).

## [0.5.0] - 2026-11-10

### Added
- **Authentic Bakery Photography**:
  - Replaced the hero image with the newly captured six-cookie platter photograph (`hero-cookie.webp` and `hero-cookie.png`).
  - Replaced the Funfetti® Birthday Cake cookie artwork with high-resolution bakery photography in responsive `.webp` and `.png` formats.
  - Replaced the *Browned Butter Chocolate Chip (No sugar added)* cookie artwork with high-resolution bakery photography in responsive `.webp` and `.png` formats.
  - Added *Browned Butter Chocolate Chip (No sugar added)* with slowly browned butter, dark chocolate chips (92% & 100% cocoa), pure vanilla, and liquid stevia.
  - Added *Browned Butter Chocolate Chip & Pecan (No sugar added)* featuring roasted Georgia pecans, browned butter, dark chocolate chips, and liquid stevia.
  - Generated responsive `.webp` and `.png` asset pairs (`cookie-brown-butter-nsa` and `cookie-brown-butter-pecan-nsa`) from authentic bakery photography.
  - Updated Schema.org `hasMenuItem` structured data, sitemap image entries, and `public/llms.txt`.
- **Newsletter Subscription Checkbox**:
  - Added "Subscribe me to your newsletter" checkbox with subtext "StayUp-To-Date with the latest cookie flavoured news!" to the waitlist RSVP form in both English (`/`) and Spanish (`/es/`).
  - Integrated `newsletter: boolean` into Firestore `/waitlist` records and email notification payload.
- **Footer Instagram Icon & Creator Attribution**:
  - Added inline Instagram SVG logo icon to the `@loubites.ca` footer link.
  - Added site creator attribution: "Created by TheEngine.com" with an accessible external link to `https://theengine.com`.

### Changed
- **Dietary Filter Pills**:
  - Commented out the filter chips (`.dietary-filters`) above the cookie grid while preserving grid styling and markup structure.
- **Chef Luis Blockquote Styling**:
  - Cleaned up Chef Luis's quote card by removing redundant inline quotation marks around the quote body text.
- **Compact Mobile Navigation & Auto-Hiding Sticky Header**:
  - Replaced multi-row stacked mobile navigation in `public/styles.css` with a single-row compact top bar (~56px height, <10% of mobile viewport) pairing the brand logo, language switcher, and an accessible hamburger menu toggle (`#mobile-menu-btn`).
  - Added collapsible mobile menu drawer (`#primary-nav`) on viewports `<= 52rem` with 48px full-width touch targets, outside-click dismissal, and `Escape` key handling across English (`/`) and Spanish (`/es/`) editions.
  - Implemented direction-aware auto-hiding header using CSS `@container scroll-state((scrolled: bottom) and (scrollable: top))` and a passive scroll fallback so the sticky bar hides when scrolling down and reappears immediately when scrolling up.

### Security
- **Cloud Firestore Security Rules Hardening**:
  - Updated [`firestore.rules`](file:///Users/kevinclarke/code/lou-bites/firestore.rules) `isValidWaitlistEntry` validator to allow and validate the `newsletter: bool` field.
  - Added the two new signature cookie options (`"Browned Butter Chocolate Chip (No sugar added)"` and `"Browned Butter Chocolate Chip & Pecan (No sugar added)"`) to the `allowedCravings` whitelist.
  - Maintained strict public write-only constraints, server timestamp enforcement, and email relay lockdown on `/mail`.

## [0.4.0] - 2026-11-06

### Added
- **Self-Managed 2nd Gen Cloud Function (`processMailQueue`)**:
  - Implemented standalone Node.js 22 LTS serverless function in `functions/` migrating away from the retiring Firebase Extensions ecosystem (`firestore-send-email`).
  - Native integration with Nodemailer connecting to Mailgun SMTP for transactional email dispatch upon document creation in `/mail/{mailId}`.
  - Automatic delivery tracking writing `delivery.state = "SUCCESS"` or `"ERROR"`, attempts counter, and Mailgun message IDs back to Firestore.
  - Optimized for cost and performance parity using `cpu: "gcf_gen1"` and parameterized environment configuration.
- **Agentic Resource Discovery (ARD)**:
  - Added official Agentic Resource Discovery manifest (`public/.well-known/ard.json`) conforming to the ARD specification for autonomous AI agent indexing.
  - Added `<link rel="ard" type="application/json" href="/.well-known/ard.json">` discoverability tags in both English (`/`) and Spanish (`/es/`) HTML headers.
- **Spec-Compliant `llms.txt`**:
  - Restructured `public/llms.txt` with formatted Markdown link items under a new `## Key Links & Resources` section, satisfying Google PageSpeed Insights AI discoverability audits.

### Changed
- **Chef Luis Section Card Styling**:
  - Restyled `#chef-luis` (`.chef-section`) into a rounded square card container (`border-radius: 1.75rem`) matching `.craft-banner` and `.waitlist-section`.
  - Replaced fragile multi-gradient `radial-gradient(... in oklab ...)` shorthand with solid `#ffffff` background fallbacks and subtle cream gradient for cross-browser reliability.
  - Adjusted portrait framing (`.chef-frame`) to a square 1:1 aspect ratio with `object-position: center 12%`, harmonizing with hero and cookie media containers.

### Security
- Added `functions/.env.local`, `functions/.env.lou-bites`, and `functions/.env.*` to `.gitignore` to safeguard local Mailgun SMTP credentials and secrets from version control.

## [0.3.0] - 2026-11-06

### Added
- Speed & Core Web Vitals optimizations:
  - Converted all 18 brand and cookie images to next-generation WebP format at 85% quality, reducing total image payload from 18.5 MB to 1.7 MB (91% overall bandwidth reduction).
  - Implemented responsive `<picture>` tags with `<source type="image/webp">` and backward-compatible fallbacks across English (`/`) and Spanish (`/es/`) editions.
  - Added `fetchpriority="high"` and `decoding="async"` to above-the-fold hero cookie image to accelerate Largest Contentful Paint (LCP).
  - Configured long-lived immutable cache headers (`public, max-age=31536000, immutable`) for `/images/**` and stale-while-revalidate caching (`public, max-age=3600, stale-while-revalidate=86400`) for `/styles.css` in `firebase.json`.
- Security enhancements:
  - Hardened HTTP response headers in `firebase.json` including `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security`.
  - Added off-screen anti-spam honeypot input (`b_website_hp`) inside the waitlist form with client-side verification to deflect spam bots prior to Firestore writes.
- Usability & UX improvements:
  - Created Web App Manifest (`public/manifest.webmanifest`) and added `<meta name="theme-color" content="#FAF6EE">` enabling visitors to install LOUBites directly to mobile home screens.
  - Added interactive dietary filter chips (*All Flavors*, *Nut-Free*, *Gluten-Free & Keto*) above the cookie grid on both English and Spanish pages.
  - Added floating feedback toast notification (`.selection-toast`) providing immediate positive confirmation when clicking "Craving This" / "Se me antoja esta" on any cookie card.
- Accessibility (a11y) improvements:
  - Added `@media (prefers-reduced-motion: reduce)` rules in `public/styles.css` respecting user system motion preferences by disabling smooth scroll and transitions.
  - Added `@media (forced-colors: active)` rules preserving high-contrast system borders and interactive indicators in Windows High Contrast mode.
  - Expanded touch targets on mobile for `.lang-btn` and `<details class="cookie-ingredients"> summary` to meet minimum 44×44px standards.
- Dedicated "Meet Chef Luis" editorial section (`#chef-luis`) on both English (`/`) and Spanish (`/es/`) editions featuring:
  - Chef Luis portrait photograph (`public/images/chef-luis.jpg` and `chef-luis.webp`, 739×1024) with responsive picture frame, gold accent border, and founder badge.
  - Heartfelt founder biography detailing his artisanal baking philosophy, patient browned butter method, and family heritage.
  - Pull quote card highlighting his culinary mission: *"Baking is an act of love..."*
  - Primary CTA directing visitors to reserve their box from Chef Luis's opening batch.
  - Primary header navigation links ("Meet Chef Luis" / "Conoce al Chef Luis") linking directly to `#chef-luis`.
  - Schema.org `Person` structured data identifying Chef Luis as founder and master baker of LOUBites.
- Original warm brown brand logo on transparent background (`public/images/logo-brown-trimmed.png` and `.webp`, `#4D271A`, 924×393) integrated into header and footer navigation on both English (`/`) and Spanish (`/es/`) editions.
- Updated Schema.org JSON-LD structured data with canonical logo URL.

### Changed
- Redesigned visual aesthetic across `public/styles.css` to an artisanal light cream bakeshop palette:
  - Base background transitioned to warm bakery cream (`#FAF6EE`) with soft radial and vertical gradients.
  - Set `color-scheme: light;` on `html` for native light mode user-agent controls and scrollbars.
  - Deep chocolate typography (`#32180D` primary, `#5E3D2D` secondary, `#7D5B49` muted) delivering WCAG AAA/AA compliant contrast ratios (15.3:1 primary, 8.9:1 secondary, 5.6:1 muted against `#FAF6EE`).
  - Warm amber and caramel interactive accents (`#8C4A11` and `#A35817`) exceeding 4.5:1 minimum text contrast.
  - Clean white surface cards (`#FFFFFF`) with delicate warm borders (`rgba(77, 39, 26, 0.12)`) and soft ambient shadows.
  - Cohesive light cream styling for waitlist reservation forms, cookie cards, ingredients accordions, and interactive tasting dialog modal.
  - Anchored footer background (`#EDE5D8`) providing optimal contrast for the original brown logo and typography.

## [0.2.2] - 2026-11-06

### Changed
- Configured Mailgun transactional email integration for the Firebase Trigger Email extension (`DEFAULT_FROM=LOUBites <mail@loubites.ca>`, `DEFAULT_REPLY_TO=loubites.ca@gmail.com`).

### Security
- Added `extensions/*.env.local` to `.gitignore` to safeguard Mailgun SMTP credentials and local secrets from version control.

## [0.2.1] - 2026-11-05

### Changed
- Waitlist reservation email trigger destination updated to `loubites.ca@gmail.com` across English and Spanish reservation flows.

### Security
- Cloud Firestore security rules (`firestore.rules`) updated to authorize `loubites.ca@gmail.com` alongside `info@loubites.ca` while maintaining strict anti-relay protection.

## [0.2.0] - 2026-11-05

### Added
- Complete Latin American Spanish (`es-419`) edition of the website hosted at `/es/` (`public/es/index.html`):
  - Natural, appetizing Latin American Spanish translation of all hero, craft philosophy, cookie titles, descriptions, and Baker's note copy.
  - Translated ingredient listings and allergen disclosures for all 7 official cookies.
  - Localized VIP waitlist reservation form with Spanish validation errors, accessible status messages, and bilingual notification email queuing to `info@loubites.ca`.
  - Localized Schema.org JSON-LD `Bakery` and `MenuItem` structured data in Spanish.
  - Open Graph and Twitter Card tags with `og:locale="es_419"` and `og:locale:alternate="en_CA"`.
- Accessible language selector component (`.lang-selector`) in the site header and footer on both English (`/`) and Spanish (`/es/`) versions, enabling seamless language switching.
- Multi-language SEO and internationalization directives:
  - Bidirectional `hreflang` tags (`en`, `es`, `es-419`, `x-default`) on both English and Spanish pages.
  - Multi-language sitemap indexing in `public/sitemap.xml` with `xhtml:link` alternates.
  - Firebase Hosting clean URLs and rewrite rule for `/es/**` in `firebase.json`.
- Official LOUBites logo integration ("LOUBites - Bite better."):
  - High-resolution white reversed logo on transparent background (`public/images/logo-white-trimmed.png`).
  - Warm cream (`logo-cream-trimmed.png`) and Dulcey gold (`logo-gold.png`) brand asset variations.
  - Integration into site header navigation and footer branding.
- Launch of the 7 official LOUBites giant gourmet cookies based on authentic packaging labels:
  - Brown Butter Chocolate Chip Cookie (Maldon Sea Salt) with deep brown badge.
  - Cookie Monster (Golden Oreo®, Oreo®, Chips Ahoy!®, White & Dark Chocolate) with sky blue badge.
  - M&M's® & Pretzel Cookie (Pretzels, M&M's®, Dark Chocolate, Espresso) with warm caramel badge.
  - Red Velvet Cookie (Dutch Cocoa, White & Dark Chocolate) with deep burgundy badge.
  - Funfetti® Birthday Cake Cookie (Golden Oreo®, Cream Cheese, Sprinkles) with celebration pink badge.
  - S'mores Cookie (Graham Crackers, Marshmallows, Dark Chocolate) with toasted tan badge.
  - Chocolate Chip & Pecan Cookie (Gluten-Free, Keto-Friendly, No Added Sugar, 92% & 100% Cocoa, Georgia Pecans, Stevia) with earthy sage badge.
- Interactive packaging accordion (`<details class="cookie-ingredients">`) on each cookie card displaying comprehensive ingredient lists and allergen disclosures ("Net Wt. 5 oz (142 g) • Baked in our home kitchen").
- Quick flavor reservation buttons (`.cookie-select-btn`) on all cookie cards that auto-select the chosen flavor in the waitlist form and smooth-scroll to `#waitlist`.
- Packaging sticker badge seals matching authentic brand color schemes (`.sticker-badge`, `.sticker-blue`, `.sticker-caramel`, `.sticker-burgundy`, `.sticker-pink`, `.sticker-brown`, `.sticker-tan`, `.sticker-sage`).
- Official high-resolution editorial photography for all 7 cookies (`public/images/cookie-*.png`).
- Updated product weight specifications across the site, Schema.org JSON-LD, `llms.txt`, and `sitemap.xml` to 5 oz (142 g) baked from scratch in our home kitchen.
- Link to official Instagram account (`@loubites.ca`, https://instagram.com/loubites.ca) in footer and Schema.org `sameAs`.

### Changed
- Waitlist preference selector updated to offer all 7 official signature flavors, defaulted to Brown Butter Chocolate Chip.
- Updated craft pillars to highlight "Baked in Our Home Kitchen", "Real Ingredients Always", and "Giant 5 oz (142 g) Bakes".
- Updated Baker's Note story modal with official brand copy.

### Security
- Updated `firestore.rules` allowed cravings enum in `isValidWaitlistEntry()` to validate all 7 official flavor names (including trademark variations) while maintaining strict schema type and length bounds.

## [0.1.0] - 2026-11-05

### Added
- Single-page gourmet cookie atelier placeholder website (`public/index.html`, `public/styles.css`).
- High-resolution editorial food photography assets in `public/images/`:
  - Molten dark chocolate chunk cookie hero banner (`hero-cookie.png`).
  - Midnight Velvet black cocoa & white chocolate wafer cookie (`cookie-midnight-velvet.png`).
  - Bronte pistachio paste & Valrhona Dulcey caramelized blonde chocolate cookie (`cookie-pistachio-butter.png`).
  - Bourbon Madagascar vanilla & toasted pecan caramel cookie (`cookie-caramel-pecan.png`).
- Interactive accessible story modal (`<dialog>`) detailing the 72-hour dough maturation, French cultured butter, and single-origin chocolate crafting.
- VIP Drop Reservation waitlist form with flavor preference selector and accessible validation feedback (`aria-invalid`, `role="status"`).
- Cloud Firestore integration (`collection(db, 'waitlist')`) recording early-access reservations.
- Firebase Trigger Email extension (`firebase/firestore-send-email`) integration:
  - Configuration manifest in `firebase.json` and parameter settings in `extensions/firestore-send-email.env`.
  - Automatic email queue dispatch to `mail` collection on waitlist submission with branded HTML template targeting `info@loubites.ca`.
- Open Graph (`og:*`) and Twitter Card (`twitter:*`) metadata tags for rich social media sharing previews.
- Schema.org JSON-LD structured data defining `Bakery` establishment and signature `MenuItem` offerings for rich search engine snippets.
- AI search crawler and agent discovery via `public/llms.txt`, `public/robots.txt`, and `public/sitemap.xml`.
- WebMCP agentic form attributes (`toolname`, `tooldescription`, `toolparamdescription`, `agentInvoked`, `respondWith`) enabling direct interaction by autonomous AI browsing agents.
- Google Tag (`gtag.js`, tracking ID `G-11WRTS57QT`) in `<head>` for visitor analytics and event measurement.
- Explicit Firebase Hosting target configuration for site `lou-bites` in `firebase.json`.

### Security
- Cloud Firestore security rules (`firestore.rules`) enforcing strict schema validation (name length, regex email format, allowed flavor enums, server timestamp).
- Explicit denial of client read, update, and delete operations on `/waitlist` collection to protect subscriber personal identifiable information (PII).
- Anti-relay recipient lockdown on `/mail` collection in `firestore.rules`, restricting outbound emails exclusively to `info@loubites.ca` to prevent open-relay abuse.

[unreleased]: https://gitlab.com/KevinDClarke/lou-bites/-/compare/v0.6.1...main
[0.6.1]: https://gitlab.com/KevinDClarke/lou-bites/-/compare/v0.6.0...v0.6.1
[0.6.0]: https://gitlab.com/KevinDClarke/lou-bites/-/compare/v0.5.0...v0.6.0
[0.5.0]: https://gitlab.com/KevinDClarke/lou-bites/-/compare/v0.4.0...v0.5.0
[0.4.0]: https://gitlab.com/KevinDClarke/lou-bites/-/compare/v0.3.0...v0.4.0
[0.3.0]: https://gitlab.com/KevinDClarke/lou-bites/-/compare/v0.2.2...v0.3.0
[0.2.2]: https://gitlab.com/KevinDClarke/lou-bites/-/compare/v0.2.1...v0.2.2
[0.2.1]: https://gitlab.com/KevinDClarke/lou-bites/-/compare/v0.2.0...v0.2.1
[0.2.0]: https://gitlab.com/KevinDClarke/lou-bites/-/compare/v0.1.0...v0.2.0
[0.1.0]: https://gitlab.com/KevinDClarke/lou-bites/-/tags/v0.1.0
