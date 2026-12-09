import Stripe = require("stripe");

export const BAKERY_TAX_CODE = "txcd_40070006";
const SITE_IMAGE_BASE = "https://loubites.ca/images";
const IMAGE_ASSET_VERSION = "20261201";

export interface CookieCatalogItem {
  slug: string;
  nameEn: string;
  nameEs: string;
  productId: string;
  priceId: string;
  unitAmountCents: number;
  imageUrl: string;
  bundleGroup: "cookie" | "brownie" | "loaf";
}

export interface CartItemInput {
  slug: string;
  quantity: number;
}

export interface OrderAllocation {
  lineItems: Stripe.Checkout.SessionCreateParams.LineItem[];
  normalizedItems: Array<{
    slug: string;
    nameEn: string;
    nameEs: string;
    quantity: number;
  }>;
  totalCookies: number;
  boxesCount: number;
  singlesCount: number;
  subtotalCents: number;
  savingsCents: number;
  flavorsSummaryEn: string;
  flavorsSummaryEs: string;
}

export const BOX_6_PRODUCT = {
  slug: "box-6",
  nameEn: "Signature 6-Cookie Box (Build Your Own)",
  nameEs: "Caja Signature de 6 Galletas (Arma tu Caja)",
  productId: "prod_Vh537GcxcCoOET",
  priceId: "price_1UfgsvRPuHEUuWpiiH1eqh7y",
  bundleSize: 6,
  unitAmountCents: 3750,
  imageUrl: `${SITE_IMAGE_BASE}/hero-cookie.png?v=${IMAGE_ASSET_VERSION}`,
} as const;

export const BROWNIE_BOX_6_PRODUCT = {
  slug: "brownie-box-6",
  nameEn: "Roasted Yam Brownies — Box of 6",
  nameEs: "Roasted Yam Brownies — Caja de 6",
  productId: "prod_Vj75KyhorcnsMj",
  priceId: "price_1UherERPuHEUuWpiECUKXRfn",
  bundleSize: 6,
  unitAmountCents: 2500,
  imageUrl: `${SITE_IMAGE_BASE}/brownie-roasted-yam.png?v=${IMAGE_ASSET_VERSION}`,
} as const;

export const SINGLE_COOKIE_PRICE_CENTS = 650;
export const SINGLE_BROWNIE_PRICE_CENTS = 450;
export const SINGLE_LOAF_PRICE_CENTS = 1500;
export const MAX_TOTAL_COOKIES_PER_ORDER = 120;

