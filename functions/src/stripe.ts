import { onRequest } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { defineSecret } from "firebase-functions/params";
import * as admin from "firebase-admin";
import Stripe = require("stripe");
import { buildOrderAllocation } from "./catalog";
import {
  sanitizeGaClientId,
  sanitizeGaSessionId,
  sendGa4PurchaseEvent,
} from "./analytics";
import {
  buildBakeryOrderEmail,
  buildCustomerOrderEmail,
  CANONICAL_PROD_ORIGIN,
  DEFAULT_STAGING_ORIGIN,
  formatCad,
  formatPickupWindowLabel,
  OrderedEmailItem,
  PICKUP_INSTRUCTIONS_EN,
  PICKUP_INSTRUCTIONS_ES,
  renderOrderedItemsHtml,
  resolveOrderedEmailItems,
} from "./orderEmails";

export { OrderedEmailItem, renderOrderedItemsHtml, resolveOrderedEmailItems };

const stripeSecretKeyParam = defineSecret("STRIPE_SECRET_KEY");
const stripeWebhookSecretParam = defineSecret("STRIPE_WEBHOOK_SECRET");
const gaMeasurementProtocolSecretParam = defineSecret(
  "GA_MEASUREMENT_PROTOCOL_SECRET"
);
const stripeSecretKeyStagingParam = defineSecret("STRIPE_SECRET_KEY_STAGING");
const stripeWebhookSecretStagingParam = defineSecret(
  "STRIPE_WEBHOOK_SECRET_STAGING"
);

const LIVE_PUBLISHABLE_KEY =
  "pk_live_51UfgQ3AyDVWYdFhN23l8vi60TvP7fCHhSWboouvPdqT2Ljb8DfVS4nTU5y8udKLyyjKgZSdzkFH6EhC4ZXcGdtJK00xaTF5SYR";
const SANDBOX_PUBLISHABLE_KEY =
  "pk_test_51UfS5CRPuHEUuWpiOTjkbwkIDNxYWPamIzWZxvrvkhriyKlmh2rLEKwBqNAWRPFWle5HJHdoTSNcfVEweyEltQz000jGF2k5sT";

const PRODUCTION_ORIGINS = new Set([
  "https://loubites.ca",
  "https://www.loubites.ca",
  "https://lou-bites.web.app",
  "https://lou-bites.firebaseapp.com",
]);

const PREVIEW_CHANNEL_ORIGIN_PATTERN =
  /^https:\/\/lou-bites--[a-z0-9-]+\.web\.app$/;

const ALLOWED_ORIGINS = new Set([
  ...PRODUCTION_ORIGINS,
  "http://localhost:5000",
  "http://127.0.0.1:5000",
  "http://localhost:5050",
  "http://127.0.0.1:5050",
]);

const INTEGRATION_IDENTIFIER = "lou-bites-checkout-lbwxqzmk";
const SESSION_ID_PATTERN = /^cs_(test|live)_[A-Za-z0-9]+$/;
const BAKERY_EMAIL = "loubites.ca@gmail.com";
const STAGING_BAKERY_EMAIL = "kevindclarke@gmail.com";
const ORDER_COUNTER_COLLECTION = "counters";
const ORDER_NUMBER_BASE = 1000;

interface EnvStripeConfig {
  envName: "production" | "staging";
  isStaging: boolean;
  secretKeyParam: ReturnType<typeof defineSecret>;
  webhookSecretParam: ReturnType<typeof defineSecret>;
  gaSecretParam?: ReturnType<typeof defineSecret>;
  secretKeyEnvVar: string;
  webhookSecretEnvVar: string;
  ordersCollection: string;
  orderCounterDoc: string;
  orderIdPrefix: string;
  bakeryEmail: string;
  defaultSiteOrigin: string;
}

const PROD_CONFIG: EnvStripeConfig = {
  envName: "production",
  isStaging: false,
  secretKeyParam: stripeSecretKeyParam,
  webhookSecretParam: stripeWebhookSecretParam,
  gaSecretParam: gaMeasurementProtocolSecretParam,
  secretKeyEnvVar: "STRIPE_SECRET_KEY",
  webhookSecretEnvVar: "STRIPE_WEBHOOK_SECRET",
  ordersCollection: "orders",
  orderCounterDoc: "orders",
  orderIdPrefix: "LB",
  bakeryEmail: BAKERY_EMAIL,
  defaultSiteOrigin: CANONICAL_PROD_ORIGIN,
};

