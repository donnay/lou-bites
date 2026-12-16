/**
 * LOUBites Bilingual Cookie Box Cart & Stripe Embedded Checkout Client
 * Zero initial external script overhead: Stripe.js v3 is loaded lazily on checkout.
 */

const GA_MEASUREMENT_ID = 'G-11WRTS57QT';
const IS_STAGING_ENV = /^lou-bites--[a-z0-9-]+\.web\.app$/i.test(
  window.location.hostname
);
const API_BASE = IS_STAGING_ENV ? '/api/staging' : '/api';
const STRIPE_PUBLISHABLE_KEY = IS_STAGING_ENV
  ? 'pk_test_51UfS5CRPuHEUuWpiOTjkbwkIDNxYWPamIzWZxvrvkhriyKlmh2rLEKwBqNAWRPFWle5HJHdoTSNcfVEweyEltQz000jGF2k5sT'
  : 'pk_live_51UfgQ3AyDVWYdFhN23l8vi60TvP7fCHhSWboouvPdqT2Ljb8DfVS4nTU5y8udKLyyjKgZSdzkFH6EhC4ZXcGdtJK00xaTF5SYR';
const CART_STORAGE_KEY = IS_STAGING_ENV
  ? 'lou_bites_cart_staging_v1'
  : 'lou_bites_cart_v1';
const BOX_SIZE = 6;
const BOX_PRICE_CENTS = 3750;
const SINGLE_PRICE_CENTS = 650;
const BROWNIE_BOX_PRICE_CENTS = 2500;
const BROWNIE_SINGLE_PRICE_CENTS = 450;
const MAX_COOKIES = 120;

const CATALOG = {
  'brown-butter': {
    slug: 'brown-butter',
    nameEn: 'Brown Butter Chocolate Chip',
    nameEs: 'Brown Butter Chocolate Chip',
    image: '/images/cookie-brown-butter.webp?v=20261201',
    fallbackImage: '/images/cookie-brown-butter.png?v=20261201',
    unitCents: SINGLE_PRICE_CENTS,
    bundleGroup: 'cookie',
  },
  'cookie-monster': {
    slug: 'cookie-monster',
    nameEn: 'Cookie Monster',
    nameEs: 'Cookie Monster',
    image: '/images/cookie-monster.webp?v=20261201',
    fallbackImage: '/images/cookie-monster.png?v=20261201',
    unitCents: SINGLE_PRICE_CENTS,
    bundleGroup: 'cookie',
  },
  'mm-pretzel': {
    slug: 'mm-pretzel',
    nameEn: "M&M's® & Pretzel",
    nameEs: "M&M's® y Pretzel",
    image: '/images/cookie-mm-pretzel.webp?v=20261201',
    fallbackImage: '/images/cookie-mm-pretzel.png?v=20261201',
    unitCents: SINGLE_PRICE_CENTS,
    bundleGroup: 'cookie',
  },
  'red-velvet': {
    slug: 'red-velvet',
    nameEn: 'Red Velvet',
    nameEs: 'Red Velvet',
    image: '/images/cookie-red-velvet.webp?v=20261201',
    fallbackImage: '/images/cookie-red-velvet.png?v=20261201',
    unitCents: SINGLE_PRICE_CENTS,
    bundleGroup: 'cookie',
  },
  funfetti: {
    slug: 'funfetti',
    nameEn: 'Funfetti® Birthday Cake',
    nameEs: 'Funfetti® Pastel de Cumpleaños',
    image: '/images/cookie-funfetti.webp?v=20261201',
    fallbackImage: '/images/cookie-funfetti.png?v=20261201',
    unitCents: SINGLE_PRICE_CENTS,
    bundleGroup: 'cookie',
  },
  smores: {
    slug: 'smores',
    nameEn: "S'mores",
    nameEs: "S'mores",
    image: '/images/cookie-smores.webp?v=20261201',
    fallbackImage: '/images/cookie-smores.png?v=20261201',
    unitCents: SINGLE_PRICE_CENTS,
    bundleGroup: 'cookie',
  },
  'peanut-butter': {
    slug: 'peanut-butter',
    nameEn: 'Peanut Butter Deluxe',
    nameEs: 'Peanut Butter Deluxe',
    image: '/images/cookie-keto-pecan.webp?v=20261201',
    fallbackImage: '/images/cookie-keto-pecan.png?v=20261201',
    unitCents: SINGLE_PRICE_CENTS,
    bundleGroup: 'cookie',
  },
  'choc-chip-pecan-nsa': {
    slug: 'choc-chip-pecan-nsa',
    nameEn: 'Chocolate Chip Pecan',
    nameEs: 'Chocolate Chip Pecan',
    image: '/images/cookie-choc-chip-pecan-nsa.webp?v=20261201',
    fallbackImage: '/images/cookie-choc-chip-pecan-nsa.png?v=20261201',
    unitCents: SINGLE_PRICE_CENTS,
    bundleGroup: 'cookie',
  },
  'double-chocolate': {
    slug: 'double-chocolate',
    nameEn: 'Double Chocolate',
    nameEs: 'Double Chocolate',
    image: '/images/cookie-double-chocolate.webp?v=20261201',
    fallbackImage: '/images/cookie-double-chocolate.png?v=20261201',
    unitCents: SINGLE_PRICE_CENTS,
    bundleGroup: 'cookie',
  },
  'pistachio-dream': {
    slug: 'pistachio-dream',
    nameEn: 'Pistachio Dream',
    nameEs: 'Pistachio Dream',
    image: '/images/cookie-pistachio-dream-v2.webp?v=20261201',
    fallbackImage: '/images/cookie-pistachio-dream-v2.png?v=20261201',
    unitCents: SINGLE_PRICE_CENTS,
    bundleGroup: 'cookie',
  },
  'roasted-yam-brownies': {
    slug: 'roasted-yam-brownies',
    nameEn: 'Roasted Yam Brownies',
    nameEs: 'Roasted Yam Brownies',
    image: '/images/brownie-roasted-yam.webp?v=20261201',
    fallbackImage: '/images/brownie-roasted-yam.png?v=20261201',
    unitCents: BROWNIE_SINGLE_PRICE_CENTS,
    bundleGroup: 'brownie',
  },
  'oat-date-chocolate-loaf': {
    slug: 'oat-date-chocolate-loaf',
    nameEn: 'Oat & Date Chocolate Loaf',
    nameEs: 'Oat & Date Chocolate Loaf',
    image: '/images/loaf-oat-date-chocolate.webp?v=20261201',
    fallbackImage: '/images/loaf-oat-date-chocolate.png?v=20261201',
    unitCents: 1500,
    bundleGroup: 'loaf',
  },
};