export const COOKIE_CATALOG: Record<string, CookieCatalogItem> = {
  "brown-butter": {
    slug: "brown-butter",
    nameEn: "Brown Butter Chocolate Chip",
    nameEs: "Brown Butter Chocolate Chip",
    productId: "prod_Vh6q9UuBIgwNxK",
    priceId: "price_1UficmRPuHEUuWpi3vNXSvWr",
    unitAmountCents: SINGLE_COOKIE_PRICE_CENTS,
    imageUrl: `${SITE_IMAGE_BASE}/cookie-brown-butter.png?v=${IMAGE_ASSET_VERSION}`,
    bundleGroup: "cookie",
  },
  "cookie-monster": {
    slug: "cookie-monster",
    nameEn: "Cookie Monster",
    nameEs: "Cookie Monster",
    productId: "prod_Vh6qc1jBhFFaBV",
    priceId: "price_1UficnRPuHEUuWpi8yyoj7uU",
    unitAmountCents: SINGLE_COOKIE_PRICE_CENTS,
    imageUrl: `${SITE_IMAGE_BASE}/cookie-monster.png?v=${IMAGE_ASSET_VERSION}`,
    bundleGroup: "cookie",
  },
  "mm-pretzel": {
    slug: "mm-pretzel",
    nameEn: "M&M's® & Pretzel",
    nameEs: "M&M's® y Pretzel",
    productId: "prod_Vh6qCIiK9f7UJ3",
    priceId: "price_1UficnRPuHEUuWpif6s58gKU",
    unitAmountCents: SINGLE_COOKIE_PRICE_CENTS,
    imageUrl: `${SITE_IMAGE_BASE}/cookie-mm-pretzel.png?v=${IMAGE_ASSET_VERSION}`,
    bundleGroup: "cookie",
  },
  "red-velvet": {
    slug: "red-velvet",
    nameEn: "Red Velvet",
    nameEs: "Red Velvet",
    productId: "prod_Vh6qW6LhqBWUyE",
    priceId: "price_1UficoRPuHEUuWpi9MN0c5kO",
    unitAmountCents: SINGLE_COOKIE_PRICE_CENTS,
    imageUrl: `${SITE_IMAGE_BASE}/cookie-red-velvet.png?v=${IMAGE_ASSET_VERSION}`,
    bundleGroup: "cookie",
  },
  "funfetti": {
    slug: "funfetti",
    nameEn: "Funfetti® Birthday Cake",
    nameEs: "Funfetti® Pastel de Cumpleaños",
    productId: "prod_Vh6qb7ta9jTdRZ",
    priceId: "price_1UficpRPuHEUuWpiZrAuQYhJ",
    unitAmountCents: SINGLE_COOKIE_PRICE_CENTS,
    imageUrl: `${SITE_IMAGE_BASE}/cookie-funfetti.png?v=${IMAGE_ASSET_VERSION}`,
    bundleGroup: "cookie",
  },
  "smores": {
    slug: "smores",
    nameEn: "S'mores",
    nameEs: "S'mores",
    productId: "prod_Vh6qQZvXUZ4Ico",
    priceId: "price_1UficpRPuHEUuWpiCOVfKHbu",
    unitAmountCents: SINGLE_COOKIE_PRICE_CENTS,
    imageUrl: `${SITE_IMAGE_BASE}/cookie-smores.png?v=${IMAGE_ASSET_VERSION}`,
    bundleGroup: "cookie",
  },
  "peanut-butter": {
    slug: "peanut-butter",
    nameEn: "Peanut Butter Deluxe",
    nameEs: "Peanut Butter Deluxe",
    productId: "prod_Vh6qHTYjP89qF7",
    priceId: "price_1UficqRPuHEUuWpiB9Ge58SZ",
    unitAmountCents: SINGLE_COOKIE_PRICE_CENTS,
    imageUrl: `${SITE_IMAGE_BASE}/cookie-keto-pecan.png?v=${IMAGE_ASSET_VERSION}`,
    bundleGroup: "cookie",
  },
  "choc-chip-pecan-nsa": {
    slug: "choc-chip-pecan-nsa",
    nameEn: "Chocolate Chip Pecan",
    nameEs: "Chocolate Chip Pecan",
    productId: "prod_Vh6qNWyRNSmhKM",
    priceId: "price_1UficrRPuHEUuWpibUudu7C0",
    unitAmountCents: SINGLE_COOKIE_PRICE_CENTS,
    imageUrl: `${SITE_IMAGE_BASE}/cookie-choc-chip-pecan-nsa.png?v=${IMAGE_ASSET_VERSION}`,
    bundleGroup: "cookie",
  },
  "double-chocolate": {
    slug: "double-chocolate",
    nameEn: "Double Chocolate",
    nameEs: "Double Chocolate",
    productId: "prod_Vh6qxM3RUnK99F",
    priceId: "price_1UficqRPuHEUuWpiqdRjIMXR",
    unitAmountCents: SINGLE_COOKIE_PRICE_CENTS,
    imageUrl: `${SITE_IMAGE_BASE}/cookie-double-chocolate.png?v=${IMAGE_ASSET_VERSION}`,
    bundleGroup: "cookie",
  },
  "pistachio-dream": {
    slug: "pistachio-dream",
    nameEn: "Pistachio Dream",
    nameEs: "Pistachio Dream",
    productId: "prod_Vj6Bs1jkpiDs1y",
    priceId: "price_1UhdypRPuHEUuWpiZUk4YriX",
    unitAmountCents: SINGLE_COOKIE_PRICE_CENTS,
    imageUrl: `${SITE_IMAGE_BASE}/cookie-pistachio-dream-v2.png?v=${IMAGE_ASSET_VERSION}`,
    bundleGroup: "cookie",
  },
  "roasted-yam-brownies": {
    slug: "roasted-yam-brownies",
    nameEn: "Roasted Yam Brownies",
    nameEs: "Roasted Yam Brownies",
    productId: "prod_Vj6HBEVH9vH2Ce",
    priceId: "price_1UherDRPuHEUuWpi7ES2r8Ct",
    unitAmountCents: SINGLE_BROWNIE_PRICE_CENTS,
    imageUrl: `${SITE_IMAGE_BASE}/brownie-roasted-yam.png?v=${IMAGE_ASSET_VERSION}`,
    bundleGroup: "brownie",
  },
  "oat-date-chocolate-loaf": {
    slug: "oat-date-chocolate-loaf",
    nameEn: "Oat & Date Chocolate Loaf",
    nameEs: "Oat & Date Chocolate Loaf",
    productId: "prod_Vj6LlaLZFpah78",
    priceId: "price_1Uhf1jRPuHEUuWpiRRNkPwF8",
    unitAmountCents: SINGLE_LOAF_PRICE_CENTS,
    imageUrl: `${SITE_IMAGE_BASE}/loaf-oat-date-chocolate.png?v=${IMAGE_ASSET_VERSION}`,
    bundleGroup: "loaf",
  },
};

