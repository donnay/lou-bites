/**
 * LOUBites Tasty-monials Carousel & Hidden Admin Menu
 * Zero-dependency ES module following Modern Web Guidance for accessible scroll-snap carousels.
 */

const SEED_TASTEMONIALS = [
  {
    id: 'tm_seed_01',
    quote:
      'The Brown Butter Chocolate Chip is unreal — crisp caramelized edges, molten chocolate in the middle, and that flaky sea salt finishes every bite.',
    quoteEs:
      'La Brown Butter Chocolate Chip es increíble: bordes dorados y crocantes, centro suave lleno de chocolate y ese toque final de sal marina.',
    author: 'Sarah M.',
    flavor: 'Brown Butter Chocolate Chip',
    published: true,
    order: 0,
  },
  {
    id: 'tm_seed_02',
    quote:
      'I am diabetic and usually skip bakery desserts, but the No Sugar Added Double Chocolate tastes like a rich fudgy brownie without any weird aftertaste.',
    quoteEs:
      'Soy diabético y normalmente evito los postres de panadería, pero la Double Chocolate Sin Azúcar Añadida sabe a un brownie intenso y sin resabios.',
    author: 'David K.',
    flavor: 'Double Chocolate',
    published: true,
    order: 1,
  },
  {
    id: 'tm_seed_03',
    quote:
      'Brought a Build-Your-Own 6-Pack to a West End dinner party and every single cookie vanished in ten minutes. Warm, generous 5 oz cookies made with real butter.',
    quoteEs:
      'Llevé una caja de 6 galletas a una cena en el West End y desaparecieron en diez minutos. Enormes de 5 oz y hechas con mantequilla de verdad.',
    author: 'Elena R.',
    flavor: 'Cookie Monster',
    published: true,
    order: 2,
  },
  {
    id: 'tm_seed_04',
    quote:
      'That velvety pistachio cream swirl on the Pistachio Dream cookie is next level. Easily the best gourmet cookie in Vancouver right now.',
    quoteEs:
      'Ese remolino de crema de pistacho en la Pistachio Dream está a otro nivel. Sin duda la mejor galleta gourmet de Vancouver.',
    author: 'Marcus T.',
    flavor: 'Pistachio Dream',
    published: true,
    order: 3,
  },
  {
    id: 'tm_seed_05',
    quote:
      'Ordered the Oat & Date Chocolate Loaf and Roasted Yam Brownies for Sunday brunch — naturally sweet, super moist, and our gluten-free guests loved them.',
    quoteEs:
      'Pedimos el Oat & Date Chocolate Loaf y los Roasted Yam Brownies para el brunch del domingo: naturalmente dulces, húmedos y perfectos sin gluten.',
    author: 'Priya S.',
    flavor: 'Oat & Date Chocolate Loaf',
    published: true,
    order: 4,
  },
];

const isSpanish =
  document.documentElement.lang.toLowerCase().startsWith('es') ||
  window.location.pathname.startsWith('/es');

const STRINGS = isSpanish
  ? {
      slideLabel: (n, total) => `${n} de ${total}`,
      markerLabel: (n) => `Ir a la opinión ${n}`,
      statusAnnouncement: (n, total) => `Opinión ${n} de ${total}`,
      adminHeading: 'LOUBites Administración',
      adminSubtitle:
        'Herramientas privadas para gestionar las opiniones publicadas y la base JSON en Firebase.',
      manageCta: 'Administrar Tasty-monials (CRUD)',
      jsonCta: 'Ver JSON en vivo de Firebase',
      closeLabel: 'Cerrar',
    }
  : {
      slideLabel: (n, total) => `${n} of ${total}`,
      markerLabel: (n) => `Go to tasty-monial ${n}`,
      statusAnnouncement: (n, total) => `Tasty-monial ${n} of ${total}`,
      adminHeading: 'LOUBites Baker Admin',
      adminSubtitle:
        'Private bakery tools to manage published customer tasty-monials and the live Firebase JSON feed.',
      manageCta: 'Manage Tasty-monials (CRUD Screen)',
      jsonCta: 'View Live Firebase JSON',
      closeLabel: 'Close',
    };