const isSpanish = (document.documentElement.lang || '').toLowerCase().startsWith('es');

const STRINGS = isSpanish ? {
  cartLabel: 'Caja',
  emptyTitle: 'Tu caja de galletas está vacía',
  emptyBody: 'Combina 6 galletas de 5 oz por $37.50 CAD ($6.50 c/u), pide Roasted Yam Brownies a $4.50 CAD c/u (Caja de 6 por $25 CAD) o el Oat & Date Chocolate Loaf de 23 oz / 650 g por $15 CAD.',
  boxProgressNeed: (rem, isBrownie) =>
    isBrownie ?
    `Agrega ${rem} ${rem === 1 ? 'brownie más' : 'brownies más'} para completar tu Caja de 6 Brownies ($25.00 CAD — ¡ahorra $2.00!)` : `Agrega ${rem} ${rem === 1 ? 'galleta más' : 'galletas más'} para completar tu Caja de 6 ($37.50 CAD — ¡ahorra $1.50!)`,
  boxSummaryBoxes: (totals) => {
    const parts = [];
    if (totals.cookieBoxes > 0) parts.push(`${totals.cookieBoxes} Caja${totals.cookieBoxes > 1 ? 's' : ''} de 6 Galletas ($37.50 c/u)`);
    if (totals.brownieBoxes > 0) parts.push(`${totals.brownieBoxes} Caja${totals.brownieBoxes > 1 ? 's' : ''} de 6 Brownies ($25.00 c/u)`);
    if (totals.cookieSingles > 0) parts.push(`${totals.cookieSingles} ${totals.cookieSingles === 1 ? 'galleta individual' : 'galletas individuales'} ($6.50 c/u)`);
    if (totals.brownieSingles > 0) parts.push(`${totals.brownieSingles} ${totals.brownieSingles === 1 ? 'brownie individual' : 'brownies individuales'} ($4.50 c/u)`);
    if (totals.loafTotal > 0) parts.push(`${totals.loafTotal} ${totals.loafTotal === 1 ? 'Panqué (23 oz)' : 'Panqués (23 oz)'} ($15.00 c/u)`);
    const base = parts.join(' + ');
    return totals.savingsCents > 0 ? `${base} • ¡Ahorras ${formatCad(totals.savingsCents)}!` : base;
  },
  itemPriceMeta: (info) =>
    info.bundleGroup === 'brownie' ?
    `${formatCad(info.unitCents)} c/u • Caja de 6 por $25.00 CAD` : info.bundleGroup === 'loaf' ?
    `${formatCad(info.unitCents)} c/u • 23 oz / 650 g` : `${formatCad(info.unitCents)} c/u`,
  decreaseQty: (name) => `Quitar una ${name}`,
  increaseQty: (name) => `Agregar una ${name}`,
  removeItem: (name) => `Eliminar ${name}`,
  removeText: 'Quitar',
  addedToast: (name, total) => `${name} agregada • ${total} en tu caja`,
  viewBox: 'Ver Caja →',
  checkoutLoading: 'Preparando pago seguro…',
  checkoutLabel: 'Pagar para Recoger',
  checkoutError: 'No pudimos iniciar Stripe Checkout. Verifica que el backend esté activo o intenta de nuevo.',
  maxCookiesError: `Máximo ${MAX_COOKIES} galletas por pedido en línea.`,
  orderSuccessTitle: '¡Pedido Confirmado!',
  orderProcessingTitle: 'Confirmando tu Pago…',
  orderPendingBody: 'Tu pago está siendo procesado. Te enviaremos un correo de confirmación muy pronto.',
  orderPaidBody: (name) =>
    `¡Gracias${name ? `, ${name}` : ''}! Hemos recibido tu pedido para recoger en LOUBites.`,
  orderBlogNoteLabel: 'Instrucciones de Recolección:',
  orderBlogNoteBody: 'Si el pedido se realiza antes del mediodía del martes, se horneará fresco y estará listo para recoger el sábado. Los pedidos recibidos después de esa hora estarán listos para el sábado siguiente. Los pedidos se pueden recoger en LOUBites, 1150 Burnaby Street, Vancouver BC V6E 1P2. Recibirás un correo electrónico para coordinar un horario conveniente.',
  orderLabelId: 'Referencia',
  orderLabelCookies: 'Galletas',
  orderLabelPickup: 'Recolección',
  orderLabelNotes: 'Notas',
  orderLabelSubtotal: 'Subtotal',
  orderLabelTax: 'Impuestos (Stripe Tax)',
  orderLabelTotal: 'Total Pagado',
  orderError: 'No pudimos cargar el resumen de tu pedido, pero si completaste el pago recibirás confirmación por correo.',
} : {
  cartLabel: 'Box',
  emptyTitle: 'Your cookie box is empty',
  emptyBody: 'Mix & match any 6 giant 5 oz cookies for $37.50 CAD ($6.50 ea), order Roasted Yam Brownies at $4.50 CAD each (Box of 6 for $25 CAD), or add our 23 oz / 650 g Oat & Date Chocolate Loaf for $15 CAD.',
  boxProgressNeed: (rem, isBrownie) =>
    isBrownie ?
    `Add ${rem} more ${rem === 1 ? 'brownie' : 'brownies'} to unlock a 6-Brownie Box ($25.00 CAD — save $2.00!)` : `Add ${rem} more ${rem === 1 ? 'cookie' : 'cookies'} to unlock a 6-Cookie Box ($37.50 CAD — save $1.50!)`,
  boxSummaryBoxes: (totals) => {
    const parts = [];
    if (totals.cookieBoxes > 0) parts.push(`${totals.cookieBoxes} × 6-Cookie Box ($37.50 ea)`);
    if (totals.brownieBoxes > 0) parts.push(`${totals.brownieBoxes} × 6-Brownie Box ($25.00 ea)`);
    if (totals.cookieSingles > 0) parts.push(`${totals.cookieSingles} Single ${totals.cookieSingles === 1 ? 'Cookie' : 'Cookies'} ($6.50 ea)`);
    if (totals.brownieSingles > 0) parts.push(`${totals.brownieSingles} Single ${totals.brownieSingles === 1 ? 'Brownie' : 'Brownies'} ($4.50 ea)`);
    if (totals.loafTotal > 0) parts.push(`${totals.loafTotal} × Chocolate Loaf 23 oz ($15.00 ea)`);
    const base = parts.join(' + ');
    return totals.savingsCents > 0 ? `${base} • Saving ${formatCad(totals.savingsCents)}!` : base;
  },
  itemPriceMeta: (info) =>
    info.bundleGroup === 'brownie' ?
    `${formatCad(info.unitCents)} ea • Box of 6 for $25.00 CAD` : info.bundleGroup === 'loaf' ?
    `${formatCad(info.unitCents)} ea • 23 oz / 650 g` : `${formatCad(info.unitCents)} ea`,
  decreaseQty: (name) => `Decrease quantity of ${name}`,
  increaseQty: (name) => `Increase quantity of ${name}`,
  removeItem: (name) => `Remove ${name}`,
  removeText: 'Remove',
  addedToast: (name, total) => `Added ${name} • ${total} in your box`,
  viewBox: 'View Box →',
  checkoutLoading: 'Opening secure checkout…',
  checkoutLabel: 'Check out for Pickup',
  checkoutError: 'Unable to start Stripe Checkout right now. Please try again in a moment.',
  maxCookiesError: `Maximum ${MAX_COOKIES} cookies per online order.`,
  orderSuccessTitle: 'Order Confirmed!',
  orderProcessingTitle: 'Confirming Your Payment…',
  orderPendingBody: 'Your payment is being processed. We will send your pickup confirmation email shortly.',
  orderPaidBody: (name) =>
    `Thank you${name ? `, ${name}` : ''}! Your order is confirmed for Saturday pickup at LOUBites.`,
  orderBlogNoteLabel: 'Pickup Instructions:',
  orderBlogNoteBody: 'If order is made before noon on Tuesday, then the order will be freshly baked and ready for pickup the Saturday. Orders received after this will be ready for the Saturday following. Orders can be picked up at LOUBites, 1150 Burnaby Street, Vancouver BC V6E 1P2. You will receive an email to arrange a convenient time.',
  orderLabelId: 'Order Ref',
  orderLabelCookies: 'Cookies',
  orderLabelPickup: 'Pickup Location',
  orderLabelNotes: 'Notes',
  orderLabelSubtotal: 'Subtotal',
  orderLabelTax: 'Tax (Stripe Tax)',
  orderLabelTotal: 'Total Paid',
  orderError: 'We could not load your receipt summary, but if your payment succeeded a confirmation email is on the way.',
};

