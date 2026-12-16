# LOUBites Cloud Functions (v2)

Self-managed, 2nd-Generation serverless Cloud Functions for LOUBites, replacing the deprecated Firebase Trigger Email extension (`firestore-send-email`).

## Architecture & Features

- **Runtime**: Node.js 22 LTS on Cloud Run (Firebase Functions v2).
- **Trigger**: `onDocumentCreated("mail/{mailId}")` in `us-central1`.
- **Email Delivery**: High-reliability transactional delivery using Mailgun SMTP and Nodemailer.
- **Delivery Tracking**: Automatically writes back execution status, message ID, timestamps, and error details to the Firestore `mail` document:
  - `delivery.state`: `"PENDING"` → `"SUCCESS"` or `"ERROR"`
  - `delivery.attempts`: Integer attempt counter
  - `delivery.info`: Mailgun SMTP response payload
- **Cost Parity**: Configured with `cpu: "gcf_gen1"` and `maxInstances: 10` for minimal latency and cost efficiency within Firebase free tier.

## Configuration & Environment

Configuration is managed via parameterized environment variables:

| Variable | Description | Default |
|---|---|---|
| `SMTP_CONNECTION_URI` | Full SMTP URI including credentials (bound only to `processMailQueue`) | *(Google Cloud Secret Manager via `defineSecret`; `.secret.local` locally)* |
| `DEFAULT_FROM` | Default sender email & name | `LOUBites <mail@loubites.ca>` |
| `DEFAULT_REPLY_TO` | Default reply-to inbox | `loubites.ca@gmail.com` |
| `STRIPE_SECRET_KEY` | Stripe secret or restricted API key (`rk_...` / `sk_...`) | *(Google Cloud Secret Manager via `defineSecret`; `.secret.local` locally)* |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret (`whsec_...`) from `stripe listen` or Workbench | *(Google Cloud Secret Manager via `defineSecret`; `.secret.local` locally)* |
| `STRIPE_SECRET_KEY_STAGING` | Stripe sandbox test key (`sk_test_...` / `rk_test_...`) for `*Staging` functions | *(Google Cloud Secret Manager via `defineSecret`; `.secret.local` locally)* |
| `STRIPE_WEBHOOK_SECRET_STAGING` | Stripe sandbox webhook signing secret (`whsec_...`) for `stripeWebhookStaging` | *(Google Cloud Secret Manager via `defineSecret`; `.secret.local` locally)* |
| `GA_MEASUREMENT_PROTOCOL_SECRET` | GA4 Measurement Protocol API secret for `G-11WRTS57QT` (`stripeWebhook` `purchase` events) | *(Google Cloud Secret Manager via `defineSecret`)* |
| `TASTEMONIALS_ADMIN_PASSCODE` | Baker admin passcode for `/admin/` CRUD & `/api/tastemonials` mutations | *(Google Cloud Secret Manager via `defineSecret`; `.secret.local` locally)* |

`DEFAULT_FROM` and `DEFAULT_REPLY_TO` are configured in `functions/.env`, while all secrets (`SMTP_CONNECTION_URI`, Stripe keys/webhooks, `GA_MEASUREMENT_PROTOCOL_SECRET`, `TASTEMONIALS_ADMIN_PASSCODE`) are stored in Google Cloud Secret Manager (`functions:secrets:set`) for deployed environments and `functions/.secret.local` for the local emulator (all gitignored).

## Stripe Endpoints & Local Webhook Testing

**Production (`/api/*`, live Stripe, `/orders`, `LB-1001`+, bakery email `loubites.ca@gmail.com`):**
- `createCheckoutSession` (`POST /api/create-checkout-session`): Validates cookie cart items against `src/catalog.ts`, allocates multiples of 6 to boxes (`$37.50 CAD` cookies / `$25.00 CAD` brownies), and creates a Stripe Checkout Session (`embedded_page` or `hosted_page`) with `automatic_tax: { enabled: true }` and BC Local Pickup fields.
- `getCheckoutSession` (`GET /api/checkout-session?session_id=...`): Retrieves post-payment confirmation details for the storefront receipt modal.
- `stripeWebhook` (`POST /api/stripe-webhook`): Verifies `stripe-signature` against `req.rawBody`, records paid orders idempotently in Firestore (`/orders/{sessionId}`), and queues kitchen + customer confirmation emails via `src/orderEmails.ts` -> `/mail`.

**Staging (`/api/staging/*`, Stripe sandbox `sk_test_...`, `/orders_staging`, `STG-1001`+, bakery email `kevindclarke@gmail.com`):**
- `createCheckoutSessionStaging` (`POST /api/staging/create-checkout-session`)
- `getCheckoutSessionStaging` (`GET /api/staging/checkout-session?session_id=...`)
- `stripeWebhookStaging` (`POST /api/staging/stripe-webhook`)