function initHiddenAdminTrigger() {
  let dialogEl = null;

  function ensureAdminDialog() {
    if (dialogEl) return dialogEl;
    dialogEl = document.createElement('dialog');
    dialogEl.id = 'hidden-admin-menu';
    dialogEl.className = 'tasting-dialog admin-quick-dialog';
    dialogEl.setAttribute('closedby', 'any');
    dialogEl.setAttribute('aria-labelledby', 'hidden-admin-title');

    const header = document.createElement('div');
    header.className = 'dialog-header';

    const title = document.createElement('h2');
    title.id = 'hidden-admin-title';
    title.textContent = STRINGS.adminHeading;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'dialog-close';
    closeBtn.setAttribute('aria-label', STRINGS.closeLabel);
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => dialogEl.close());

    header.append(title, closeBtn);

    const desc = document.createElement('p');
    desc.className = 'admin-quick-desc';
    desc.textContent = STRINGS.adminSubtitle;

    const actions = document.createElement('div');
    actions.className = 'admin-quick-actions';

    const manageLink = document.createElement('a');
    manageLink.href = '/admin/';
    manageLink.className = 'btn-primary';
    manageLink.textContent = STRINGS.manageCta;

    const jsonLink = document.createElement('a');
    jsonLink.href = '/api/tastemonials';
    jsonLink.target = '_blank';
    jsonLink.rel = 'noopener noreferrer';
    jsonLink.className = 'btn-secondary';
    jsonLink.textContent = STRINGS.jsonCta;

    const dismissBtn = document.createElement('button');
    dismissBtn.type = 'button';
    dismissBtn.className = 'btn-secondary';
    dismissBtn.textContent = STRINGS.closeLabel;
    dismissBtn.addEventListener('click', () => dialogEl.close());

    actions.append(manageLink, jsonLink, dismissBtn);
    dialogEl.append(header, desc, actions);
    document.body.appendChild(dialogEl);

    dialogEl.addEventListener('click', (event) => {
      if (event.target === dialogEl) {
        dialogEl.close();
      }
    });

    return dialogEl;
  }

  function openAdminMenu() {
    const dlg = ensureAdminDialog();
    if (!dlg.open) {
      dlg.showModal();
    }
  }

  // Secret 5-tap/click trigger on footer brand logo (no visual cursor or tooltip hint)
  const footerLogos = document.querySelectorAll('.footer-logo-img');
  let tapCount = 0;
  let tapResetTimer = null;

  footerLogos.forEach((logo) => {
    logo.addEventListener('click', () => {
      tapCount += 1;
      clearTimeout(tapResetTimer);
      tapResetTimer = setTimeout(() => {
        tapCount = 0;
      }, 2500);
      if (tapCount >= 5) {
        tapCount = 0;
        clearTimeout(tapResetTimer);
        openAdminMenu();
      }
    });
  });

  // Secret keyboard shortcut: Ctrl+Shift+L (outside editable fields)
  document.addEventListener('keydown', (event) => {
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest('input, textarea, select, [contenteditable="true"]')
    ) {
      return;
    }
    if (
      event.ctrlKey &&
      event.shiftKey &&
      !event.altKey &&
      !event.metaKey &&
      event.key.toLowerCase() === 'l'
    ) {
      event.preventDefault();
      openAdminMenu();
    }
  });
}