function toCheckoutLineItem(
  item: {
    slug: string;
    nameEn: string;
    nameEs: string;
    priceId: string;
    unitAmountCents: number;
    imageUrl: string;
  },
  quantity: number,
  useInlinePriceData: boolean,
  locale: "en" | "es"
): Stripe.Checkout.SessionCreateParams.LineItem {
  if (!useInlinePriceData) {
    return { price: item.priceId, quantity };
  }
  return {
    price_data: {
      currency: "cad",
      unit_amount: item.unitAmountCents,
      tax_behavior: "exclusive",
      product_data: {
        name: locale === "es" ? item.nameEs : item.nameEn,
        images: [item.imageUrl],
        tax_code: BAKERY_TAX_CODE,
        metadata: { slug: item.slug },
      },
    },
    quantity,
  };
}

/**
 * Validates cart items against the authoritative server catalog:
 * - Standard $6.50 cookies bundle in multiples of 6 into the $37.50 CAD 6-Cookie Box
 *   (with remaining singles at $6.50 CAD).
 * - Roasted Yam Brownies ($4.50 CAD single) bundle in multiples of 6 into the
 *   $25.00 CAD 6-Brownie Box (with remaining singles at $4.50 CAD).
 * - Oat & Date Chocolate Loaf (23 oz / 650 g) is billed individually at $15.00 CAD.
 */