const STAGING_CONFIG: EnvStripeConfig = {
  envName: "staging",
  isStaging: true,
  secretKeyParam: stripeSecretKeyStagingParam,
  webhookSecretParam: stripeWebhookSecretStagingParam,
  secretKeyEnvVar: "STRIPE_SECRET_KEY_STAGING",
  webhookSecretEnvVar: "STRIPE_WEBHOOK_SECRET_STAGING",
  ordersCollection: "orders_staging",
  orderCounterDoc: "orders_staging",
  orderIdPrefix: "STG",
  bakeryEmail: STAGING_BAKERY_EMAIL,
  defaultSiteOrigin: DEFAULT_STAGING_ORIGIN,
};

function isTestModeSecret(secretKey: string): boolean {
  return secretKey.startsWith("sk_test_") || secretKey.startsWith("rk_test_");
}

function getStripeSecretKey(config: EnvStripeConfig): string {
  return (
    process.env[config.secretKeyEnvVar] ||
    config.secretKeyParam.value() ||
    ""
  ).trim();
}

function getStripeClient(config: EnvStripeConfig): Stripe {
  const key = getStripeSecretKey(config);
  if (!key) {
    throw new Error(`${config.secretKeyEnvVar} is not configured.`);
  }
  if (config.isStaging && !isTestModeSecret(key)) {
    throw new Error(
      `Staging requires a Stripe test-mode key in ${config.secretKeyEnvVar}.`
    );
  }
  return new Stripe(key);
}

function getWebhookSecret(config: EnvStripeConfig): string {
  return (
    process.env[config.webhookSecretEnvVar] ||
    config.webhookSecretParam.value() ||
    ""
  ).trim();
}

function getGaMeasurementProtocolSecret(config: EnvStripeConfig): string {
  if (config.isStaging) return "";
  try {
    return (
      process.env.GA_MEASUREMENT_PROTOCOL_SECRET ||
      config.gaSecretParam?.value() ||
      ""
    ).trim();
  } catch {
    return (process.env.GA_MEASUREMENT_PROTOCOL_SECRET || "").trim();
  }
}

function isHostedOrigin(origin: string): boolean {
  return (
    PRODUCTION_ORIGINS.has(origin) ||
    PREVIEW_CHANNEL_ORIGIN_PATTERN.test(origin)
  );
}