### Iterate Safely on Staging Emails

1. **Edit email templates** in [`functions/src/orderEmails.ts`](src/orderEmails.ts) (`buildBakeryOrderEmail`, `buildCustomerOrderEmail`, `renderOrderedItemsHtml`) and compile TypeScript:
   ```bash
   npm --prefix functions run build
   ```
2. **Deploy only Staging Cloud Functions** (leaves live production checkout and `/orders` untouched):
   ```bash
   npm --prefix functions run deploy:staging
   ```
   *(If you also modified `public/` or want to extend the preview expiry, redeploy Hosting staging: `npx -y firebase-tools@latest hosting:channel:deploy staging --expires 30d --project lou-bites --non-interactive`.)*
3. **Place a test order** on [`https://lou-bites--staging-zoqy3irv.web.app/`](https://lou-bites--staging-zoqy3irv.web.app/) (`/` or `/es/`) using Stripe test card `4242 4242 4242 4242`, any future expiry (`MM/YY`), any 3-digit CVC, and a BC postal code (e.g., `V6E 1P2`).
4. **Verify both emails**:
   - Bakery `"New Paid Order"` ticket arrives at **`kevindclarke@gmail.com`** (never `loubites.ca@gmail.com`) with subject prefix `[STAGING]`, Order ID `STG-1001`+, linked Cookie Card thumbnails (`https://lou-bites--staging-zoqy3irv.web.app/#bake-<slug>`), and `Session: cs_test_...` in the footer.
   - Customer confirmation email arrives at the email address entered during Checkout with the `[STAGING]` prefix and matching locale (`en` or `es`).
5. **Promote to production** once verified:
   ```bash
   npm --prefix functions run deploy:prod
   ```
   *(And run `npx -y firebase-tools@latest deploy --only hosting --project lou-bites --non-interactive` if `public/` files changed.)*

Forward test webhooks locally while running the Hosting + Functions emulators (no Java required, pinned to `http://127.0.0.1:5050` to avoid macOS ControlCenter on port `5000`):

```bash
# Terminal 1: Start Hosting + Functions emulators on http://127.0.0.1:5050
npm --prefix functions run emulate

# Terminal 2: Forward Stripe Checkout webhook events to the local emulator
npm --prefix functions run stripe:listen
```

Or run `stripe listen` directly with explicit `--events` and your `STRIPE_API_KEY`:

```bash
STRIPE_API_KEY=<sk_test_...> stripe listen \
  --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed \
  --forward-to http://127.0.0.1:5050/api/stripe-webhook
```

`STRIPE_WEBHOOK_SECRET` in `functions/.secret.local` is configured for local `stripe listen` testing. If you also want the Firestore Emulator locally, install Java (`brew install openjdk`) and run `npm --prefix functions run emulate:full`.

### Rotating Production Stripe Secrets

When rotating `STRIPE_SECRET_KEY` or `STRIPE_WEBHOOK_SECRET` in Google Cloud Secret Manager:

```bash
# 1. Create a new version in Google Cloud Secret Manager (run from repo root)
npx -y firebase-tools@latest functions:secrets:set STRIPE_SECRET_KEY --project lou-bites
npx -y firebase-tools@latest functions:secrets:set STRIPE_WEBHOOK_SECRET --project lou-bites

# 2. Redeploy Cloud Functions so the updated secret version is mounted
npx -y firebase-tools@latest deploy --only functions --project lou-bites --non-interactive

# 3. Clean up old unreferenced secret versions after verifying live Checkout
npx -y firebase-tools@latest functions:secrets:prune --project lou-bites
```

## Local Development & Scripts

### Waitlist Notification Trigger (`onWaitlistCreated`)

`onWaitlistCreated` triggers on `waitlist/{entryId}` creation, escapes user fields via `escapeHtml`, and queues the bakery notification email into `/mail` server-side so `/mail` remains locked to Admin SDK only.

### Tasty-monials JSON & Admin API (`tastemonialsApi`)

`tastemonialsApi` (`GET/POST/PUT/DELETE /api/tastemonials`) stores the storefront's published/draft tasty-monials JSON document in Firestore at `siteContent/tastemonials`. Set the admin passcode in Secret Manager before deploying:

```bash
npx -y firebase-tools@latest functions:secrets:set TASTEMONIALS_ADMIN_PASSCODE --project lou-bites
npm --prefix functions run deploy:prod
```

```bash
# Build TypeScript
npm run build

# Watch mode during development
npm run build:watch

# Deploy staging Cloud Functions only (email / test-checkout iteration)
npm run deploy:staging

# Deploy production Cloud Functions only
npm run deploy:prod

# Deploy all Cloud Functions
npm run deploy
```

