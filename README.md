# LOUBites — Artisanal Small-Batch Gourmet Cookies

Official website and reservation platform for **LOUBites** ([LOUBites.ca](https://loubites.ca)), an artisanal Canadian home-kitchen bakery crafting giant 5-ounce (142 g) gourmet cookies with crisp caramelized edges and molten, gooey centers.

Hosted on [Firebase Hosting](https://lou-bites.web.app) with native 2nd-generation [Cloud Functions](https://firebase.google.com/docs/functions) and published on [GitLab](https://gitlab.com/KevinDClarke/lou-bites).

---

## Highlights & Features

- **Artisanal Light Cream Bakeshop Design**: Warm bakery palette (`#FAF6EE`), elegant Cormorant Garamond / Plus Jakarta Sans typography, and official deep brown brand logo (`#4D271A`).
- **Complete 12-Item Signature Menu**:
  1. *Brown Butter Chocolate Chip* (Maldon Sea Salt)
  2. *Cookie Monster* (White & Dark Chocolate, Golden Oreo® & Oreo®)
  3. *M&M's® & Pretzel* (Salted Pretzels & Espresso)
  4. *Red Velvet* (White & Dark Chocolate)
  5. *Funfetti® Birthday Cake* (White Chocolate Sprinkles & Cream Cheese)
  6. *S'mores* (Toasted Graham Crackers & Melty Marshmallows)
  7. *Peanut Butter Deluxe* (Gluten-Free • No Sugar Added • Rich Peanut Butter & Roasted Peanuts)
  8. *Chocolate Chip Pecan* (Gluten-Free • Keto-Friendly • No Sugar Added • Whole & Chopped Pecans)
  9. *Double Chocolate* (Gluten-Free • No Sugar Added • Fudgy Brownie Crumb & Dark Chocolate Drizzle)
  10. *Pistachio Dream* (Gluten-Free • No Sugar Added • Pistachio Cream Swirl & Roasted Pistachios)
  11. *Roasted Yam Brownies* (Gluten-Free • No Sugar Added • Cacao, Almond Butter, Pecans & Flaky Sea Salt)
  12. *Oat & Date Chocolate Loaf* (Gluten-Free • No Sugar Added • Whole Dates, Gluten-Free Oat Flour & Dark Chocolate Chunks)
- **Interactive Dietary Filtering**: Instant client-side filter chips (*All Bakes*, *No Sugar Added*, *Classic Sweetened*, *Nut-Free*, *Gluten-Free*) with floating confirmation toasts.
- **Meet Chef Luis Section**: Dedicated founder spotlight featuring Chef Luis's culinary biography, bakeshop roots, and portrait photography.
- **Bilingual (English & Spanish)**: Full visual and functional parity between English (`/`) and Latin American Spanish (`/es/`) with accessible language switching and SEO `hreflang` tags.
- **Online Cookie Box Cart & Stripe Embedded Checkout**: Bilingual slide-over Cookie Box cart (`public/cart.js`) supporting 6-Cookie Boxes (`$37.50 CAD`), 6-Brownie Boxes (`$25.00 CAD`), `$15.00 CAD` Oat & Date Chocolate Loaves, and single bakes for Saturday Vancouver pickup, backed by Google Cloud Secret Manager Stripe credentials (`defineSecret`) and webhook fulfillment (`/orders` + `/mail`).
- **Batch #01 VIP Waitlist**: Interactive reservation form backed by Cloud Firestore with anti-spam honeypot defense.
- **Transactional Notifications (2nd Gen Cloud Function)**: Standalone Node.js 22 LTS serverless function (`processMailQueue`) listening to Firestore and delivering branded RSVP & order emails via Mailgun SMTP with delivery status tracking.
- **Core Web Vitals & Performance**: Next-generation WebP images with responsive `<picture>` tags, high fetch priority on LCP hero media, and long-lived immutable cache headers.
- **AI Agent & LLM Discoverability**:
  - [Agentic Resource Discovery (ARD)](https://loubites.ca/.well-known/ard.json) manifest (`/.well-known/ard.json`) conforming to the ARD specification.
  - [Spec-compliant `llms.txt`](https://loubites.ca/llms.txt) with structured Markdown entry point links for AI agents and LLM web crawlers.
  - Schema.org JSON-LD structured data for `Bakery`, `MenuItem`, and `Person`.
- **Installable PWA**: Configured Web App Manifest (`manifest.webmanifest`) and theme colors for mobile installation.
- **Bank-Grade Security**: Content Security Policy (CSP), HSTS preload, X-Frame-Options, anti-relay lockdown on Firestore rules (`firestore.rules`), Google Cloud Secret Manager (`defineSecret`), and gitignored local secrets.

---

## Repository Structure

```text
lou-bites/
├── public/                     # Static frontend hosted on Firebase
│   ├── .well-known/
│   │   └── ard.json            # Agentic Resource Discovery (ARD) manifest
│   ├── blog/
│   │   └── index.html          # Pickup instructions & bakery blog (EN)
│   ├── es/
│   │   ├── blog/
│   │   │   └── index.html      # Pickup instructions & bakery blog (ES)
│   │   └── index.html          # Latin American Spanish edition
│   ├── images/                 # Optimized WebP & PNG cookie & brand photography
│   │   ├── chef-luis.webp      # Chef Luis founder portrait
│   │   ├── hero-cookie.webp    # Flagship cookie hero photograph
│   │   └── logo-brown-*.webp   # Official brown LOUBites logo variations
│   ├── cart.js                 # Bilingual Cookie Box cart & Stripe Embedded Checkout client
│   ├── index.html              # Primary English storefront & waitlist
│   ├── llms.txt                # Markdown context & links for LLMs / AI agents
│   ├── manifest.webmanifest    # Progressive Web App manifest
│   ├── robots.txt              # Search engine & AI crawler directives
│   ├── sitemap.xml             # XML sitemap with alternate language links
│   └── styles.css              # Universal modern responsive stylesheet
├── functions/                  # 2nd-Generation Cloud Functions (Node.js 22 LTS)
│   ├── src/
│   │   ├── catalog.ts          # Authoritative CAD menu & 6-pack allocation
│   │   ├── index.ts            # Function exports & processMailQueue Nodemailer trigger
│   │   ├── orderEmails.ts      # Bakery & customer order email templates (EN/ES)
│   │   └── stripe.ts           # Production & Staging Stripe Checkout / webhook handlers
│   ├── package.json            # Functions dependencies & scripts
│   ├── tsconfig.json           # TypeScript configuration
│   └── README.md               # Functions architecture & environment docs
├── extensions/                 # Legacy extension configuration references
│   └── firestore-send-email.env
├── .firebaserc                 # Firebase project target (`lou-bites`)
├── CHANGELOG.md                # Semantic Versioning project changelog
├── firebase.json               # Hosting headers, rewrites, and functions config
├── firestore.indexes.json      # Cloud Firestore indexes
├── firestore.rules             # Production Firestore security rules
└── README.md                   # Project documentation
```

---

## Architecture & Data Flow

```mermaid
flowchart LR
    A[Visitor on LOUBites.ca] -->|Fills RSVP Form| B[(Firestore: waitlist)]
    A -->|Queues Email| C[(Firestore: mail)]
    C -->|onDocumentCreated| D[Cloud Function: processMailQueue]
    D -->|SMTP TLS| E[Mailgun Gateway]
    E -->|Transactional Email| F[Bakery Inbox: loubites.ca@gmail.com]
    D -->|Updates delivery.state| C
```

1. **Client Submission**: Visitors select their craving and submit the VIP waitlist form.
2. **Firestore Ingestion**:
   - Writes reservation to `/waitlist/{entryId}` (schema-validated and locked from client reads).
   - Writes notification payload to `/mail/{mailId}` (recipient locked to official bakery addresses).
3. **2nd Gen Cloud Function**: `processMailQueue` triggers immediately on creation, verifies payload, and delivers the branded email via Mailgun SMTP (`smtp.mailgun.org`).
4. **Status Writeback**: The function writes `delivery: { state: "SUCCESS", ... }` and Mailgun message IDs back to Firestore for instant delivery auditing.

---

## Local Copy, Branching, Testing & Building

### Prerequisites
- Node.js 22 LTS (or Node.js 20+)
- Firebase CLI (or run directly via `npx -y firebase-tools@latest`)
- [Stripe CLI](https://docs.stripe.com/stripe-cli) *(optional — only needed to forward local test webhooks)*

### 1. Make a Local Copy & Create a Feature Branch

```bash
git clone https://gitlab.com/KevinDClarke/lou-bites.git
cd lou-bites
git checkout main
git pull origin main
git checkout -b feat/your-change-name
```

### 2. Install Dependencies & Configure Local Secrets

```bash
npm --prefix functions install
```

Create gitignored local secret files inside `functions/` (never commit these files):

- **`functions/.secret.local`** *(mounted by Firebase Emulator for `defineSecret()`)*:
  ```env
  STRIPE_SECRET_KEY=rk_test_...
  STRIPE_WEBHOOK_SECRET=whsec_...
  ```
- **`functions/.env.local`** *(optional local override for outbound SMTP email testing)*:
  ```env
  SMTP_CONNECTION_URI=smtps://...
  ```

### 3. Build & Syntax Check

```bash
# Check storefront cart/checkout JavaScript syntax
node -c public/cart.js

# Compile Cloud Functions TypeScript (functions/src -> functions/lib)
npm --prefix functions run build

# Optional: continuous watch build during TypeScript edits
npm --prefix functions run build:watch
```

### 4. Run Local Preview & Test Stripe Checkout / Webhooks

Hosting is pinned to port `5050` in `firebase.json` to avoid macOS AirPlay/ControlCenter conflicts on port `5000`:

```bash
# Terminal 1: Start Firebase Hosting + Cloud Functions emulators
npm --prefix functions run emulate
```

Open `http://localhost:5050` for English, `http://localhost:5050/es/` for Spanish, or `http://localhost:5050/blog/` for pickup instructions.

To also test local webhook fulfillment (`POST /api/stripe-webhook`):

```bash
# Terminal 2: Forward Stripe sandbox webhook events to the local emulator
npm --prefix functions run stripe:listen
```

To also run the Firestore Emulator locally, install Java (`brew install openjdk`) and run `npm --prefix functions run emulate:full`.

### 5. Verify, Commit & Merge

Before staging or committing, confirm no `.env*`, `.secret.local`, or secret keys appear in `git status` or `git diff --cached`:

```bash
git status
git add public/ functions/src/ # add only intended source files
git diff --cached
git commit -m "feat: describe your change"
git push -u origin feat/your-change-name
```

Open a Merge Request on GitLab into `main` (or merge locally after testing).

---

## Production Deployment

Deploy from an authenticated Firebase CLI session (`npx -y firebase-tools@latest login` if needed):

```bash
# Deploy Hosting, Cloud Functions, and Firestore rules
npx -y firebase-tools@latest deploy --only functions,firestore:rules,hosting --project lou-bites --non-interactive

# Deploy hosting only (static pages, cart.js, images, styles)
npx -y firebase-tools@latest deploy --only hosting --project lou-bites --non-interactive

# Deploy Cloud Functions only
npx -y firebase-tools@latest deploy --only functions --project lou-bites --non-interactive

# Deploy Firestore Security Rules only
npx -y firebase-tools@latest deploy --only firestore:rules --project lou-bites --non-interactive
```

### Staging Environment & Safe Email Iteration

The Firebase Hosting `staging` preview channel (`https://lou-bites--staging-zoqy3irv.web.app/`) runs completely isolated from live production:

- **Stripe Sandbox**: `public/cart.js` automatically detects `*.web.app` preview hostnames and routes requests to `/api/staging/*` using Stripe test mode (`pk_test_...` + Secret Manager `STRIPE_SECRET_KEY_STAGING` / `STRIPE_WEBHOOK_SECRET_STAGING`).
- **Isolated Firestore & Order IDs**: Paid staging orders write to `/orders_staging/{sessionId}` and `/counters/orders_staging` (`STG-1001`+) instead of live `/orders`.
- **Safe Email Routing**: Staging kitchen emails are prefixed with `[STAGING]` and sent exclusively to `kevindclarke@gmail.com` (never `loubites.ca@gmail.com`).

To iterate on order emails without affecting live production:

#### Iterate Safely on Staging Emails

1. **Edit the email templates** in [`functions/src/orderEmails.ts`](functions/src/orderEmails.ts) (`buildBakeryOrderEmail`, `buildCustomerOrderEmail`, `renderOrderedItemsHtml`) and compile TypeScript:
   ```bash
   npm --prefix functions run build
   ```
2. **Deploy only Staging Cloud Functions** (leaves live production checkout, `/orders`, and Chef Luis's inbox untouched):
   ```bash
   npm --prefix functions run deploy:staging
   ```
   If you also changed `public/` files or want to extend the 30-day preview expiry, update the Hosting staging channel:
   ```bash
   npx -y firebase-tools@latest hosting:channel:deploy staging --expires 30d --project lou-bites --non-interactive
   ```
3. **Place a test order** on [`https://lou-bites--staging-zoqy3irv.web.app/`](https://lou-bites--staging-zoqy3irv.web.app/) (English `/` or Spanish `/es/`) using a Stripe test card:
   - **Card**: `4242 4242 4242 4242`
   - **Expiry / CVC / Postal Code**: any future `MM/YY`, any 3-digit CVC, and a BC postal code (e.g., `V6E 1P2`)
4. **Verify both emails**:
   - The **`[STAGING]` `"New Paid Order"` bakery email** arrives at `kevindclarke@gmail.com` with Order ID `STG-1001`+ at the top, linked `#bake-<slug>` Cookie Card thumbnails pointing to Staging, and `Session: cs_test_...` in the footer (never sent to `loubites.ca@gmail.com`).
   - The **`[STAGING]` customer confirmation email** arrives at the email address entered during Checkout with matching English or Spanish copy.
5. **Promote to production** once the layout and copy look right:
   ```bash
   npm --prefix functions run deploy:prod
   # Optional if public/ assets changed:
   npx -y firebase-tools@latest deploy --only hosting --project lou-bites --non-interactive
   ```
   Then commit and push your changes to `main`.

---

## Rotating Stripe Keys (Google Cloud Secret Manager)

Production `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are stored in **Google Cloud Secret Manager** and injected at runtime via `defineSecret()` in `functions/src/stripe.ts` — they must **never** be stored in `functions/.env.lou-bites` or committed to Git.

### Rotate `STRIPE_SECRET_KEY` (`rk_live_...`) or `STRIPE_WEBHOOK_SECRET` (`whsec_...`)

1. **Generate the new key or roll the webhook signing secret in Stripe Dashboard (Live mode)**:
   - For **`STRIPE_SECRET_KEY`**: create a new **Restricted API Key** (`rk_live_...`) in **Stripe Dashboard → Developers → API keys** with minimum permissions:
     - **Checkout Sessions**: `Write`
     - **Customers**: `Write`
     - **Payment Intents**: `Write`
     - **Products** & **Prices**: `Write`
     - **Coupons** & **Promotion Codes**: `Read`
     - **Tax Settings and Calculations**: `Write`
   - For **`STRIPE_WEBHOOK_SECRET`**: in **Stripe Dashboard → Developers → Webhooks**, select the `https://loubites.ca/api/stripe-webhook` endpoint (`checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`) and click **Roll secret** (choose a short overlap window if needed).

2. **Upload the new secret version to Google Cloud Secret Manager** (run interactively or pipe via `--data-file=-` so secrets never enter shell history):
   ```bash
   npx -y firebase-tools@latest functions:secrets:set STRIPE_SECRET_KEY --project lou-bites
   # and/or when rotating the webhook secret:
   npx -y firebase-tools@latest functions:secrets:set STRIPE_WEBHOOK_SECRET --project lou-bites
   ```

3. **Redeploy Cloud Functions** so Cloud Run mounts the new secret version:
   ```bash
   npx -y firebase-tools@latest deploy --only functions --project lou-bites --non-interactive
   ```

4. **Verify live endpoints** before expiring the old key:
   ```bash
   # Should return HTTP 400 "Missing stripe-signature header." (not 500)
   curl -i -X POST https://loubites.ca/api/stripe-webhook -H "Content-Type: application/json" -d '{}'
   ```
   Also test opening Checkout on `https://loubites.ca/` (`POST /api/create-checkout-session`).

5. **Revoke the old key and prune old Secret Manager versions**:
   - Delete/expire the old API key in Stripe Dashboard.
   - Prune unreferenced Secret Manager versions:
     ```bash
     npx -y firebase-tools@latest functions:secrets:prune --project lou-bites
     ```

### Rotating the Publishable Key (`pk_live_...`, if ever needed)

Publishable keys are safe for frontend code. If you ever roll `pk_live_...`:
1. Update `STRIPE_PUBLISHABLE_KEY` in `public/cart.js` and `LIVE_PUBLISHABLE_KEY` in `functions/src/stripe.ts`.
2. Bump the cache-busting query string (`/cart.js?v=...`) in `public/index.html`, `public/es/index.html`, `public/blog/index.html`, and `public/es/blog/index.html`.
3. Run `npm --prefix functions run build` and deploy `--only functions,hosting`.

- `stripe:listen` / `GA_MEASUREMENT_PROTOCOL_SECRET` Secret Manager setup -> see [`functions/README.md`](functions/README.md).

### Server-Side GA4 `purchase` Conversion Secret (`G-11WRTS57QT`)

`stripeWebhook` sends server-side GA4 Measurement Protocol `purchase` conversions (`transaction_id`, `value` in CAD, `tax`, and ordered items) on paid production orders. To enable it:

1. In **Google Analytics → Admin → Data streams → Web stream (`G-11WRTS57QT`) → Measurement Protocol API secrets**, create a new API secret.
2. Save it to Google Cloud Secret Manager and redeploy production functions:
   ```bash
   npx -y firebase-tools@latest functions:secrets:set GA_MEASUREMENT_PROTOCOL_SECRET --project lou-bites
   npm --prefix functions run deploy:prod
   ```

### Tasty-monials Carousel & Hidden Admin CRUD (`/admin/`)

Storefront customer quotes ("Tasty-monials") are stored as a Firebase JSON document (`siteContent/tastemonials`) served via `GET /api/tastemonials` and rendered in an accessible carousel on `/` and `/es/`. To enable the passcode-protected CRUD screen (accessible via `/admin/`, pressing `Ctrl+Shift+L`, or clicking the footer logo 5×):

```bash
npx -y firebase-tools@latest functions:secrets:set TASTEMONIALS_ADMIN_PASSCODE --project lou-bites
npx -y firebase-tools@latest deploy --only hosting,functions:tastemonialsApi --project lou-bites --non-interactive
```

### Security Architecture & Secrets

- **All sensitive credentials live in Secret Manager (`defineSecret`)**: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_SECRET_KEY_STAGING`, `STRIPE_WEBHOOK_SECRET_STAGING`, `GA_MEASUREMENT_PROTOCOL_SECRET`, `TASTEMONIALS_ADMIN_PASSCODE`, and `SMTP_CONNECTION_URI` (bound only to `processMailQueue`).
- **Firestore rules (`firestore.rules`)**: Client writes are restricted to validated `/waitlist` creations; `/mail` notifications are queued server-side via `onWaitlistCreated` and `stripeWebhook`, while `/orders`, `/orders_staging`, `/counters`, `/siteContent`, and `/securityRateLimits` are Admin-SDK-only.
- **Strict script CSP (`firebase.json`)**: All storefront JS lives in external modules (`site.js`, `cart.js`, `tastemonials.js`, `gtag-init.js`, `admin/admin.js`) with zero inline scripts (`'unsafe-inline'` removed from `script-src`) and `object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';`.

---

## Releases & Changelog

Version history and detailed release notes are maintained in [CHANGELOG.md](CHANGELOG.md) adhering to [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

- **Latest Release**: `v0.6.0` (2026-11-30)
- **GitLab Repository**: [https://gitlab.com/KevinDClarke/lou-bites](https://gitlab.com/KevinDClarke/lou-bites)

---

## License & Copyright

Copyright © 2026 LOUBites. All rights reserved.
