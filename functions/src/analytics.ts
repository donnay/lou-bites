import * as logger from "firebase-functions/logger";
import Stripe = require("stripe");
import { COOKIE_CATALOG } from "./catalog";

export const GA4_MEASUREMENT_ID = "G-11WRTS57QT";
const GA4_COLLECT_URL = "https://www.google-analytics.com/mp/collect";
const GA4_DEBUG_COLLECT_URL =
  "https://www.google-analytics.com/debug/mp/collect";
const GA_CLIENT_ID_PATTERN = /^\d{1,20}\.\d{1,20}$/;
const GA_SESSION_ID_PATTERN = /^\d{1,20}$/;

export interface Ga4PurchaseItem {
  item_id: string;
  item_name: string;
  item_brand: string;
  item_category: string;
  price: number;
  quantity: number;
}

export interface Ga4PurchasePayload {
  client_id: string;
  non_personalized_ads: boolean;
  events: [
    {
      name: "purchase";
      params: {
        transaction_id: string;
        value: number;
        tax: number;
        currency: "CAD";
        engagement_time_msec: number;
        session_id?: number;
        discount?: number;
        items?: Ga4PurchaseItem[];
      };
    },
  ];
}

export interface SendGa4PurchaseParams {
  orderId: string;
  session: Stripe.Checkout.Session;
  apiSecret: string;
  measurementId?: string;
  endpointBaseUrl?: string;
  debug?: boolean;
}

function centsToCadDollars(cents: number | null | undefined): number {
  const safeCents = typeof cents === "number" && Number.isFinite(cents) ? cents : 0;
  return Number((safeCents / 100).toFixed(2));
}

export function sanitizeGaClientId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return GA_CLIENT_ID_PATTERN.test(trimmed) ? trimmed : null;
}

export function sanitizeGaSessionId(raw: unknown): string | null {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return String(Math.trunc(raw));
  }
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return GA_SESSION_ID_PATTERN.test(trimmed) ? trimmed : null;
}

function resolveGaItems(session: Stripe.Checkout.Session): Ga4PurchaseItem[] {
  const rawJson = session.metadata?.flavors_json;
  if (typeof rawJson === "string" && rawJson.trim()) {
    try {
      const parsed = JSON.parse(rawJson) as Array<{ s?: unknown; q?: unknown }>;
      if (Array.isArray(parsed)) {
        const items: Ga4PurchaseItem[] = [];
        for (const entry of parsed) {
          if (typeof entry?.s !== "string" || typeof entry?.q !== "number") {
            continue;
          }
          const cat = COOKIE_CATALOG[entry.s];
          if (!cat || !Number.isFinite(entry.q) || entry.q < 1) continue;
          items.push({
            item_id: cat.slug,
            item_name: cat.nameEn,
            item_brand: "LOUBites",
            item_category: cat.bundleGroup,
            price: centsToCadDollars(cat.unitAmountCents),
            quantity: Math.trunc(entry.q),
          });
        }
        if (items.length > 0) return items;
      }
    } catch {
      // Ignore malformed flavors_json metadata.
    }
  }
  return [];
}

/**
 * Builds a GA4 Measurement Protocol `purchase` payload matching Stripe's confirmed
 * Checkout Session amounts (CAD) and preserving browser attribution when available.
 */
export function buildGa4PurchasePayload(
  orderId: string,
  session: Stripe.Checkout.Session
): Ga4PurchasePayload {
  const metaClientId = sanitizeGaClientId(session.metadata?.ga_client_id);
  const metaSessionId = sanitizeGaSessionId(session.metadata?.ga_session_id);

  // Fallback synthetic client_id keeps server-side conversion totals complete even if
  // the browser blocked gtag cookies.
  const clientId =
    metaClientId || `stripe.${session.id.replace(/[^A-Za-z0-9]/g, "").slice(-16)}`;

  const discountCents = session.total_details?.amount_discount ?? 0;
  const items = resolveGaItems(session);

  const eventParams: Ga4PurchasePayload["events"][0]["params"] = {
    transaction_id: orderId,
    value: centsToCadDollars(session.amount_total),
    tax: centsToCadDollars(session.total_details?.amount_tax ?? 0),
    currency: "CAD",
    engagement_time_msec: 100,
    ...(metaSessionId ? { session_id: Number(metaSessionId) } : {}),
    ...(discountCents > 0 ? { discount: centsToCadDollars(discountCents) } : {}),
    ...(items.length > 0 ? { items } : {}),
  };

  return {
    client_id: clientId,
    non_personalized_ads: false,
    events: [
      {
        name: "purchase",
        params: eventParams,
      },
    ],
  };
}

/**
 * Sends a server-side GA4 `purchase` event via the GA4 Measurement Protocol.
 */
export async function sendGa4PurchaseEvent(
  params: SendGa4PurchaseParams
): Promise<{ sent: boolean; status?: number; validationMessages?: unknown[] }> {
  const apiSecret = params.apiSecret.trim();
  if (!apiSecret) {
    logger.warn(
      `GA_MEASUREMENT_PROTOCOL_SECRET is not configured; skipping GA4 purchase event for ${params.orderId}.`
    );
    return { sent: false };
  }

  const measurementId = params.measurementId || GA4_MEASUREMENT_ID;
  const baseUrl =
    params.endpointBaseUrl ||
    (params.debug ? GA4_DEBUG_COLLECT_URL : GA4_COLLECT_URL);
  const url = `${baseUrl}?measurement_id=${encodeURIComponent(
    measurementId
  )}&api_secret=${encodeURIComponent(apiSecret)}`;

  const payload = buildGa4PurchasePayload(params.orderId, params.session);

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    throw new Error(
      `GA4 Measurement Protocol returned HTTP ${response.status}: ${bodyText}`
    );
  }

  if (params.debug) {
    const json = (await response.json().catch(() => ({}))) as {
      validationMessages?: unknown[];
    };
    return {
      sent: true,
      status: response.status,
      validationMessages: json.validationMessages || [],
    };
  }

  return { sent: true, status: response.status };
}