function isAllowedOrigin(origin: string): boolean {
  if (
    ALLOWED_ORIGINS.has(origin) ||
    PREVIEW_CHANNEL_ORIGIN_PATTERN.test(origin)
  ) {
    return true;
  }
  if (process.env.FUNCTIONS_EMULATOR === "true") {
    try {
      const parsed = new URL(origin);
      return (
        parsed.protocol === "http:" &&
        (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
      );
    } catch {
      return false;
    }
  }
  return false;
}

function resolveSafeOrigin(
  req: { headers: Record<string, unknown> },
  fallbackOrigin = CANONICAL_PROD_ORIGIN
): string {
  const rawOrigin =
    typeof req.headers.origin === "string" ? req.headers.origin : "";
  if (rawOrigin && isAllowedOrigin(rawOrigin)) {
    return rawOrigin;
  }

  const rawReferer =
    typeof req.headers.referer === "string" ? req.headers.referer : "";
  if (rawReferer) {
    try {
      const parsed = new URL(rawReferer);
      if (isAllowedOrigin(parsed.origin)) {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed Referer header and use canonical domain.
    }
  }

  return fallbackOrigin;
}

function resolveSiteOriginFromSession(
  session: Stripe.Checkout.Session,
  config: EnvStripeConfig
): string {
  const metaOrigin =
    typeof session.metadata?.site_origin === "string"
      ? session.metadata.site_origin.trim()
      : "";
  if (metaOrigin && isAllowedOrigin(metaOrigin)) {
    return metaOrigin;
  }
  return config.defaultSiteOrigin;
}

function formatCustomerAddressSummary(
  address: Stripe.Address | null | undefined
): string | null {
  if (!address) return null;
  const parts = [
    address.line1,
    address.line2,
    address.city,
    address.state,
    address.postal_code,
    address.country,
  ]
    .map((p) => (typeof p === "string" ? p.trim() : ""))
    .filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : null;
}

function truncate(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, Math.max(0, maxLen - 1))}…`;
}

function extractCustomFieldValue(
  session: Stripe.Checkout.Session,
  key: string
): string | null {
  const field = session.custom_fields?.find(
    (f: Stripe.Checkout.Session.CustomField) => f.key === key
  );
  if (!field) return null;
  if (field.type === "dropdown" && field.dropdown?.value) {
    return field.dropdown.value;
  }
  if (field.type === "text" && field.text?.value) {
    return field.text.value;
  }
  if (field.type === "numeric" && field.numeric?.value) {
    return field.numeric.value;
  }
  return null;
}

function formatFallbackOrderId(
  config: EnvStripeConfig,
  sessionId: string
): string {
  return `${config.orderIdPrefix}-${sessionId.slice(-6).toUpperCase()}`;
}

function isFirestoreUnavailableInEmulator(): boolean {
  return (
    process.env.FUNCTIONS_EMULATOR === "true" &&
    !process.env.FIRESTORE_EMULATOR_HOST
  );
}

async function resolveInitialOrderCounterBase(
  db: admin.firestore.Firestore,
  config: EnvStripeConfig
): Promise<number> {
  const counterRef = db
    .collection(ORDER_COUNTER_COLLECTION)
    .doc(config.orderCounterDoc);
  const counterSnap = await counterRef.get();
  if (
    counterSnap.exists &&
    typeof counterSnap.data()?.lastOrderNumber === "number"
  ) {
    return counterSnap.data()!.lastOrderNumber as number;
  }
  try {
    const existingPaidSnap = await db
      .collection(config.ordersCollection)
      .where("fulfilled", "==", true)
      .count()
      .get();
    return ORDER_NUMBER_BASE + (existingPaidSnap.data().count || 0);
  } catch {
    return ORDER_NUMBER_BASE;
  }
}

async function ensureOrderIdForPaidSession(
  db: admin.firestore.Firestore,
  config: EnvStripeConfig,
  sessionId: string
): Promise<string> {
  const orderRef = db.collection(config.ordersCollection).doc(sessionId);
  const existingSnap = await orderRef.get();
  const existingOrderId = existingSnap.data()?.orderId;
  if (typeof existingOrderId === "string" && existingOrderId.length > 0) {
    return existingOrderId;
  }

  const fallbackBase = await resolveInitialOrderCounterBase(db, config);
  const counterRef = db
    .collection(ORDER_COUNTER_COLLECTION)
    .doc(config.orderCounterDoc);

  return db.runTransaction(async (tx) => {
    const [orderDoc, counterDoc] = await Promise.all([
      tx.get(orderRef),
      tx.get(counterRef),
    ]);
    const currentOrderId = orderDoc.data()?.orderId;
    if (typeof currentOrderId === "string" && currentOrderId.length > 0) {
      return currentOrderId;
    }

    const prevNumber =
      counterDoc.exists &&
      typeof counterDoc.data()?.lastOrderNumber === "number"
        ? (counterDoc.data()!.lastOrderNumber as number)
        : fallbackBase;
    const nextNumber = prevNumber + 1;
    const newOrderId = `${config.orderIdPrefix}-${nextNumber}`;

    tx.set(
      counterRef,
      {
        lastOrderNumber: nextNumber,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    tx.set(
      orderRef,
      {
        sessionId,
        environment: config.envName,
        isStaging: config.isStaging,
        orderNumber: nextNumber,
        orderId: newOrderId,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    return newOrderId;
  });
}

function createCheckoutSessionHandler(config: EnvStripeConfig) {
  return onRequest(
    {
      region: "us-central1",
      cpu: "gcf_gen1",
      timeoutSeconds: 30,
      maxInstances: 10,
      secrets: [config.secretKeyParam],
    },
    async (req, res) => {
      if (req.method !== "POST") {
        res.status(405).json({ error: "Method not allowed" });
        return;
      }

      try {
        const body =
          req.body && typeof req.body === "object"
            ? (req.body as Record<string, unknown>)
            : {};
        const locale = body.locale === "es" ? "es" : "en";
        const requestedUiMode =
          body.uiMode === "hosted" ? "hosted" : "embedded";

        const origin = resolveSafeOrigin(req, config.defaultSiteOrigin);
        const secretKey = getStripeSecretKey(config);
        const isTestKey = isTestModeSecret(secretKey);

        if (config.isStaging) {
          if (PRODUCTION_ORIGINS.has(origin)) {
            res.status(403).json({
              error: "Staging endpoint cannot be called from production hosts.",
            });
            return;
          }
          if (!secretKey || !isTestKey) {
            logger.error(
              `[${config.envName}] ${config.secretKeyEnvVar} is missing or not a test-mode Stripe key.`
            );
            res.status(500).json({
              error: "Staging Stripe test credentials are not configured.",
            });
            return;
          }
        } else if (isHostedOrigin(origin) && (!secretKey || isTestKey)) {
          logger.warn(
            "Production checkout requested while STRIPE_SECRET_KEY is missing or in test mode"
          );
          res.status(503).json({
            error:
              locale === "es"
                ? "¡El pago en línea abrirá muy pronto! Mientras activamos nuestra pasarela en vivo, únete a la lista VIP abajo para recibir aviso."
                : "Online checkout is opening shortly! While we finalize live payment activation, please join our Batch #01 VIP waitlist below.",
          });
          return;
        }

        const useInlinePriceData = !secretKey.includes("RPuHEUuWpi");
        const publishableKey = isTestKey
          ? SANDBOX_PUBLISHABLE_KEY
          : LIVE_PUBLISHABLE_KEY;

        const allocation = buildOrderAllocation(body.items, {
          useInlinePriceData,
          locale,
        });
        const basePath = locale === "es" ? "/es/" : "/";

        const compactFlavors = allocation.normalizedItems.map((i) => ({
          s: i.slug,
          q: i.quantity,
        }));

        const gaClientId = !config.isStaging
          ? sanitizeGaClientId(body.gaClientId)
          : null;
        const gaSessionId = !config.isStaging
          ? sanitizeGaSessionId(body.gaSessionId)
          : null;

        const metadata: Record<string, string> = {
          environment: config.envName,
          site_origin: origin,
          fulfillment: "local_pickup_vancouver",
          locale,
          total_cookies: String(allocation.totalCookies),
          boxes_count: String(allocation.boxesCount),
          singles_count: String(allocation.singlesCount),
          flavors_summary: truncate(allocation.flavorsSummaryEn, 500),
          flavors_json: truncate(JSON.stringify(compactFlavors), 500),
          ...(gaClientId ? { ga_client_id: gaClientId } : {}),
          ...(gaSessionId ? { ga_session_id: gaSessionId } : {}),
        };

        const holidayActive = Date.now() < Date.parse("2027-01-19T20:00:00Z");
        const holidayNoticeEn =
          "We are taking a well-earned break over the holidays! Orders placed between now and Tuesday, January 19th (noon) will be baked fresh and ready for pickup on Saturday, January 23, 2027. Happy New Year! Pickup at LOUBites, 1150 Burnaby Street, Vancouver BC V6E 1P2 — you will receive an email to arrange a convenient time.";
        const holidayNoticeEs =
          "¡Nos tomamos un merecido descanso durante las fiestas! Los pedidos realizados desde ahora hasta el martes 19 de enero (mediodía) se hornearán frescos y estarán listos para recoger el sábado 23 de enero de 2027. ¡Feliz Año Nuevo! Recolección en LOUBites, 1150 Burnaby Street, Vancouver BC V6E 1P2 — recibirás un correo para coordinar un horario.";

        const customSubmitMessage =
          locale === "es"
            ? truncate(
                holidayActive
                  ? holidayNoticeEs
                  : `Instrucciones de Recolección: ${PICKUP_INSTRUCTIONS_ES}`,
                500
              )
            : truncate(
                holidayActive
                  ? holidayNoticeEn
                  : `Pickup Instructions: ${PICKUP_INSTRUCTIONS_EN}`,
                500
              );

        const commonParams: Stripe.Checkout.SessionCreateParams = {
          mode: "payment",
          line_items: allocation.lineItems,
          automatic_tax: { enabled: true },
          customer_creation: "always",
          phone_number_collection: { enabled: true },
          allow_promotion_codes: true,
          locale: locale === "es" ? "es-419" : "en",
          integration_identifier: INTEGRATION_IDENTIFIER,
          custom_fields: [
            {
              key: "pickupNotes",
              label: {
                type: "custom",
                custom:
                  locale === "es"
                    ? "Notas de recolección o mensaje de regalo (opcional)"
                    : "Pickup or Gift Notes (optional)",
              },
              type: "text",
              optional: true,
              text: { maximum_length: 200 },
            },
          ],
          custom_text: {
            submit: { message: customSubmitMessage },
          },
          metadata,
          payment_intent_data: {
            description: truncate(
              `${config.isStaging ? "[STAGING] " : ""}LOUBites Vancouver Pickup (${allocation.totalCookies} items): ${allocation.flavorsSummaryEn}`,
              350
            ),
            metadata,
          },
        };

        const stripe = getStripeClient(config);

        if (requestedUiMode === "hosted") {
          const session = await stripe.checkout.sessions.create({
            ...commonParams,
            ui_mode: "hosted_page",
            success_url: `${origin}${basePath}?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}${basePath}#signature-collection`,
          });

          res.status(200).json({
            sessionId: session.id,
            url: session.url,
            publishableKey,
            environment: config.envName,
            allocation: {
              totalCookies: allocation.totalCookies,
              boxesCount: allocation.boxesCount,
              singlesCount: allocation.singlesCount,
              subtotalCents: allocation.subtotalCents,
            },
          });
          return;
        }

        const session = await stripe.checkout.sessions.create({
          ...commonParams,
          ui_mode: "embedded_page",
          return_url: `${origin}${basePath}?session_id={CHECKOUT_SESSION_ID}`,
        });

        res.setHeader("Cache-Control", "no-store");
        res.status(200).json({
          sessionId: session.id,
          clientSecret: session.client_secret,
          publishableKey,
          environment: config.envName,
          allocation: {
            totalCookies: allocation.totalCookies,
            boxesCount: allocation.boxesCount,
            singlesCount: allocation.singlesCount,
            subtotalCents: allocation.subtotalCents,
          },
        });
      } catch (error: unknown) {
        const message =
          error instanceof Error ? error.message : "Unable to start checkout.";
        logger.error(
          `[${config.envName}] createCheckoutSession failed`,
          error
        );
        const status =
          message.includes("Cart") ||
          message.includes("Unknown") ||
          message.includes("Invalid") ||
          message.includes("Maximum")
            ? 400
            : 500;
        res.status(status).json({ error: message });
      }
    }
  );
}