function formatCad(cents) {
  return `$${(Number(cents || 0) / 100).toFixed(2)} CAD`;
}

function getCookieName(slug) {
  const item = CATALOG[slug];
  if (!item) return slug;
  return isSpanish ? item.nameEs : item.nameEn;
}

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const map = new Map();
    for (const row of parsed) {
      if (!row || typeof row.slug !== 'string' || !(row.slug in CATALOG)) continue;
      const qty = Number.isInteger(row.quantity) ? Math.min(99, Math.max(1, row.quantity)) : 0;
      if (qty > 0) {
        map.set(row.slug, (map.get(row.slug) || 0) + qty);
      }
    }
    return Array.from(map.entries()).map(([slug, quantity]) => ({
      slug,
      quantity
    }));
  } catch {
    return [];
  }
}

function saveCart(items) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors in private browsing.
  }
}

function computeTotals(items) {
  let cookieTotal = 0;
  let brownieTotal = 0;
  let loafTotal = 0;
  for (const item of items) {
    const info = CATALOG[item.slug];
    if (info && info.bundleGroup === 'brownie') {
      brownieTotal += item.quantity;
    } else if (info && info.bundleGroup === 'loaf') {
      loafTotal += item.quantity;
    } else {
      cookieTotal += item.quantity;
    }
  }
  const totalCookies = cookieTotal + brownieTotal + loafTotal;
  const cookieBoxes = Math.floor(cookieTotal / BOX_SIZE);
  const cookieSingles = cookieTotal % BOX_SIZE;
  const brownieBoxes = Math.floor(brownieTotal / BOX_SIZE);
  const brownieSingles = brownieTotal % BOX_SIZE;

  const boxes = cookieBoxes + brownieBoxes;
  const singles = cookieSingles + brownieSingles + loafTotal;
  const subtotalCents =
    cookieBoxes * BOX_PRICE_CENTS +
    cookieSingles * SINGLE_PRICE_CENTS +
    brownieBoxes * BROWNIE_BOX_PRICE_CENTS +
    brownieSingles * BROWNIE_SINGLE_PRICE_CENTS +
    loafTotal * 1500;
  const fullSingleCents =
    cookieTotal * SINGLE_PRICE_CENTS +
    brownieTotal * BROWNIE_SINGLE_PRICE_CENTS +
    loafTotal * 1500;
  const savingsCents = Math.max(0, fullSingleCents - subtotalCents);

  let remainderToNextBox = 0;
  let progressIsBrownie = false;
  if (cookieSingles > 0) {
    remainderToNextBox = BOX_SIZE - cookieSingles;
    progressIsBrownie = false;
  } else if (brownieSingles > 0) {
    remainderToNextBox = BOX_SIZE - brownieSingles;
    progressIsBrownie = true;
  }

  return {
    totalCookies,
    cookieBoxes,
    cookieSingles,
    brownieBoxes,
    brownieSingles,
    loafTotal,
    boxes,
    singles,
    subtotalCents,
    savingsCents,
    remainderToNextBox,
    progressIsBrownie,
  };
}