async function fetchPublishedTastemonials() {
  try {
    const res = await fetch('/api/tastemonials', {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    if (data && Array.isArray(data.items)) {
      return { fromApi: true, items: data.items };
    }
  } catch {
    // Fall back to embedded sample tasty-monials when offline or static previewing
  }
  return { fromApi: false, items: SEED_TASTEMONIALS };
}

function buildSlideElement(item, index, total) {
  const slide = document.createElement('article');
  slide.className = 'tastemonial-slide';
  slide.setAttribute('role', 'group');
  slide.setAttribute('aria-roledescription', 'slide');
  slide.setAttribute('aria-label', STRINGS.slideLabel(index + 1, total));
  slide.dataset.markerName = STRINGS.markerLabel(index + 1);
  slide.dataset.slideIndex = String(index);

  const card = document.createElement('figure');
  card.className = 'tastemonial-card';

  const mark = document.createElement('span');
  mark.className = 'tastemonial-quote-mark';
  mark.setAttribute('aria-hidden', 'true');
  mark.textContent = '“';

  const quote = document.createElement('blockquote');
  quote.className = 'tastemonial-quote';
  quote.textContent =
    isSpanish && item.quoteEs && item.quoteEs.trim()
      ? item.quoteEs
      : item.quote;

  const meta = document.createElement('figcaption');
  meta.className = 'tastemonial-meta';

  const author = document.createElement('span');
  author.className = 'tastemonial-author';
  author.textContent = `— ${item.author}`;
  meta.appendChild(author);

  if (item.flavor && typeof item.flavor === 'string' && item.flavor.trim()) {
    const flavor = document.createElement('span');
    flavor.className = 'tastemonial-flavor';
    flavor.textContent = item.flavor.trim();
    meta.appendChild(flavor);
  }

  card.append(mark, quote, meta);
  slide.appendChild(card);
  return slide;
}

function initCarousel(carouselEl, items) {
  const track = carouselEl.querySelector('.carousel-track');
  const prevBtn = carouselEl.querySelector('[data-direction="previous"]');
  const nextBtn = carouselEl.querySelector('[data-direction="next"]');
  const statusEl = carouselEl.querySelector('[role="status"]');
  const markersNav = carouselEl.querySelector('.carousel-markers');

  if (!track || !prevBtn || !nextBtn || !markersNav) return;

  const total = items.length;
  const isLooping = total >= 3;
  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollBehavior = () => (prefersReducedMotion() ? 'auto' : 'smooth');

  // Render slides safely
  track.replaceChildren(
    ...items.map((item, idx) => buildSlideElement(item, idx, total))
  );

  // Supply --children-count only where CSS sibling-count() is unsupported
  if (!CSS.supports('order: sibling-count()')) {
    track.style.setProperty('--children-count', String(total));
  }

  // Render marker buttons (one per slide in sequence order)
  const markers = items.map((_, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'carousel-marker-btn';
    btn.setAttribute('aria-label', STRINGS.markerLabel(idx + 1));
    btn.dataset.targetIndex = String(idx);
    markersNav.appendChild(btn);
    return btn;
  });

  if (total <= 1) {
    prevBtn.hidden = true;
    nextBtn.hidden = true;
    markersNav.hidden = true;
    return;
  }

  const slides = Array.from(track.children);
  let activeMarkerIdx = -1;
  let settledDomIdx = 0;
  let hasInteracted = false;
  let pendingTargetDomIdx = null;
  let pendingTargetScrollLeft = null;
  let pendingReplayDirection = null;
  let isMarkerResetInFlight = false;
  let overflowUnlockFrameA = 0;
  let overflowUnlockFrameB = 0;
  let scrollRafId = 0;
  let scrollEndFallbackTimer = 0;

  function getVisualSlides() {
    return [...slides].sort((a, b) => a.offsetLeft - b.offsetLeft);
  }

  function getSlideCenterOffset(slide) {
    return (
      slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2
    );
  }

  function getNearestSlide() {
    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let closest = slides[0];
    let minDistance = Infinity;
    for (const slide of slides) {
      const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
      const dist = Math.abs(slideCenter - trackCenter);
      if (dist < minDistance) {
        minDistance = dist;
        closest = slide;
      }
    }
    return closest;
  }

  function updateMarkerCurrent(domIdx) {
    if (domIdx === activeMarkerIdx) return;
    activeMarkerIdx = domIdx;
    markers.forEach((btn, idx) => {
      if (idx === domIdx) {
        btn.setAttribute('aria-current', 'true');
      } else {
        btn.removeAttribute('aria-current');
      }
    });
  }

  function updateFiniteButtonStates(domIdx) {
    if (isLooping) {
      prevBtn.disabled = false;
      nextBtn.disabled = false;
      return;
    }
    const atStart = domIdx <= 0;
    const atEnd = domIdx >= total - 1;
    const prevWasFocused = document.activeElement === prevBtn;
    const nextWasFocused = document.activeElement === nextBtn;

    prevBtn.disabled = atStart;
    nextBtn.disabled = atEnd;

    if (atStart && prevWasFocused && !nextBtn.disabled) {
      nextBtn.focus();
    } else if (atEnd && nextWasFocused && !prevBtn.disabled) {
      prevBtn.focus();
    }
  }

  function cancelPendingOverflowRestore() {
    if (overflowUnlockFrameA) cancelAnimationFrame(overflowUnlockFrameA);
    if (overflowUnlockFrameB) cancelAnimationFrame(overflowUnlockFrameB);
    overflowUnlockFrameA = 0;
    overflowUnlockFrameB = 0;
    track.style.removeProperty('overflow-x');
  }

  function applyParkingWithCompensation(nextCurrentValue, { lockOverflow }) {
    const currentSlide = slides[settledDomIdx];
    const prevOffset = currentSlide ? currentSlide.offsetLeft : 0;

    cancelPendingOverflowRestore();
    track.style.scrollSnapType = 'none';
    if (lockOverflow) {
      track.style.overflowX = 'hidden';
    }

    if (nextCurrentValue === 'initial') {
      track.style.removeProperty('--current');
    } else {
      track.style.setProperty('--current', String(nextCurrentValue));
    }

    const nextOffset = currentSlide ? currentSlide.offsetLeft : 0;
    const delta = nextOffset - prevOffset;
    if (delta !== 0) {
      track.scrollBy({ left: delta, behavior: 'instant' });
    }

    track.style.removeProperty('scroll-snap-type');
    if (lockOverflow) {
      overflowUnlockFrameA = requestAnimationFrame(() => {
        overflowUnlockFrameB = requestAnimationFrame(() => {
          track.style.removeProperty('overflow-x');
        });
      });
    }
  }

  function scrollToSlide(targetSlide) {
    const targetLeft = Math.max(0, getSlideCenterOffset(targetSlide));
    pendingTargetDomIdx = Number(targetSlide.dataset.slideIndex);
    pendingTargetScrollLeft = Math.round(track.scrollLeft);
    updateMarkerCurrent(pendingTargetDomIdx);

    if (Math.abs(targetLeft - track.scrollLeft) < 2) {
      pendingTargetDomIdx = null;
      pendingTargetScrollLeft = null;
      onScrollSettled(true);
      return;
    }

    track.scrollTo({
      left: targetLeft,
      behavior: scrollBehavior(),
    });
  }

  function stepCarousel(direction) {
    hasInteracted = true;
    if (isMarkerResetInFlight) {
      pendingReplayDirection = direction;
      return;
    }

    const visualSlides = getVisualSlides();
    const baseSlide =
      pendingTargetDomIdx !== null
        ? slides[pendingTargetDomIdx]
        : getNearestSlide();
    const visualIdx = visualSlides.indexOf(baseSlide);
    if (visualIdx === -1) return;

    const delta = direction === 'next' ? 1 : -1;
    const nextVisualIdx = visualIdx + delta;
    if (nextVisualIdx < 0 || nextVisualIdx >= visualSlides.length) {
      return;
    }
    scrollToSlide(visualSlides[nextVisualIdx]);
  }

  function onScrollSettled(forceAnnounce = false) {
    // Ignore settles that belong to an earlier scroll before the requested scroll moves
    if (
      pendingTargetScrollLeft !== null &&
      Math.round(track.scrollLeft) === pendingTargetScrollLeft
    ) {
      return;
    }

    const nearest = getNearestSlide();
    const domIdx = Number(nearest.dataset.slideIndex);

    // Ignore scrollend belonging to an earlier scroll when another target is still in flight
    if (
      pendingTargetDomIdx !== null &&
      domIdx !== pendingTargetDomIdx &&
      Math.abs(getSlideCenterOffset(slides[pendingTargetDomIdx]) - track.scrollLeft) > 8
    ) {
      return;
    }

    const slideChanged = domIdx !== settledDomIdx;
    settledDomIdx = domIdx;
    pendingTargetDomIdx = null;
    pendingTargetScrollLeft = null;

    updateMarkerCurrent(domIdx);
    updateFiniteButtonStates(domIdx);

    const shouldSkipOverflowLock = isMarkerResetInFlight || pendingReplayDirection !== null;
    isMarkerResetInFlight = false;

    if (isLooping) {
      const currentProp = track.style.getPropertyValue('--current');
      if (currentProp !== String(domIdx)) {
        applyParkingWithCompensation(domIdx, {
          lockOverflow: !shouldSkipOverflowLock,
        });
      }
    }

    if ((slideChanged || forceAnnounce) && hasInteracted && statusEl) {
      statusEl.textContent = STRINGS.statusAnnouncement(domIdx + 1, total);
    }

    if (pendingReplayDirection) {
      const replayDir = pendingReplayDirection;
      pendingReplayDirection = null;
      stepCarousel(replayDir);
    }
  }

  prevBtn.addEventListener('click', () => stepCarousel('previous'));
  nextBtn.addEventListener('click', () => stepCarousel('next'));

  markers.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      hasInteracted = true;
      if (idx === settledDomIdx && pendingTargetDomIdx === null) return;

      if (isLooping) {
        isMarkerResetInFlight = true;
        applyParkingWithCompensation('initial', { lockOverflow: false });
      }
      scrollToSlide(slides[idx]);
    });
  });

  track.addEventListener(
    'scroll',
    () => {
      if (pendingTargetDomIdx === null) {
        hasInteracted = true;
        if (!scrollRafId) {
          scrollRafId = requestAnimationFrame(() => {
            scrollRafId = 0;
            if (pendingTargetDomIdx !== null) return;
            const nearest = getNearestSlide();
            updateMarkerCurrent(Number(nearest.dataset.slideIndex));
          });
        }
      }

      if (!('onscrollend' in window)) {
        clearTimeout(scrollEndFallbackTimer);
        scrollEndFallbackTimer = setTimeout(() => onScrollSettled(false), 120);
      }
    },
    { passive: true }
  );

  if ('onscrollend' in window) {
    track.addEventListener('scrollend', () => onScrollSettled(false));
  }

  // Initial sync (status region stays empty on load)
  updateMarkerCurrent(0);
  updateFiniteButtonStates(0);
  if (isLooping) {
    applyParkingWithCompensation(0, { lockOverflow: false });
    // Center slide 0 at start after initial parking
    track.scrollTo({ left: Math.max(0, getSlideCenterOffset(slides[0])), behavior: 'instant' });
  }
}

async function initTastemonialsSection() {
  const section = document.getElementById('tastemonials');
  const carouselEl = document.getElementById('tastemonials-carousel');
  if (!section || !carouselEl) return;

  const { fromApi, items } = await fetchPublishedTastemonials();
  if (fromApi && items.length === 0) {
    section.hidden = true;
    return;
  }

  const published = items.filter((i) => i && i.published !== false);
  if (published.length === 0) {
    section.hidden = true;
    return;
  }

  initCarousel(carouselEl, published);
}

initHiddenAdminTrigger();
initTastemonialsSection();
