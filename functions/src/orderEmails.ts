import Stripe = require("stripe");
import { COOKIE_CATALOG } from "./catalog";
import { buildShippingLabelPdf } from "./shippingLabelPdf";

export const CANONICAL_PROD_ORIGIN = "https://loubites.ca";
export const DEFAULT_STAGING_ORIGIN =
  "https://lou-bites--staging-zoqy3irv.web.app";
export const LOGO_IMAGE_URL =
  "https://loubites.ca/images/logo-brown-trimmed.png?v=20261201";

export const PICKUP_INSTRUCTIONS_EN =
  "If order is made before noon on Tuesday, then the order will be freshly baked and ready for pickup the Saturday. Orders received after this will be ready for the Saturday following. Orders can be picked up at LOUBites, 1150 Burnaby Street, Vancouver BC V6E 1P2. You will receive an email to arrange a convenient time.";

export const PICKUP_INSTRUCTIONS_ES =
  "Si el pedido se realiza antes del mediodía del martes, se horneará fresco y estará listo para recoger el sábado. Los pedidos recibidos después de esa hora estarán listos para el sábado siguiente. Los pedidos se pueden recoger en LOUBites, 1150 Burnaby Street, Vancouver BC V6E 1P2. Recibirás un correo electrónico para coordinar un horario conveniente.";

export interface OrderedEmailItem {
  slug: string;
  nameEn: string;
  nameEs: string;
  quantity: number;
  imageUrl: string;
  cardUrlEn: string;
  cardUrlEs: string;
}

export interface OrderEmailAttachment {
  filename: string;
  content: string;
  encoding: "base64";
  contentType: string;
}

export interface OrderEmailMessage {
  to: string;
  replyTo: string;
  message: {
    subject: string;
    text: string;
    html: string;
    attachments?: OrderEmailAttachment[];
  };
}

export interface BakeryOrderEmailParams {
  orderId: string;
  sessionId: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  postalOrAddress?: string | null;
  pickupWindow: string;
  pickupNotes: string | null;
  flavorsSummary: string;
  subtotal: string;
  tax: string;
  total: string;
  orderedItems: OrderedEmailItem[];
  bakeryEmail: string;
  siteOrigin?: string;
  orderDate?: string;
  isStaging: boolean;
}

export interface CustomerOrderEmailParams {
  orderId: string;
  locale: "en" | "es";
  customerName: string;
  customerEmail: string;
  pickupWindow: string;
  pickupNotes: string | null;
  flavorsSummary: string;
  subtotal: string;
  tax: string;
  total: string;
  orderedItems: OrderedEmailItem[];
  replyToEmail: string;
  isStaging: boolean;
}