let stripeScriptPromise = null;
const stripeInstances = new Map();

function loadStripeJs(publishableKey = STRIPE_PUBLISHABLE_KEY) {
  const key = publishableKey || STRIPE_PUBLISHABLE_KEY;
  if (stripeInstances.has(key)) {
    return Promise.resolve(stripeInstances.get(key));
  }
  if (window.Stripe) {
    const instance = window.Stripe(key);
    stripeInstances.set(key, instance);
    return Promise.resolve(instance);
  }
  if (!stripeScriptPromise) {
    stripeScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://js.stripe.com/v3/';
      script.async = true;
      script.onload = () => {
        if (window.Stripe) {
          resolve(window.Stripe);
        } else {
          reject(new Error('Stripe.js loaded without Stripe global.'));
        }
      };
      script.onerror = () => {
        stripeScriptPromise = null;
        reject(new Error('Failed to load Stripe.js'));
      };
      document.head.appendChild(script);
    });
  }
  return stripeScriptPromise.then((StripeFactory) => {
    if (!stripeInstances.has(key)) {
      stripeInstances.set(key, StripeFactory(key));
    }
    return stripeInstances.get(key);
  });
}

function installLightDismissFallback(dialog) {
  if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const isDialogContent =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (isDialogContent) return;
    dialog.close();
  });
}