function getCheckoutSessionHandler(config: EnvStripeConfig) {
  return onRequest(
    {
      region: "us-central1",
      cpu: "gcf_gen1",
      timeoutSeconds: 20,
      maxInstances: 10,
      secrets: [config.secretKeyParam],
    },
    async (req, res) => {
      if (req.method !== "GET") {
        res.status(405).json({ error: "Method not allowed" });
        return;
      }

      const sessionId =
        typeof req.query.session_id === "string"
          ? req.query.session_id.trim()
          : "";
      if (!SESSION_ID_PATTERN.test(sessionId)) {
        res.status(400).json({ error: "Invalid session_id parameter." });
        return;
      }
      if (config.isStaging && !sessionId.startsWith("cs_test_")) {
        res.status(400).json({ error: "Invalid staging session_id parameter." });
        return;
      }

      try {
        const stripe = getStripeClient(config);
        const session = await stripe.checkout.sessions.retrieve(sessionId, {
          expand: ["total_details.breakdown"],
        });

        const locale = session.metadata?.locale === "es" ? "es" : "en";
        const pickupWindowRaw = extractCustomFieldValue(
          session,
          "pickupWindow"
        );

        let orderId: string | null = null;
        if (isFirestoreUnavailableInEmulator()) {
          orderId =
            session.payment_status === "paid"
              ? formatFallbackOrderId(config, session.id)
              : null;
        } else if (session.payment_status === "paid") {
          orderId = await ensureOrderIdForPaidSession(
            admin.firestore(),
            config,
            session.id
          );
        } else {
          const orderDoc = await admin
            .firestore()
            .collection(config.ordersCollection)
            .doc(session.id)
            .get();
          const existingOrderId = orderDoc.data()?.orderId;
          orderId =
            typeof existingOrderId === "string" && existingOrderId.length > 0
              ? existingOrderId
              : null;
        }

        const firstNameOnly =
          (session.customer_details?.name || "").trim().split(/\s+/)[0] ||
          null;

        res.setHeader("Cache-Control", "no-store");
        res.status(200).json({
          id: session.id,
          orderId,
          environment: config.envName,
          status: session.status,
          paymentStatus: session.payment_status,
          amountSubtotal: session.amount_subtotal,
          amountTax: session.total_details?.amount_tax ?? 0,
          amountDiscount: session.total_details?.amount_discount ?? 0,
          amountTotal: session.amount_total,
          currency: session.currency || "cad",
          customerName: firstNameOnly,
          flavorsSummary: session.metadata?.flavors_summary || null,
          totalCookies: Number(session.metadata?.total_cookies || 0),
          pickupWindow: formatPickupWindowLabel(pickupWindowRaw, locale),
        });
      } catch (error: unknown) {
        logger.error(
          `[${config.envName}] getCheckoutSession failed for ${sessionId}`,
          error
        );
        res.status(404).json({ error: "Checkout session not found." });
      }
    }
  );
}