export function formatCad(cents: number | null | undefined): string {
  const amount = (typeof cents === "number" ? cents : 0) / 100;
  return `$${amount.toFixed(2)} CAD`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatPickupWindowLabel(
  value: string | null,
  locale: string
): string {
  const labels: Record<string, { en: string; es: string }> = {
    nextMarket: {
      en: PICKUP_INSTRUCTIONS_EN,
      es: PICKUP_INSTRUCTIONS_ES,
    },
    satMorning: {
      en: "Saturday 10:00 AM - 2:00 PM (LOUBites Pickup — 1150 Burnaby Street, Vancouver BC)",
      es: "Sábado 10:00 AM - 2:00 PM (Recolección en LOUBites — 1150 Burnaby Street, Vancouver BC)",
    },
    satAfternoon: {
      en: "Saturday 2:00 PM - 6:00 PM (LOUBites Pickup — 1150 Burnaby Street, Vancouver BC)",
      es: "Sábado 2:00 PM - 6:00 PM (Recolección en LOUBites — 1150 Burnaby Street, Vancouver BC)",
    },
    sunAfternoon: {
      en: "Sunday 11:00 AM - 3:00 PM (LOUBites Pickup — 1150 Burnaby Street, Vancouver BC)",
      es: "Domingo 11:00 AM - 3:00 PM (Recolección en LOUBites — 1150 Burnaby Street, Vancouver BC)",
    },
  };
  if (!value) {
    return locale === "es" ? PICKUP_INSTRUCTIONS_ES : PICKUP_INSTRUCTIONS_EN;
  }
  const entry = labels[value];
  if (!entry) return value;
  return locale === "es" ? entry.es : entry.en;
}

/**
 * Resolves ordered bakery items (with PNG image URLs and storefront Cookie Card anchors)
 * from Stripe session metadata, falling back to parsing flavors_summary if flavors_json is absent.
 */
export function resolveOrderedEmailItems(
  session: Pick<Stripe.Checkout.Session, "metadata">,
  siteOrigin = CANONICAL_PROD_ORIGIN
): OrderedEmailItem[] {
  const cleanOrigin = siteOrigin.replace(/\/+$/, "") || CANONICAL_PROD_ORIGIN;

  const mapSlugToEmailItem = (
    slug: string,
    quantity: number
  ): OrderedEmailItem | null => {
    const cat = COOKIE_CATALOG[slug];
    if (!cat || !Number.isFinite(quantity) || quantity < 1) return null;
    return {
      slug: cat.slug,
      nameEn: cat.nameEn,
      nameEs: cat.nameEs,
      quantity,
      imageUrl: cat.imageUrl,
      cardUrlEn: `${cleanOrigin}/#bake-${cat.slug}`,
      cardUrlEs: `${cleanOrigin}/es/#bake-${cat.slug}`,
    };
  };

  const rawJson = session.metadata?.flavors_json;
  if (typeof rawJson === "string" && rawJson.trim()) {
    try {
      const parsed = JSON.parse(rawJson) as Array<{ s?: unknown; q?: unknown }>;
      if (Array.isArray(parsed)) {
        const items = parsed
          .map((entry) =>
            typeof entry?.s === "string" && typeof entry?.q === "number"
              ? mapSlugToEmailItem(entry.s, entry.q)
              : null
          )
          .filter((item): item is OrderedEmailItem => item !== null);
        if (items.length > 0) return items;
      }
    } catch {
      // Fall through to flavors_summary parsing below.
    }
  }

  const rawSummary = session.metadata?.flavors_summary;
  if (typeof rawSummary !== "string" || !rawSummary.trim()) return [];

  const catalogItems = Object.values(COOKIE_CATALOG);
  const resolved: OrderedEmailItem[] = [];
  for (const part of rawSummary.split(",")) {
    const match = part.trim().match(/^(\d+)x\s+(.+)$/);
    if (!match) continue;
    const qty = Number(match[1]);
    const label = match[2].trim().toLowerCase();
    const cat = catalogItems.find(
      (c) =>
        c.nameEn.toLowerCase() === label || c.nameEs.toLowerCase() === label
    );
    if (cat) {
      const item = mapSlugToEmailItem(cat.slug, qty);
      if (item) resolved.push(item);
    }
  }
  return resolved;
}

/**
 * Renders an email-safe table of ordered bakery items with clickable thumbnail photos
 * linking back to each bake's storefront Cookie Card (#bake-<slug>).
 */
export function renderOrderedItemsHtml(
  items: OrderedEmailItem[],
  options: {
    theme: "dark" | "light";
    locale: "en" | "es";
    fallbackSummary: string;
  }
): string {
  const isEs = options.locale === "es";
  const label = isEs ? "Tus productos" : "Cookies";
  if (items.length === 0) {
    return `<p style="margin: 0;"><strong>${label}:</strong> ${escapeHtml(options.fallbackSummary)}</p>`;
  }

  const imgBorderColor =
    options.theme === "dark" ? "rgba(212,163,115,0.4)" : "rgba(77,39,26,0.18)";
  const titleColor = options.theme === "dark" ? "#fefae0" : "#32180d";
  const subLinkColor = options.theme === "dark" ? "#d4a373" : "#8c4a11";
  const ctaText = isEs
    ? "Ver tarjeta en LOUBites.ca &rarr;"
    : "View Cookie Card &rarr;";

  const rows = items
    .map((item) => {
      const name = isEs ? item.nameEs : item.nameEn;
      const cardUrl = isEs ? item.cardUrlEs : item.cardUrlEn;
      const safeName = escapeHtml(name);
      const safeImageUrl = escapeHtml(item.imageUrl);
      const safeCardUrl = escapeHtml(cardUrl);
      return `
        <tr>
          <td style="padding: 6px 12px 6px 0; width: 76px; vertical-align: middle;">
            <a href="${safeCardUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; text-decoration: none;">
              <img src="${safeImageUrl}" alt="${safeName}" width="64" height="64" style="display: block; width: 64px; height: 64px; border-radius: 10px; object-fit: cover; border: 1px solid ${imgBorderColor};">
            </a>
          </td>
          <td style="padding: 6px 0; vertical-align: middle;">
            <a href="${safeCardUrl}" target="_blank" rel="noopener noreferrer" style="color: ${titleColor}; font-weight: 600; font-size: 15px; text-decoration: underline;">${item.quantity}&times; ${safeName}</a>
            <div style="margin-top: 3px; font-size: 12px;">
              <a href="${safeCardUrl}" target="_blank" rel="noopener noreferrer" style="color: ${subLinkColor}; text-decoration: none;">${ctaText}</a>
            </div>
          </td>
        </tr>
      `.trim();
    })
    .join("\n");

  return `
    <p style="margin: 0 0 10px;"><strong>${label} (${escapeHtml(options.fallbackSummary)}):</strong></p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse;">
      ${rows}
    </table>
  `.trim();
}

/**
 * Builds the bakery kitchen ticket email ("New Paid Order").
 * Edit this template directly when iterating on bakery email formatting/content.
 */
export function buildBakeryOrderEmail(
  params: BakeryOrderEmailParams
): OrderEmailMessage {
  const {
    orderId,
    sessionId,
    customerName,
    customerEmail,
    customerPhone,
    postalOrAddress,
    pickupWindow,
    pickupNotes,
    flavorsSummary,
    subtotal,
    tax,
    total,
    orderedItems,
    bakeryEmail,
    siteOrigin,
    orderDate,
    isStaging,
  } = params;

  const subjectPrefix = isStaging ? "[STAGING] " : "";
  const resolvedSiteOrigin =
    (siteOrigin || (isStaging ? DEFAULT_STAGING_ORIGIN : CANONICAL_PROD_ORIGIN))
      .replace(/\/+$/, "") || CANONICAL_PROD_ORIGIN;
  const resolvedOrderDate =
    orderDate ||
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Vancouver",
    }).format(new Date());

  const safeOrderId = escapeHtml(orderId);
  const safeSessionId = escapeHtml(sessionId);
  const safeName = escapeHtml(customerName);
  const safeEmail = escapeHtml(customerEmail || "Not provided");
  const safePhone = escapeHtml(customerPhone || "Not provided");
  const safeWindow = escapeHtml(pickupWindow);
  const safeNotes = escapeHtml(pickupNotes || "None");
  const safeSiteOrigin = escapeHtml(`${resolvedSiteOrigin}/`);
  const safeLogoUrl = escapeHtml(LOGO_IMAGE_URL);
  const orderedItemLinksText = orderedItems.map(
    (item) => `  • ${item.quantity}x ${item.nameEn} — ${item.cardUrlEn}`
  );
  const bakeryItemsHtml = renderOrderedItemsHtml(orderedItems, {
    theme: "dark",
    locale: "en",
    fallbackSummary: flavorsSummary,
  });

  const labelPdfBuffer = buildShippingLabelPdf({
    orderId,
    sessionId,
    customerName,
    customerEmail,
    customerPhone,
    postalOrAddress: postalOrAddress ?? null,
    orderedItems: orderedItems.map((item) => ({
      quantity: item.quantity,
      nameEn: item.nameEn,
    })),
    flavorsSummary,
    pickupNotes,
    orderDate: resolvedOrderDate,
    isStaging,
  });

  const logoHeaderHtml = `
    <div style="background-color: #faf6ee; padding: 14px 20px; border-radius: 10px; margin-bottom: 18px; text-align: center; border: 1px solid rgba(212,163,115,0.45);">
      <a href="${safeSiteOrigin}" target="_blank" rel="noopener noreferrer" style="display: inline-block; text-decoration: none;">
        <img src="${safeLogoUrl}" alt="LOUBites — Bite better." width="180" height="77" style="display: block; width: 180px; max-width: 100%; height: auto; margin: 0 auto; border: 0;">
      </a>
    </div>
  `.trim();

  const stagingBannerHtml = isStaging
    ? `<p style="margin: 0 0 12px; padding: 8px 12px; background: rgba(212,163,115,0.2); border: 1px dashed #d4a373; border-radius: 6px; font-size: 12px; font-weight: 700; color: #fefae0; letter-spacing: 0.04em; text-transform: uppercase;">STAGING TEST ORDER — DO NOT BAKE / NO REAL PAYMENT</p>`
    : "";
  const stagingBannerText = isStaging
    ? `[STAGING TEST ORDER — DO NOT BAKE / NO REAL PAYMENT]\n`
    : "";

  return {
    to: bakeryEmail,
    replyTo: customerEmail || bakeryEmail,
    message: {
      subject: `${subjectPrefix}New LOUBites Order ${orderId} (${total}): ${customerName}`,
      text: [
        `${stagingBannerText}New paid Local Pickup order on LOUBites.ca!`,
        ``,
        `Order ID: ${orderId}`,
        `Customer: ${customerName}`,
        `Email: ${customerEmail || "N/A"}`,
        `Phone: ${customerPhone || "N/A"}`,
        `Pickup Instructions: ${pickupWindow}`,
        `Notes: ${pickupNotes || "None"}`,
        ``,
        `Cookies: ${flavorsSummary}`,
        ...orderedItemLinksText,
        `Subtotal: ${subtotal}`,
        `Tax (Stripe Tax): ${tax}`,
        `Total Paid: ${total}`,
        ``,
        `Attached: LOUBites-Label-${orderId}.pdf (half-page 8.5x5.5 landscape label on portrait 8.5x11 Letter sheet)`,
        `Stripe Session: ${sessionId}`,
      ].join("\n"),
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 580px; margin: 0 auto; background-color: #1b120c; color: #fbf7ee; padding: 32px 24px; border-radius: 14px; border: 1px solid #d4a373;">
          ${logoHeaderHtml}
          ${stagingBannerHtml}
          <h2 style="margin: 0 0 8px; color: #d4a373; font-family: Georgia, serif;">New Paid Order (Vancouver Pickup)</h2>
          <p style="margin: 0 0 20px; color: #ede0d4; font-size: 16px;"><strong>Order ID:</strong> <code style="background: rgba(212,163,115,0.16); color: #fefae0; padding: 2px 8px; border-radius: 4px; font-weight: 700;">${safeOrderId}</code></p>
          <div style="background: rgba(255,255,255,0.05); border-left: 4px solid #d4a373; padding: 16px; border-radius: 6px; margin-bottom: 20px;">
            <p style="margin: 0 0 8px;"><strong>Customer:</strong> ${safeName}</p>
            <p style="margin: 0 0 8px;"><strong>Email:</strong> ${safeEmail}</p>
            <p style="margin: 0 0 8px;"><strong>Phone:</strong> ${safePhone}</p>
            <p style="margin: 0 0 8px;"><strong>Pickup Instructions:</strong> ${safeWindow}</p>
            <p style="margin: 0 0 12px;"><strong>Notes:</strong> ${safeNotes}</p>
            ${bakeryItemsHtml}
          </div>
          <p style="margin: 0 0 12px; font-size: 15px;"><strong>Subtotal:</strong> ${subtotal} &nbsp;|&nbsp; <strong>Tax:</strong> ${tax} &nbsp;|&nbsp; <strong>Total:</strong> ${total}</p>
          <p style="margin: 0 0 16px; font-size: 12px; color: #d4a373;">Attached: <strong>LOUBites-Label-${safeOrderId}.pdf</strong> (half-page 8.5&times;5.5&Prime; landscape label on portrait US Letter 8.5&times;11&Prime;)</p>
          <p style="margin: 0; padding-top: 12px; border-top: 1px solid rgba(212,163,115,0.2); font-size: 12px; color: #9c8a78; word-break: break-all;">Session: <code>${safeSessionId}</code></p>
        </div>
      `,
      attachments: [
        {
          filename: `LOUBites-Label-${orderId}.pdf`,
          content: labelPdfBuffer.toString("base64"),
          encoding: "base64",
          contentType: "application/pdf",
        },
      ],
    },
  };
}

/**
 * Builds the bilingual customer confirmation email.
 * Edit this template directly when iterating on customer email formatting/content.
 */
export function buildCustomerOrderEmail(
  params: CustomerOrderEmailParams
): OrderEmailMessage {
  const {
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
    replyToEmail,
    isStaging,
  } = params;

  const isEs = locale === "es";
  const subjectPrefix = isStaging ? "[STAGING] " : "";
  const safeOrderId = escapeHtml(orderId);
  const safeName = escapeHtml(customerName);
  const safeWindow = escapeHtml(pickupWindow);

  const customerItemsHtml = renderOrderedItemsHtml(orderedItems, {
    theme: "light",
    locale,
    fallbackSummary: flavorsSummary,
  });
  const customerItemLinksText = orderedItems.map((item) =>
    isEs
      ? `  • ${item.quantity}x ${item.nameEs} — ${item.cardUrlEs}`
      : `  • ${item.quantity}x ${item.nameEn} — ${item.cardUrlEn}`
  );

  const stagingBannerHtml = isStaging
    ? `<p style="margin: 0 0 14px; padding: 8px 12px; background: #fff3cd; border: 1px dashed #a35817; border-radius: 6px; font-size: 12px; font-weight: 700; color: #663c00;">${isEs ? "PEDIDO DE PRUEBA (STAGING) — NO ES UNA COMPRA REAL" : "STAGING TEST ORDER — TEST MODE ONLY (NO REAL CHARGE)"}</p>`
    : "";
  const stagingBannerText = isStaging
    ? `${isEs ? "[PEDIDO DE PRUEBA (STAGING) — NO ES UNA COMPRA REAL]" : "[STAGING TEST ORDER — TEST MODE ONLY]"}\n\n`
    : "";

  return {
    to: customerEmail,
    replyTo: replyToEmail,
    message: {
      subject: isEs
        ? `${subjectPrefix}¡Confirmación de tu pedido LOUBites — ${orderId}! (${total})`
        : `${subjectPrefix}Your LOUBites Order Confirmation — ${orderId} (${total})`,
      text: isEs
        ? [
            `${stagingBannerText}¡Hola ${customerName}!`,
            ``,
            `Gracias por tu pedido en LOUBites. Ya estamos preparando tus galletas artesanales.`,
            ``,
            `Resumen de tu pedido:`,
            `- Número de pedido: ${orderId}`,
            `- Productos: ${flavorsSummary}`,
            ...customerItemLinksText,
            `- Instrucciones de Recolección: ${PICKUP_INSTRUCTIONS_ES}`,
            `- Notas: ${pickupNotes || "Ninguna"}`,
            `- Subtotal: ${subtotal}`,
            `- Impuestos: ${tax}`,
            `- Total pagado: ${total}`,
            ``,
            `¡Gracias por apoyar nuestra panadería casera! — Chef Luis & LOUBites`,
          ].join("\n")
        : [
            `${stagingBannerText}Hi ${customerName}!`,
            ``,
            `Thank you for ordering from LOUBites! We're getting the ovens ready for your handcrafted bakes.`,
            ``,
            `Order Summary:`,
            `- Order ID: ${orderId}`,
            `- Items: ${flavorsSummary}`,
            ...customerItemLinksText,
            `- Pickup Instructions: ${PICKUP_INSTRUCTIONS_EN}`,
            `- Notes: ${pickupNotes || "None"}`,
            `- Subtotal: ${subtotal}`,
            `- Tax: ${tax}`,
            `- Total Paid: ${total}`,
            ``,
            `Thank you for supporting our home bakery! — Chef Luis & LOUBites`,
          ].join("\n"),
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 580px; margin: 0 auto; background-color: #faf6ee; color: #32180d; padding: 32px 24px; border-radius: 14px; border: 1px solid rgba(77,39,26,0.15);">
          ${stagingBannerHtml}
          <h2 style="margin: 0 0 8px; color: #4d271a; font-family: Georgia, serif;">${isEs ? "¡Gracias por tu pedido en LOUBites!" : "Thank you for your LOUBites order!"}</h2>
          <p style="margin: 0 0 20px; color: #5e3d2d;">${isEs ? `Hola ${safeName}, hemos recibido tu pedido para recolección en LOUBites.` : `Hi ${safeName}, we've received your order for pickup at LOUBites.`}</p>
          <div style="background: #ffffff; border-left: 4px solid #a35817; padding: 16px; border-radius: 8px; margin-bottom: 20px;">
            <p style="margin: 0 0 10px;"><strong>${isEs ? "Número de pedido" : "Order ID"}:</strong> <code>${safeOrderId}</code></p>
            <div style="margin: 0 0 12px;">${customerItemsHtml}</div>
            <p style="margin: 0 0 8px;"><strong>${isEs ? "Instrucciones de Recolección" : "Pickup Instructions"}:</strong> ${safeWindow}</p>
            <p style="margin: 0 0 8px;"><strong>${isEs ? "Subtotal" : "Subtotal"}:</strong> ${subtotal}</p>
            <p style="margin: 0 0 8px;"><strong>${isEs ? "Impuestos" : "Tax"}:</strong> ${tax}</p>
            <p style="margin: 0;"><strong>${isEs ? "Total pagado" : "Total Paid"}:</strong> ${total}</p>
          </div>
          <p style="margin: 0; font-size: 14px; color: #5e3d2d;">${isEs ? escapeHtml(PICKUP_INSTRUCTIONS_ES) : escapeHtml(PICKUP_INSTRUCTIONS_EN)}</p>
        </div>
      `,
    },
  };
}