export function buildOrderAllocation(
  rawItems: unknown,
  options: { useInlinePriceData?: boolean; locale?: "en" | "es" } = {}
): OrderAllocation {
  const useInlinePriceData = options.useInlinePriceData === true;
  const locale = options.locale === "es" ? "es" : "en";

  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error("Cart must include at least one item.");
  }

  const mergedQuantities = new Map<string, number>();

  for (const entry of rawItems) {
    if (!entry || typeof entry !== "object") {
      throw new Error("Invalid cart item payload.");
    }
    const { slug, quantity } = entry as Partial<CartItemInput>;
    if (typeof slug !== "string" || !(slug in COOKIE_CATALOG)) {
      throw new Error(`Unknown cookie selection: ${String(slug)}`);
    }
    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 99
    ) {
      throw new Error(`Invalid quantity for ${slug}.`);
    }
    mergedQuantities.set(slug, (mergedQuantities.get(slug) || 0) + quantity);
  }

  const normalizedItems: OrderAllocation["normalizedItems"] = [];
  const cookieItems: Array<{ slug: string; quantity: number }> = [];
  let cookieTotal = 0;
  let brownieTotal = 0;
  let loafTotal = 0;
  let totalCookies = 0;

  for (const [slug, quantity] of mergedQuantities.entries()) {
    const item = COOKIE_CATALOG[slug];
    totalCookies += quantity;
    if (totalCookies > MAX_TOTAL_COOKIES_PER_ORDER) {
      throw new Error(
        `Maximum ${MAX_TOTAL_COOKIES_PER_ORDER} items per online order.`
      );
    }
    if (item.bundleGroup === "brownie") {
      brownieTotal += quantity;
    } else if (item.bundleGroup === "loaf") {
      loafTotal += quantity;
    } else {
      cookieTotal += quantity;
      cookieItems.push({ slug, quantity });
    }
    normalizedItems.push({
      slug,
      nameEn: item.nameEn,
      nameEs: item.nameEs,
      quantity,
    });
  }

  const cookieBoxesCount = Math.floor(cookieTotal / BOX_6_PRODUCT.bundleSize);
  const cookieSinglesCount = cookieTotal % BOX_6_PRODUCT.bundleSize;

  const brownieBoxesCount = Math.floor(
    brownieTotal / BROWNIE_BOX_6_PRODUCT.bundleSize
  );
  const brownieSinglesCount = brownieTotal % BROWNIE_BOX_6_PRODUCT.bundleSize;

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
  if (cookieBoxesCount > 0) {
    lineItems.push(
      toCheckoutLineItem(BOX_6_PRODUCT, cookieBoxesCount, useInlinePriceData, locale)
    );
  }

  let remainingCookieBoxSlots = cookieBoxesCount * BOX_6_PRODUCT.bundleSize;
  for (const item of cookieItems) {
    if (remainingCookieBoxSlots >= item.quantity) {
      remainingCookieBoxSlots -= item.quantity;
      continue;
    }
    const singleQty = item.quantity - remainingCookieBoxSlots;
    remainingCookieBoxSlots = 0;
    if (singleQty > 0) {
      lineItems.push(
        toCheckoutLineItem(
          COOKIE_CATALOG[item.slug],
          singleQty,
          useInlinePriceData,
          locale
        )
      );
    }
  }

  if (brownieBoxesCount > 0) {
    lineItems.push(
      toCheckoutLineItem(
        BROWNIE_BOX_6_PRODUCT,
        brownieBoxesCount,
        useInlinePriceData,
        locale
      )
    );
  }
  if (brownieSinglesCount > 0) {
    lineItems.push(
      toCheckoutLineItem(
        COOKIE_CATALOG["roasted-yam-brownies"],
        brownieSinglesCount,
        useInlinePriceData,
        locale
      )
    );
  }
  if (loafTotal > 0) {
    lineItems.push(
      toCheckoutLineItem(
        COOKIE_CATALOG["oat-date-chocolate-loaf"],
        loafTotal,
        useInlinePriceData,
        locale
      )
    );
  }

  const boxesCount = cookieBoxesCount + brownieBoxesCount;
  const singlesCount = cookieSinglesCount + brownieSinglesCount + loafTotal;

  const subtotalCents =
    cookieBoxesCount * BOX_6_PRODUCT.unitAmountCents +
    cookieSinglesCount * SINGLE_COOKIE_PRICE_CENTS +
    brownieBoxesCount * BROWNIE_BOX_6_PRODUCT.unitAmountCents +
    brownieSinglesCount * SINGLE_BROWNIE_PRICE_CENTS +
    loafTotal * SINGLE_LOAF_PRICE_CENTS;

  const fullSinglePriceCents =
    cookieTotal * SINGLE_COOKIE_PRICE_CENTS +
    brownieTotal * SINGLE_BROWNIE_PRICE_CENTS +
    loafTotal * SINGLE_LOAF_PRICE_CENTS;
  const savingsCents = Math.max(0, fullSinglePriceCents - subtotalCents);

  const flavorsSummaryEn = normalizedItems
    .map((item) => `${item.quantity}x ${item.nameEn}`)
    .join(", ");
  const flavorsSummaryEs = normalizedItems
    .map((item) => `${item.quantity}x ${item.nameEs}`)
    .join(", ");

  return {
    lineItems,
    normalizedItems,
    totalCookies,
    boxesCount,
    singlesCount,
    subtotalCents,
    savingsCents,
    flavorsSummaryEn,
    flavorsSummaryEs,
  };
}
