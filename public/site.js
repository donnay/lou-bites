import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getFirestore,
  collection,
  addDoc,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

const isSpanish =
  document.documentElement.lang.toLowerCase().startsWith('es') ||
  window.location.pathname.startsWith('/es');

const TEXT = isSpanish
  ? {
      configUnavailable: 'Configuración de Firebase Hosting no disponible.',
      honeypotSuccess:
        '¡Ya estás en la lista! Te avisaremos tan pronto como las galletas salgan del horno.',
      invalidName:
        'Por favor ingresa tu nombre para saber a quién guardarle una caja.',
      invalidNameAgent: (msg) => `Validación fallida: nombre (${msg})`,
      invalidEmail:
        'Por favor ingresa un correo electrónico válido para recibir tu invitación al Lote #01.',
      invalidEmailAgent: (msg) => `Validación fallida: correo (${msg})`,
      submitting: 'Reservando tu Lugar…',
      waitlistSuccess: (name, craving) =>
        `¡Ya estás en la lista, ${name}! Te avisaremos tan pronto como ${craving} salga del horno.`,
      waitlistError:
        'No pudimos conectar con la lista de espera en este momento. Por favor intenta de nuevo en unos instantes.',
      toastAdded: (cookieName) =>
        `¡Se agregó ${cookieName} a tu lista de degustación!`,
    }
  : {
      configUnavailable: 'Firebase Hosting configuration unavailable.',
      honeypotSuccess:
        "You're on the list! We'll notify you as soon as cookies come out of the oven.",
      invalidName:
        'Please enter your first name so we know who to save a box for.',
      invalidNameAgent: (msg) => `Validation failed: name (${msg})`,
      invalidEmail:
        'Please enter a valid email address to receive your Batch #01 invite.',
      invalidEmailAgent: (msg) => `Validation failed: email (${msg})`,
      submitting: 'Reserving Your Spot…',
      waitlistSuccess: (name, craving) =>
        `You're on the list, ${name}! We'll notify you as soon as ${craving} comes out of the oven.`,
      waitlistError:
        'We could not reach the bakery waitlist right now. Please try again in a moment.',
      toastAdded: (cookieName) =>
        `Added ${cookieName} to your tasting list!`,
    };

// Mobile navigation menu toggle, auto-hiding sticky header fallback, and holiday banner expiration
(function initChrome() {
  const siteHeader = document.querySelector('.site-header');
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');

  function closeMobileMenu() {
    if (!siteHeader || !mobileMenuBtn) return;
    siteHeader.classList.remove('menu-open');
    mobileMenuBtn.setAttribute('aria-expanded', 'false');
  }

  if (mobileMenuBtn && siteHeader) {
    mobileMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = siteHeader.classList.toggle('menu-open');
      mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
    });

    siteHeader.querySelectorAll('.nav-links a').forEach((link) => {
      link.addEventListener('click', closeMobileMenu);
    });

    document.addEventListener('click', (e) => {
      if (
        siteHeader.classList.contains('menu-open') &&
        !siteHeader.contains(e.target)
      ) {
        closeMobileMenu();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && siteHeader.classList.contains('menu-open')) {
        closeMobileMenu();
        mobileMenuBtn.focus();
      }
    });
  }

  if (
    siteHeader &&
    (!window.CSS || !CSS.supports('container-type', 'scroll-state'))
  ) {
    let lastY = window.scrollY;
    window.addEventListener(
      'scroll',
      () => {
        const y = Math.max(
          0,
          Math.min(
            window.scrollY,
            document.documentElement.scrollHeight - window.innerHeight
          )
        );
        if (y === lastY) return;
        siteHeader.classList.toggle(
          'is-hidden',
          y > lastY && y > siteHeader.offsetHeight
        );
        lastY = y;
      },
      { passive: true }
    );
  }

  // Auto-hide temporary holiday break banners after Jan 19, 2027 at noon PT
  if (Date.now() >= Date.parse('2027-01-19T20:00:00Z')) {
    document.querySelectorAll('[data-holiday-until]').forEach((el) => {
      el.hidden = true;
    });
  }
})();

// Lazy Cloud Firestore initialization using Firebase Hosting's reserved init.json
let firestoreDb = null;
async function getFirestoreDb() {
  if (firestoreDb) return firestoreDb;
  const res = await fetch('/__/firebase/init.json');
  if (!res.ok) {
    throw new Error(TEXT.configUnavailable);
  }
  const config = await res.json();
  const app = initializeApp(config);
  const dbId = window.LOU_BITES_DB_ID || undefined;
  firestoreDb = dbId ? getFirestore(app, dbId) : getFirestore(app);
  return firestoreDb;
}

// Native <dialog> story modal controls
const storyModal = document.getElementById('story-modal');
const openStoryBtn = document.getElementById('open-story-btn');
const closeStoryBtn = document.getElementById('close-story-btn');
const modalJoinBtn = document.getElementById('modal-join-btn');

if (storyModal && openStoryBtn && closeStoryBtn && modalJoinBtn) {
  openStoryBtn.addEventListener('click', () => {
    storyModal.showModal();
  });

  closeStoryBtn.addEventListener('click', () => {
    storyModal.close();
  });

  modalJoinBtn.addEventListener('click', () => {
    storyModal.close();
  });

  storyModal.addEventListener('click', (e) => {
    const rect = storyModal.getBoundingClientRect();
    const clickedInDialog =
      rect.top <= e.clientY &&
      e.clientY <= rect.top + rect.height &&
      rect.left <= e.clientX &&
      e.clientX <= rect.left + rect.width;
    if (!clickedInDialog) {
      storyModal.close();
    }
  });
}