(function initCartAndCheckout() {
  const cartDrawer = document.getElementById('cart-drawer');
  const openCartBtn = document.getElementById('open-cart-btn');
  const closeCartBtn = document.getElementById('cart-drawer-close');
  const cartCountBadge = document.getElementById('header-cart-count');
  const cartItemsList = document.getElementById('cart-items-list');
  const cartBoxBanner = document.getElementById('cart-box-banner');
  const cartSubtotalEl = document.getElementById('cart-subtotal-amount');
  const cartSavingsEl = document.getElementById('cart-savings-note');
  const cartStatusEl = document.getElementById('cart-status-msg');
  const checkoutBtn = document.getElementById('cart-checkout-btn');

  const checkoutModal = document.getElementById('checkout-modal');
  const closeCheckoutBtn = document.getElementById('close-checkout-btn');
  const checkoutMountEl = document.getElementById('stripe-checkout-mount');
  const checkoutErrorEl = document.getElementById('checkout-modal-error');

  const orderModal = document.getElementById('order-modal');
  const closeOrderBtn = document.getElementById('close-order-btn');
  const orderDoneBtn = document.getElementById('order-done-btn');
  const orderTitleEl = document.getElementById('order-modal-title');
  const orderBodyEl = document.getElementById('order-modal-body');

  const toastEl = document.getElementById('selection-toast');
  const toastMsgEl = document.getElementById('selection-toast-msg');
  const toastLinkEl = toastEl ? toastEl.querySelector('a') : null;

  if (!cartDrawer || !openCartBtn || !cartItemsList) return;

  const scroller = cartDrawer.querySelector('.cart-drawer-scroller');
  const sheet = cartDrawer.querySelector('.cart-drawer-sheet');

  let cartItems = loadCart();
  let embeddedCheckoutInstance = null;
  let toastTimer = null;
  let drawerCloseFallbackTimer = null;

  function showCartToast(cookieName, totalCookies) {
    if (!toastEl || !toastMsgEl) return;
    toastMsgEl.textContent = STRINGS.addedToast(cookieName, totalCookies);
    if (toastLinkEl) {
      toastLinkEl.textContent = STRINGS.viewBox;
      toastLinkEl.setAttribute('href', '#cart-drawer');
      toastLinkEl.dataset.openCartToast = 'true';
    }
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      if (toastLinkEl) {
        delete toastLinkEl.dataset.openCartToast;
      }
    }, 4500);
  }

  if (toastLinkEl) {
    toastLinkEl.addEventListener('click', (e) => {
      if (toastLinkEl.dataset.openCartToast === 'true') {
        e.preventDefault();
        toastEl.classList.remove('show');
        openCartDrawer();
      }
    });
  }

  function renderCart() {
    const totals = computeTotals(cartItems);
    if (cartCountBadge) {
      cartCountBadge.textContent = String(totals.totalCookies);
      cartCountBadge.hidden = totals.totalCookies === 0;
    }

    if (cartSubtotalEl) {
      cartSubtotalEl.textContent = formatCad(totals.subtotalCents);
    }

    if (cartSavingsEl) {
      cartSavingsEl.textContent =
        totals.totalCookies > 0 ? STRINGS.boxSummaryBoxes(totals) : '';
    }

    if (cartBoxBanner) {
      if (totals.totalCookies === 0) {
        const hint = document.createElement('p');
        hint.className = 'cart-box-hint';
        hint.textContent = STRINGS.emptyBody;
        cartBoxBanner.replaceChildren(hint);
      } else {
        const hint = document.createElement('p');
        hint.className =
          totals.remainderToNextBox > 0 ?
          'cart-box-hint' :
          'cart-box-hint cart-box-complete';
        hint.textContent =
          totals.remainderToNextBox > 0 ?
          STRINGS.boxProgressNeed(totals.remainderToNextBox, totals.progressIsBrownie) :
          STRINGS.boxSummaryBoxes(totals);

        const track = document.createElement('div');
        track.className = 'cart-progress-track';
        track.setAttribute('aria-hidden', 'true');

        const fill = document.createElement('div');
        fill.className = 'cart-progress-fill';
        const pct =
          totals.remainderToNextBox > 0 ?
          Math.round(((BOX_SIZE - totals.remainderToNextBox) / BOX_SIZE) * 100) :
          100;
        fill.style.width = `${pct}%`;

        track.appendChild(fill);
        cartBoxBanner.replaceChildren(hint, track);
      }
    }

    if (checkoutBtn) {
      checkoutBtn.disabled = totals.totalCookies === 0;
    }

    if (cartItems.length === 0) {
      const focusWasInList =
        cartDrawer.open && cartItemsList.contains(document.activeElement);
      const emptyLi = document.createElement('li');
      emptyLi.className = 'cart-empty-state';
      const emptyTitle = document.createElement('p');
      emptyTitle.className = 'cart-empty-title';
      emptyTitle.textContent = STRINGS.emptyTitle;
      emptyLi.appendChild(emptyTitle);
      cartItemsList.replaceChildren(emptyLi);
      if (focusWasInList && closeCartBtn) {
        closeCartBtn.focus({
          preventScroll: true
        });
      }
      return;
    }

    const emptyState = cartItemsList.querySelector('.cart-empty-state');
    if (emptyState) emptyState.remove();

    const existingRows = new Map();
    cartItemsList.querySelectorAll('li.cart-item-row[data-slug]').forEach((li) => {
      existingRows.set(li.dataset.slug, li);
    });

    const activeSlugs = new Set(cartItems.map((i) => i.slug));
    let removedFocusedRow = false;
    for (const [slug, li] of existingRows.entries()) {
      if (!activeSlugs.has(slug)) {
        if (cartDrawer.open && li.contains(document.activeElement)) {
          removedFocusedRow = true;
        }
        li.remove();
        existingRows.delete(slug);
      }
    }

    for (const item of cartItems) {
      const existingRow = existingRows.get(item.slug);
      if (existingRow) {
        const qtyEl = existingRow.querySelector('.qty-value');
        if (qtyEl && qtyEl.textContent !== String(item.quantity)) {
          qtyEl.textContent = String(item.quantity);
        }
        continue;
      }

      const info = CATALOG[item.slug];
      const name = getCookieName(item.slug);
      const li = document.createElement('li');
      li.className = 'cart-item-row';
      li.dataset.slug = item.slug;

      const picture = document.createElement('picture');
      picture.className = 'cart-item-thumb';
      const source = document.createElement('source');
      source.srcset = info.image;
      source.type = 'image/webp';
      const img = document.createElement('img');
      img.src = info.fallbackImage;
      img.alt = '';
      img.width = 72;
      img.height = 72;
      img.loading = 'lazy';
      picture.append(source, img);

      const details = document.createElement('div');
      details.className = 'cart-item-details';

      const nameEl = document.createElement('div');
      nameEl.className = 'cart-item-name';
      nameEl.textContent = name;

      const metaEl = document.createElement('div');
      metaEl.className = 'cart-item-meta';
      metaEl.textContent = STRINGS.itemPriceMeta(info);

      const controls = document.createElement('div');
      controls.className = 'cart-item-controls';

      const decBtn = document.createElement('button');
      decBtn.type = 'button';
      decBtn.className = 'qty-btn';
      decBtn.dataset.action = 'dec';
      decBtn.dataset.slug = item.slug;
      decBtn.setAttribute('aria-label', STRINGS.decreaseQty(name));
      decBtn.textContent = '−';

      const qtySpan = document.createElement('span');
      qtySpan.className = 'qty-value';
      qtySpan.setAttribute('aria-live', 'polite');
      qtySpan.textContent = String(item.quantity);

      const incBtn = document.createElement('button');
      incBtn.type = 'button';
      incBtn.className = 'qty-btn';
      incBtn.dataset.action = 'inc';
      incBtn.dataset.slug = item.slug;
      incBtn.setAttribute('aria-label', STRINGS.increaseQty(name));
      incBtn.textContent = '+';

      const remBtn = document.createElement('button');
      remBtn.type = 'button';
      remBtn.className = 'remove-item-btn';
      remBtn.dataset.action = 'remove';
      remBtn.dataset.slug = item.slug;
      remBtn.setAttribute('aria-label', STRINGS.removeItem(name));
      remBtn.textContent = STRINGS.removeText;

      controls.append(decBtn, qtySpan, incBtn, remBtn);
      details.append(nameEl, metaEl, controls);
      li.append(picture, details);
      cartItemsList.appendChild(li);
    }

    if (removedFocusedRow && cartDrawer.open) {
      const nextFocus = cartItemsList.querySelector('.qty-btn') || closeCartBtn;
      if (nextFocus) {
        nextFocus.focus({
          preventScroll: true
        });
      }
    }
  }

  function addCookieToCart(slug, delta = 1) {
    if (!(slug in CATALOG)) return;
    if (cartStatusEl) cartStatusEl.textContent = '';

    const currentTotal = cartItems.reduce((sum, i) => sum + i.quantity, 0);
    if (delta > 0 && currentTotal + delta > MAX_COOKIES) {
      if (cartStatusEl) cartStatusEl.textContent = STRINGS.maxCookiesError;
      return;
    }

    const existing = cartItems.find((i) => i.slug === slug);
    if (existing) {
      const next = existing.quantity + delta;
      if (next <= 0) {
        cartItems = cartItems.filter((i) => i.slug !== slug);
      } else {
        existing.quantity = Math.min(99, next);
      }
    } else if (delta > 0) {
      cartItems.push({
        slug,
        quantity: delta
      });
    }

    saveCart(cartItems);
    renderCart();

    if (delta > 0 && !cartDrawer.open) {
      const totalCookies = cartItems.reduce((sum, i) => sum + i.quantity, 0);
      showCartToast(getCookieName(slug), totalCookies);
    }
  }

  // Navigation-drawer pattern (right-aligned sheet inside <dialog>)
  function onDrawerOpened() {
    openCartBtn.setAttribute('aria-expanded', 'true');
  }

  function onDrawerClosed() {
    clearTimeout(drawerCloseFallbackTimer);
    if (cartDrawer.open) {
      cartDrawer.close();
    }
    openCartBtn.setAttribute('aria-expanded', 'false');
  }

  async function openCartDrawer() {
    if (cartDrawer.open) return;
    renderCart();
    cartDrawer.showModal();
    if (scroller && !CSS.supports('scroll-initial-target', 'nearest')) {
      scroller.scrollTo({
        left: 0,
        behavior: 'instant'
      });
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r))
      );
    }
    if (scroller) {
      scroller.scrollTo({
        left: scroller.scrollWidth,
        behavior: 'auto'
      });
    }
    onDrawerOpened();
  }

  function closeCartDrawer() {
    if (!cartDrawer.open) return;
    if (!scroller) {
      onDrawerClosed();
      return;
    }
    scroller.scrollTo({
      left: 0,
      behavior: 'auto'
    });
    clearTimeout(drawerCloseFallbackTimer);
    drawerCloseFallbackTimer = setTimeout(() => {
      if (cartDrawer.open) onDrawerClosed();
    }, 450);
  }

  if (scroller && sheet && 'IntersectionObserver' in window) {
    const visibleThreshold = Math.max(0.01, 1 / Math.max(window.innerWidth, 320));
    const observer = new IntersectionObserver(
      (entries) => {
        if (!cartDrawer.open) return;
        const entry = entries[entries.length - 1];
        if (entry.intersectionRatio < visibleThreshold) onDrawerClosed();
        if (entry.intersectionRatio >= 0.99) onDrawerOpened();
      }, {
        root: cartDrawer,
        threshold: [visibleThreshold, 0.99]
      }
    );
    observer.observe(sheet);

    if (!CSS.supports('animation-timeline: scroll()')) {
      scroller.addEventListener(
        'scroll',
        () => {
          const width = sheet.offsetWidth || 1;
          const ratio = Math.min(1, Math.max(0, scroller.scrollLeft / width));
          cartDrawer.style.setProperty('--drawer-backdrop', String(ratio));
        }, {
          passive: true
        }
      );
    }
  }

  openCartBtn.addEventListener('click', openCartDrawer);
  document.querySelectorAll('[data-open-cart="true"]').forEach((btn) => {
    btn.addEventListener('click', openCartDrawer);
  });
  if (closeCartBtn) {
    closeCartBtn.addEventListener('click', closeCartDrawer);
  }

  cartDrawer.addEventListener('click', (event) => {
    if (!sheet) return;
    const path =
      typeof event.composedPath === 'function' ? event.composedPath() : [];
    const clickedInsideSheet =
      path.length > 0 ? path.includes(sheet) : sheet.contains(event.target);
    if (!clickedInsideSheet) {
      closeCartDrawer();
    }
  });

  cartDrawer.addEventListener('cancel', (event) => {
    if (event.cancelable) {
      event.preventDefault();
      closeCartDrawer();
    }
  });

  cartItemsList.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-action]');
    if (!btn) return;
    const {
      action,
      slug
    } = btn.dataset;
    if (!slug) return;
    if (action === 'inc') addCookieToCart(slug, 1);
    if (action === 'dec') addCookieToCart(slug, -1);
    if (action === 'remove') addCookieToCart(slug, -999);
  });

  document.querySelectorAll('.add-to-box-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slug = btn.dataset.cookieSlug;
      if (slug) addCookieToCart(slug, 1);
    });
  });

  // Checkout Modal & Order Confirmation Modal
  installLightDismissFallback(checkoutModal);
  installLightDismissFallback(orderModal);

  function cleanupEmbeddedCheckout() {
    if (embeddedCheckoutInstance) {
      try {
        embeddedCheckoutInstance.destroy();
      } catch {
        // Ignore cleanup errors if already unmounted.
      }
      embeddedCheckoutInstance = null;
    }
    if (checkoutMountEl) {
      checkoutMountEl.replaceChildren();
    }
  }

  if (checkoutModal) {
    checkoutModal.addEventListener('close', cleanupEmbeddedCheckout);
  }
  if (closeCheckoutBtn && checkoutModal) {
    closeCheckoutBtn.addEventListener('click', () => checkoutModal.close());
  }
  if (closeOrderBtn && orderModal) {
    closeOrderBtn.addEventListener('click', () => orderModal.close());
  }
  if (orderDoneBtn && orderModal) {
    orderDoneBtn.addEventListener('click', () => orderModal.close());
  }

  function readGaCookiesFallback() {
    const cookies = {};
    for (const part of document.cookie.split(';')) {
      const idx = part.indexOf('=');
      if (idx === -1) continue;
      cookies[part.slice(0, idx).trim()] = decodeURIComponent(
        part.slice(idx + 1).trim()
      );
    }

    let clientId = null;
    if (cookies._ga) {
      const m = cookies._ga.match(/^GA\d+\.\d+\.(\d+\.\d+)$/);
      if (m) clientId = m[1];
    }

    const streamSuffix = GA_MEASUREMENT_ID.replace(/^G-/, '');
    const gaStreamCookie = cookies[`_ga_${streamSuffix}`] || '';
    let sessionId = null;
    const gs1 = gaStreamCookie.match(/^GS1\.\d+\.(\d+)\./);
    const gs2 = gaStreamCookie.match(/^GS2\.\d+\.s(\d+)/);
    if (gs1) sessionId = gs1[1];
    else if (gs2) sessionId = gs2[1];

    return { clientId, sessionId };
  }

  function getGaField(fieldName) {
    return new Promise((resolve) => {
      if (typeof window.gtag !== 'function') {
        resolve(null);
        return;
      }
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(null);
        }
      }, 220);
      try {
        window.gtag('get', GA_MEASUREMENT_ID, fieldName, (val) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(val ? String(val) : null);
        });
      } catch {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          resolve(null);
        }
      }
    });
  }

  async function getGa4Context() {
    const fallback = readGaCookiesFallback();
    if (IS_STAGING_ENV) {
      return { gaClientId: null, gaSessionId: null };
    }
    const [clientId, sessionId] = await Promise.all([
      getGaField('client_id'),
      getGaField('session_id'),
    ]);
    return {
      gaClientId: clientId || fallback.clientId,
      gaSessionId: sessionId || fallback.sessionId,
    };
  }

  async function createSession(uiMode) {
    const gaContext = await getGa4Context();
    const res = await fetch(`${API_BASE}/create-checkout-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        items: cartItems,
        locale: isSpanish ? 'es' : 'en',
        uiMode,
        gaClientId: gaContext.gaClientId,
        gaSessionId: gaContext.gaSessionId,
      }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(payload.error || STRINGS.checkoutError);
      err.status = res.status;
      throw err;
    }
    return payload;
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', async () => {
      if (cartItems.length === 0) return;
      if (cartStatusEl) cartStatusEl.textContent = '';
      if (checkoutErrorEl) {
        checkoutErrorEl.hidden = true;
        checkoutErrorEl.textContent = '';
      }

      checkoutBtn.disabled = true;
      const originalText = checkoutBtn.textContent;
      checkoutBtn.textContent = STRINGS.checkoutLoading;

      try {
        const sessionData = await createSession('embedded');

        if (!sessionData.clientSecret) {
          throw new Error(STRINGS.checkoutError);
        }

        const stripe = await loadStripeJs(
          sessionData.publishableKey || STRIPE_PUBLISHABLE_KEY
        );

        cleanupEmbeddedCheckout();
        if (cartDrawer.open) {
          onDrawerClosed();
        }
        checkoutModal.showModal();

        embeddedCheckoutInstance = await stripe.initEmbeddedCheckout({
          fetchClientSecret: () => Promise.resolve(sessionData.clientSecret),
        });
        embeddedCheckoutInstance.mount('#stripe-checkout-mount');
      } catch (embeddedErr) {
        const status =
          embeddedErr && typeof embeddedErr === 'object'
            ? embeddedErr.status
            : undefined;
        if (status === 503 || status === 400) {
          if (cartStatusEl) {
            cartStatusEl.textContent =
              embeddedErr instanceof Error
                ? embeddedErr.message
                : STRINGS.checkoutError;
          }
        } else {
          console.warn('Embedded checkout unavailable, trying hosted checkout:', embeddedErr);
          try {
            const hostedData = await createSession('hosted');
            if (hostedData.url) {
              window.location.assign(hostedData.url);
              return;
            }
            throw embeddedErr;
          } catch (err) {
            const msg = err instanceof Error ? err.message : STRINGS.checkoutError;
            if (checkoutModal && checkoutModal.open && checkoutErrorEl) {
              checkoutErrorEl.textContent = msg;
              checkoutErrorEl.hidden = false;
            } else if (cartStatusEl) {
              cartStatusEl.textContent = msg;
            }
          }
        }
      } finally {
        checkoutBtn.disabled = cartItems.length === 0;
        checkoutBtn.textContent = originalText;
      }
    });
  }

  async function checkReturnedSession() {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id');
    if (!sessionId || !orderModal || !orderBodyEl) return;

    // Clean session_id from URL bar while keeping hash/path clean.
    const cleanUrl = `${window.location.pathname}${window.location.hash || ''}`;
    window.history.replaceState({}, document.title, cleanUrl);

    orderModal.showModal();

    try {
      const res = await fetch(
        `${API_BASE}/checkout-session?session_id=${encodeURIComponent(sessionId)}`
      );
      if (!res.ok) throw new Error('Session lookup failed');
      const data = await res.json();

      if (data.paymentStatus === 'paid' || data.status === 'complete') {
        cartItems = [];
        saveCart(cartItems);
        renderCart();
      }

      if (orderTitleEl) {
        orderTitleEl.textContent =
          data.paymentStatus === 'paid' ?
          STRINGS.orderSuccessTitle :
          STRINGS.orderProcessingTitle;
      }

      const introText =
        data.paymentStatus === 'paid' ?
        STRINGS.orderPaidBody(data.customerName) :
        STRINGS.orderPendingBody;

      const introEl = document.createElement('p');
      introEl.className = 'order-intro';
      introEl.textContent = introText;

      const pickupNoteEl = document.createElement('p');
      pickupNoteEl.className = 'order-intro';
      const pickupStrong = document.createElement('strong');
      pickupStrong.textContent = STRINGS.orderBlogNoteLabel;
      pickupNoteEl.append(
        pickupStrong,
        document.createTextNode(` ${STRINGS.orderBlogNoteBody}`)
      );

      const dl = document.createElement('dl');
      dl.className = 'order-receipt-grid';

      function appendRow(labelText, valueText, isStrong = false) {
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        if (isStrong) {
          const dtStrong = document.createElement('strong');
          dtStrong.textContent = labelText;
          dt.appendChild(dtStrong);
          const ddStrong = document.createElement('strong');
          ddStrong.textContent = valueText;
          dd.appendChild(ddStrong);
        } else {
          dt.textContent = labelText;
          dd.textContent = valueText;
        }
        dl.append(dt, dd);
      }

      appendRow(STRINGS.orderLabelId, data.orderId || data.id);
      appendRow(
        STRINGS.orderLabelCookies,
        data.flavorsSummary || `${data.totalCookies || ''} cookies`
      );
      appendRow(
        STRINGS.orderLabelPickup,
        data.pickupWindow ||
          'LOUBites, 1150 Burnaby Street, Vancouver BC V6E 1P2'
      );
      appendRow(STRINGS.orderLabelSubtotal, formatCad(data.amountSubtotal));
      appendRow(STRINGS.orderLabelTax, formatCad(data.amountTax));
      appendRow(STRINGS.orderLabelTotal, formatCad(data.amountTotal), true);

      orderBodyEl.replaceChildren(introEl, pickupNoteEl, dl);
    } catch {
      const errP = document.createElement('p');
      errP.textContent = STRINGS.orderError;
      orderBodyEl.replaceChildren(errP);
    }
  }

  const checkoutModalTitleEl = document.getElementById('checkout-modal-title');
  if (IS_STAGING_ENV && checkoutModalTitleEl) {
    checkoutModalTitleEl.textContent += isSpanish
      ? ' (Staging — Modo de Prueba)'
      : ' (Staging — Test Mode)';
  }

  renderCart();
  checkReturnedSession();
})();