function stripeWebhookHandler(config: EnvStripeConfig) {
  return onRequest(
    {
      region: "us-central1",
      cpu: "gcf_gen1",
      timeoutSeconds: 30,
      maxInstances: 10,
      secrets: [
        config.secretKeyParam,
        config.webhookSecretParam,
        ...(config.gaSecretParam ? [config.gaSecretParam] : []),
      ],
    },
    async (req, res) => {
      if (req.method !== "POST") {
        res.status(405).send("Method Not Allowed");
        return;
      }

      const webhookSecret = getWebhookSecret(config);
      if (!webhookSecret) {
        logger.error(`${config.webhookSecretEnvVar} is not configured.`);
        res.status(500).send("Webhook signing secret not configured.");
        return;
      }

      const signature = req.headers["stripe-signature"];
      if (typeof signature !== "string" || !signature) {
        res.status(400).send("Missing stripe-signature header.");
        return;
      }

      let event: Stripe.Event;
      try {
        const stripe = getStripeClient(config);
        event = stripe.webhooks.constructEvent(
          req.rawBody,
          signature,
          webhookSecret
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Invalid signature";
        logger.warn(
          `[${config.envName}] Webhook signature verification failed:`,
          msg
        );
        res.status(400).send(`Webhook Error: ${msg}`);
        return;
      }

      if (config.isStaging && event.livemode) {
        logger.error(
          `[${config.envName}] Rejecting livemode event ${event.id} on staging webhook.`
        );
        res.status(400).send("Staging webhook rejects live-mode events.");
        return;
      }

      try {
        if (
          event.type === "checkout.session.completed" ||
          event.type === "checkout.session.async_payment_succeeded"
        ) {
          const session = event.data.object as Stripe.Checkout.Session;
          if (session.payment_status === "unpaid") {
            logger.info(
              `[${config.envName}] Checkout session ${session.id} completed with payment_status=unpaid; awaiting async payment.`
            );
            res.status(200).json({ received: true, awaitingPayment: true });
            return;
          }

          await fulfillPaidCheckoutSession(session, event.type, config);
        } else if (event.type === "checkout.session.async_payment_failed") {
          const session = event.data.object as Stripe.Checkout.Session;
          logger.warn(
            `[${config.envName}] Async payment failed for Checkout Session ${session.id}`
          );
          if (isFirestoreUnavailableInEmulator()) {
            logger.info(
              `Emulator running without Firestore; skipping /${config.ordersCollection} write for failed session ${session.id}.`
            );
          } else {
            await admin
              .firestore()
              .collection(config.ordersCollection)
              .doc(session.id)
              .set(
                {
                  sessionId: session.id,
                  environment: config.envName,
                  isStaging: config.isStaging,
                  paymentStatus: session.payment_status,
                  status: "payment_failed",
                  updatedAt: admin.firestore.FieldValue.serverTimestamp(),
                },
                { merge: true }
              );
          }
        }

        res.status(200).json({ received: true });
      } catch (error: unknown) {
        logger.error(
          `[${config.envName}] Error handling webhook event ${event.id}:`,
          error
        );
        res.status(500).send("Webhook handler failed.");
      }
    }
  );
}

async function fulfillPaidCheckoutSession(
  session: Stripe.Checkout.Session,
  eventType: string,
  config: EnvStripeConfig
): Promise<void> {
  const db = admin.firestore();
  const orderRef = db.collection(config.ordersCollection).doc(session.id);

  const locale = session.metadata?.locale === "es" ? "es" : "en";
  const customerEmail = session.customer_details?.email || null;
  const customerName = session.customer_details?.name || "Cookie Lover";
  const customerPhone = session.customer_details?.phone || null;
  const flavorsSummary = session.metadata?.flavors_summary || "Signature Cookies";
  const pickupWindowRaw = extractCustomFieldValue(session, "pickupWindow");
  const pickupWindow = formatPickupWindowLabel(pickupWindowRaw, locale);
  const pickupNotes = extractCustomFieldValue(session, "pickupNotes");
  const subtotal = formatCad(session.amount_subtotal);
  const tax = formatCad(session.total_details?.amount_tax ?? 0);
  const total = formatCad(session.amount_total);
  const siteOrigin = resolveSiteOriginFromSession(session, config);

  if (isFirestoreUnavailableInEmulator()) {
    logger.info(
      `[Local Emulator without Firestore] [${config.envName}] Fulfilled Checkout Session ${session.id} (${eventType})`,
      {
        orderId: formatFallbackOrderId(config, session.id),
        customerName,
        customerEmail,
        pickupWindow,
        flavorsSummary,
        subtotal,
        tax,
        total,
      }
    );
    return;
  }

  const fallbackBase = await resolveInitialOrderCounterBase(db, config);
  const counterRef = db
    .collection(ORDER_COUNTER_COLLECTION)
    .doc(config.orderCounterDoc);

  // Atomically assign Order ID and claim fulfillment so duplicate webhook retries never resend emails.
  const { shouldFulfill, orderId } = await db.runTransaction(async (tx) => {
    const [existing, counterDoc] = await Promise.all([
      tx.get(orderRef),
      tx.get(counterRef),
    ]);
    if (existing.exists && existing.data()?.fulfilled === true) {
      return {
        shouldFulfill: false,
        orderId: String(
          existing.data()?.orderId || formatFallbackOrderId(config, session.id)
        ),
      };
    }

    const existingOrderId = existing.data()?.orderId;
    const existingOrderNumber = existing.data()?.orderNumber;
    let assignedOrderId: string;
    let assignedOrderNumber: number | null =
      typeof existingOrderNumber === "number" ? existingOrderNumber : null;

    if (typeof existingOrderId === "string" && existingOrderId.length > 0) {
      assignedOrderId = existingOrderId;
    } else {
      const prevNumber =
        counterDoc.exists &&
        typeof counterDoc.data()?.lastOrderNumber === "number"
          ? (counterDoc.data()!.lastOrderNumber as number)
          : fallbackBase;
      const nextNumber = prevNumber + 1;
      assignedOrderNumber = nextNumber;
      assignedOrderId = `${config.orderIdPrefix}-${nextNumber}`;
      tx.set(
        counterRef,
        {
          lastOrderNumber: nextNumber,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }

    tx.set(
      orderRef,
      {
        orderId: assignedOrderId,
        orderNumber: assignedOrderNumber,
        environment: config.envName,
        isStaging: config.isStaging,
        sessionId: session.id,
        paymentIntentId:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : null,
        customerId:
          typeof session.customer === "string" ? session.customer : null,
        customerEmail,
        customerName,
        customerPhone,
        billingAddress: session.customer_details?.address || null,
        fulfillment: "local_pickup_vancouver",
        pickupWindow,
        pickupNotes,
        flavorsSummary,
        flavorsJson: session.metadata?.flavors_json || null,
        totalCookies: Number(session.metadata?.total_cookies || 0),
        boxesCount: Number(session.metadata?.boxes_count || 0),
        singlesCount: Number(session.metadata?.singles_count || 0),
        amountSubtotalCents: session.amount_subtotal ?? 0,
        amountTaxCents: session.total_details?.amount_tax ?? 0,
        amountDiscountCents: session.total_details?.amount_discount ?? 0,
        amountTotalCents: session.amount_total ?? 0,
        currency: session.currency || "cad",
        paymentStatus: session.payment_status,
        locale,
        eventType,
        fulfilled: true,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    return { shouldFulfill: true, orderId: assignedOrderId };
  });

  if (!shouldFulfill) {
    logger.info(
      `[${config.envName}] Order ${orderId} (${session.id}) already fulfilled; skipping duplicate.`
    );
    return;
  }

  if (typeof session.payment_intent === "string") {
    try {
      const stripe = getStripeClient(config);
      await stripe.paymentIntents.update(session.payment_intent, {
        metadata: {
          ...(session.metadata || {}),
          order_id: orderId,
        },
      });
    } catch (piErr) {
      logger.debug("Skipping PaymentIntent order_id metadata update:", piErr);
    }
  }

  const orderedItems = resolveOrderedEmailItems(session, siteOrigin);
  const mailCollection = db.collection("mail");

  // 1. Kitchen Prep Ticket (routes to kevindclarke@gmail.com in staging, loubites.ca@gmail.com in prod)
  await mailCollection.add({
    ...buildBakeryOrderEmail({
      orderId,
      sessionId: session.id,
      customerName,
      customerEmail,
      customerPhone,
      postalOrAddress: formatCustomerAddressSummary(
        session.customer_details?.address
      ),
      pickupWindow,
      pickupNotes,
      flavorsSummary,
      subtotal,
      tax,
      total,
      orderedItems,
      bakeryEmail: config.bakeryEmail,
      siteOrigin,
      isStaging: config.isStaging,
    }),
    environment: config.envName,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  // 2. Customer Pickup Receipt
  if (customerEmail) {
    await mailCollection.add({
      ...buildCustomerOrderEmail({
        orderId,
        locale,
        customerName,
        customerEmail,
        pickupWindow,
        pickupNotes,
        flavorsSummary,
        subtotal,
        tax,
        total,
        orderedItems,
        replyToEmail: config.bakeryEmail,
        isStaging: config.isStaging,
      }),
      environment: config.envName,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  if (!config.isStaging) {
    if (!session.livemode) {
      logger.debug(
        `[${config.envName}] Skipping GA4 purchase event for test-mode session ${session.id} (${orderId}).`
      );
    } else {
      try {
        const gaResult = await sendGa4PurchaseEvent({
          orderId,
          session,
          apiSecret: getGaMeasurementProtocolSecret(config),
        });
        if (gaResult.sent) {
          logger.info(
            `[${config.envName}] Sent GA4 purchase conversion for ${orderId} (${session.id}).`
          );
        }
      } catch (gaErr) {
        logger.warn(
          `[${config.envName}] Failed to send GA4 purchase event for ${orderId} (${session.id}):`,
          gaErr
        );
      }
    }
  }
}

export const createCheckoutSession = createCheckoutSessionHandler(PROD_CONFIG);
export const getCheckoutSession = getCheckoutSessionHandler(PROD_CONFIG);
export const stripeWebhook = stripeWebhookHandler(PROD_CONFIG);

export const createCheckoutSessionStaging =
  createCheckoutSessionHandler(STAGING_CONFIG);
export const getCheckoutSessionStaging =
  getCheckoutSessionHandler(STAGING_CONFIG);
export const stripeWebhookStaging = stripeWebhookHandler(STAGING_CONFIG);