// Accessible Waitlist Form Validation & Cloud Firestore Submission (server trigger sends mail)
const waitlistForm = document.getElementById('waitlist-form');
const nameInput = document.getElementById('subscriber-name');
const emailInput = document.getElementById('subscriber-email');
const submitBtn = document.getElementById('waitlist-submit-btn');
const statusEl = document.getElementById('form-status');

if (waitlistForm && nameInput && emailInput && submitBtn && statusEl) {
  function clearFieldError(input) {
    input.removeAttribute('aria-invalid');
    statusEl.textContent = '';
    statusEl.removeAttribute('data-error');
  }

  nameInput.addEventListener('input', () => clearFieldError(nameInput));
  emailInput.addEventListener('input', () => clearFieldError(emailInput));

  waitlistForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const hp = waitlistForm.querySelector('input[name="b_website_hp"]');
    if (hp && hp.value) {
      statusEl.removeAttribute('data-error');
      statusEl.textContent = TEXT.honeypotSuccess;
      waitlistForm.reset();
      return;
    }

    const trimmedName = nameInput.value.trim();
    const trimmedEmail = emailInput.value.trim().toLowerCase();

    if (!trimmedName || !nameInput.validity.valid) {
      const msg = TEXT.invalidName;
      nameInput.setAttribute('aria-invalid', 'true');
      statusEl.setAttribute('data-error', 'true');
      statusEl.textContent = msg;
      nameInput.focus();
      if (e.agentInvoked && typeof e.respondWith === 'function') {
        e.respondWith(Promise.resolve(TEXT.invalidNameAgent(msg)));
      }
      return;
    }

    if (!trimmedEmail || !emailInput.validity.valid) {
      const msg = TEXT.invalidEmail;
      emailInput.setAttribute('aria-invalid', 'true');
      statusEl.setAttribute('data-error', 'true');
      statusEl.textContent = msg;
      emailInput.focus();
      if (e.agentInvoked && typeof e.respondWith === 'function') {
        e.respondWith(Promise.resolve(TEXT.invalidEmailAgent(msg)));
      }
      return;
    }

    const formData = new FormData(waitlistForm);
    const craving = String(
      formData.get('craving') || 'Brown Butter Chocolate Chip'
    );
    const newsletterSubscribed = formData.get('newsletter') === 'true';

    submitBtn.disabled = true;
    const originalBtnText = submitBtn.textContent;
    submitBtn.textContent = TEXT.submitting;

    const submissionPromise = (async () => {
      try {
        const db = await getFirestoreDb();
        await addDoc(collection(db, 'waitlist'), {
          name: trimmedName,
          email: trimmedEmail,
          craving,
          newsletter: newsletterSubscribed,
          createdAt: serverTimestamp(),
        });

        const successMsg = TEXT.waitlistSuccess(trimmedName, craving);
        statusEl.removeAttribute('data-error');
        statusEl.textContent = successMsg;
        waitlistForm.reset();
        return successMsg;
      } catch (err) {
        console.error('Error saving waitlist entry to Firestore:', err);
        const errMsg = TEXT.waitlistError;
        statusEl.setAttribute('data-error', 'true');
        statusEl.textContent = errMsg;
        return errMsg;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    })();

    if (e.agentInvoked && typeof e.respondWith === 'function') {
      e.respondWith(submissionPromise);
    }
  });
}

// Dietary filter pill buttons
const filterChips = document.querySelectorAll('.filter-chip');
if (filterChips.length > 0) {
  filterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      filterChips.forEach((c) => {
        c.classList.remove('active');
        c.setAttribute('aria-pressed', 'false');
      });
      chip.classList.add('active');
      chip.setAttribute('aria-pressed', 'true');
      const filter = chip.dataset.filter;
      document.querySelectorAll('.cookie-card').forEach((card) => {
        if (filter === 'all') {
          card.hidden = false;
        } else {
          const tokens = (card.dataset.diet || '').trim().split(/\s+/);
          card.hidden = !tokens.includes(filter);
        }
      });
    });
  });
}

// Quick-select flavor buttons on cookie cards & toast feedback
const toastEl = document.getElementById('selection-toast');
const toastMsgEl = document.getElementById('selection-toast-msg');
let toastTimer = null;

function triggerToast(cookieName) {
  if (!toastEl) return;
  if (toastMsgEl) {
    toastMsgEl.textContent = TEXT.toastAdded(cookieName);
  }
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('show');
  }, 4000);
}

const selectBtns = document.querySelectorAll('.cookie-select-btn');
if (selectBtns.length > 0) {
  selectBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cookieName = btn.dataset.cookie;
      if (!cookieName) return;
      if (waitlistForm) {
        const radio = waitlistForm.querySelector(
          `input[name="craving"][value="${CSS.escape(cookieName)}"]`
        );
        if (radio) {
          radio.checked = true;
        }
      }
      triggerToast(cookieName);
      const waitlistSection = document.getElementById('waitlist');
      if (waitlistSection) {
        waitlistSection.scrollIntoView({ behavior: 'smooth' });
        nameInput?.focus({ preventScroll: true });
      }
    });
  });
}
