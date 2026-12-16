/**
 * LOUBites Tasty-monials Admin CRUD Client
 * Zero-dependency ES module managing passcode auth and CRUD operations against /api/tastemonials.
 */

const TOKEN_STORAGE_KEY = 'lou_bites_admin_token_v1';

const authCard = document.getElementById('admin-auth-card');
const authForm = document.getElementById('admin-auth-form');
const passcodeInput = document.getElementById('admin-passcode-input');
const unlockBtn = document.getElementById('admin-unlock-btn');
const authStatus = document.getElementById('admin-auth-status');
const signoutBtn = document.getElementById('admin-signout-btn');

const workspace = document.getElementById('admin-workspace');
const editorHeading = document.getElementById('admin-editor-heading');
const crudForm = document.getElementById('tastemonial-form');
const quoteInput = document.getElementById('tm-quote');
const quoteCount = document.getElementById('tm-quote-count');
const quoteEsInput = document.getElementById('tm-quote-es');
const quoteEsCount = document.getElementById('tm-quote-es-count');
const firstNameInput = document.getElementById('tm-first-name');
const lastInitialInput = document.getElementById('tm-last-initial');
const authorPreview = document.getElementById('tm-author-preview');
const flavorSelect = document.getElementById('tm-flavor');
const publishedCheckbox = document.getElementById('tm-published');
const submitBtn = document.getElementById('tm-submit-btn');
const cancelEditBtn = document.getElementById('tm-cancel-btn');
const formStatus = document.getElementById('admin-form-status');

const listEl = document.getElementById('admin-list');
const listSummaryEl = document.getElementById('admin-list-summary');
const seededPillEl = document.getElementById('admin-seeded-pill');

const jsonPreEl = document.getElementById('admin-json-pre');
const copyJsonBtn = document.getElementById('admin-copy-json-btn');
const downloadJsonBtn = document.getElementById('admin-download-json-btn');
const jsonStatusEl = document.getElementById('admin-json-status');
const importForm = document.getElementById('admin-import-form');
const importTextarea = document.getElementById('admin-import-textarea');
const importBtn = document.getElementById('admin-import-btn');

const deleteDialog = document.getElementById('admin-delete-dialog');
const deleteCloseBtn = document.getElementById('admin-delete-close');
const deleteCancelBtn = document.getElementById('admin-delete-cancel');
const deleteConfirmBtn = document.getElementById('admin-delete-confirm');
const deletePreviewEl = document.getElementById('admin-delete-preview');

let currentDoc = { version: 1, updatedAt: '', seeded: true, items: [] };
let editingId = null;
let pendingDeleteId = null;

function getToken() {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function setToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function setFormFeedback(el, message, isError = false) {
  if (!el) return;
  el.textContent = message;
  el.dataset.error = isError ? 'true' : 'false';
}

function showGate(message = '', isError = false) {
  authCard.hidden = false;
  workspace.hidden = true;
  signoutBtn.hidden = true;
  setFormFeedback(authStatus, message, isError);
  if (passcodeInput) {
    passcodeInput.value = '';
    passcodeInput.focus();
  }
}

function showWorkspace() {
  authCard.hidden = true;
  workspace.hidden = false;
  signoutBtn.hidden = false;
  setFormFeedback(authStatus, '');
}

function updateCharCounts() {
  quoteCount.textContent = `${quoteInput.value.length} / 360`;
  quoteEsCount.textContent = `${quoteEsInput.value.length} / 360`;
}

function formatPreviewAuthor(firstRaw, initialRaw) {
  const first = firstRaw.replace(/\.+$/, '').trim() || 'Firstname';
  const initLetters = initialRaw.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '');
  if (!initLetters) {
    return `— ${first}`;
  }
  return `— ${first} ${initLetters[0].toUpperCase()}.`;
}

function updateAuthorPreview() {
  authorPreview.textContent = formatPreviewAuthor(
    firstNameInput.value,
    lastInitialInput.value
  );
}

function parseAuthorParts(authorStr) {
  const cleaned = String(authorStr || '').trim();
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length <= 1) {
    return { firstName: cleaned, lastInitial: '' };
  }
  const firstName = tokens[0];
  const lastToken = tokens[tokens.length - 1].replace(/\.+$/, '');
  const lastInitial = lastToken ? lastToken[0].toUpperCase() : '';
  return { firstName, lastInitial };
}

function resetEditor() {
  editingId = null;
  editorHeading.textContent = 'Add New Tasty-monial';
  submitBtn.textContent = 'Add Tasty-monial';
  cancelEditBtn.hidden = true;
  crudForm.reset();
  publishedCheckbox.checked = true;
  updateCharCounts();
  updateAuthorPreview();
}

function startEdit(item) {
  editingId = item.id;
  editorHeading.textContent = `Edit Tasty-monial (${item.author})`;
  submitBtn.textContent = 'Save Changes';
  cancelEditBtn.hidden = false;

  quoteInput.value = item.quote || '';
  quoteEsInput.value = item.quoteEs || '';
  const parts = parseAuthorParts(item.author);
  firstNameInput.value = parts.firstName;
  lastInitialInput.value = parts.lastInitial;

  // Select matching flavor option if present, otherwise default blank
  const flavorVal = item.flavor || '';
  const hasOption = Array.from(flavorSelect.options).some(
    (opt) => opt.value === flavorVal
  );
  if (!hasOption && flavorVal) {
    const customOpt = document.createElement('option');
    customOpt.value = flavorVal;
    customOpt.textContent = flavorVal;
    flavorSelect.appendChild(customOpt);
  }
  flavorSelect.value = flavorVal;
  publishedCheckbox.checked = item.published !== false;

  updateCharCounts();
  updateAuthorPreview();
  setFormFeedback(formStatus, '');
  quoteInput.focus();
}

async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`/api/tastemonials${path}`, {
    ...options,
    headers,
  });
  const data = await res.json().catch(() => ({}));

  if (res.status === 401) {
    setToken('');
    showGate(data.error || 'Session expired. Please re-enter your passcode.', true);
    const err = new Error(data.error || 'Unauthorized');
    err.handledAuth = true;
    throw err;
  }

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function renderDocument(doc) {
  currentDoc = doc;
  const items = Array.isArray(doc.items) ? doc.items : [];
  const publishedCount = items.filter((i) => i.published !== false).length;

  listSummaryEl.textContent = `${items.length} total • ${publishedCount} published`;
  seededPillEl.hidden = !doc.seeded;

  // Pretty-print Firebase JSON
  jsonPreEl.textContent = JSON.stringify(
    {
      version: doc.version || 1,
      updatedAt: doc.updatedAt || '',
      items,
    },
    null,
    2
  );

  if (items.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'admin-empty';
    empty.textContent =
      'No tasty-monials stored yet. Add one on the left to display the storefront carousel.';
    listEl.replaceChildren(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  items.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = `admin-item${item.published === false ? ' admin-item-draft' : ''}`;

    const topRow = document.createElement('div');
    topRow.className = 'admin-item-top';

    const metaWrap = document.createElement('div');
    metaWrap.className = 'admin-item-meta';

    const authorEl = document.createElement('strong');
    authorEl.textContent = `— ${item.author}`;
    metaWrap.appendChild(authorEl);

    if (item.flavor) {
      const flavorEl = document.createElement('span');
      flavorEl.className = 'tastemonial-flavor';
      flavorEl.textContent = item.flavor;
      metaWrap.appendChild(flavorEl);
    }

    const statusBadge = document.createElement('span');
    statusBadge.className = `admin-status-pill ${
      item.published === false ? 'admin-pill-draft' : 'admin-pill-live'
    }`;
    statusBadge.textContent = item.published === false ? 'Hidden' : 'Published';
    metaWrap.appendChild(statusBadge);

    topRow.appendChild(metaWrap);

    const quoteEl = document.createElement('blockquote');
    quoteEl.className = 'admin-item-quote';
    quoteEl.textContent = `“${item.quote}”`;

    li.append(topRow, quoteEl);

    if (item.quoteEs) {
      const esEl = document.createElement('p');
      esEl.className = 'admin-item-quote-es';
      esEl.textContent = `ES: “${item.quoteEs}”`;
      li.appendChild(esEl);
    }

    const actions = document.createElement('div');
    actions.className = 'admin-item-actions';

    const upBtn = document.createElement('button');
    upBtn.type = 'button';
    upBtn.className = 'btn-secondary admin-xs-btn';
    upBtn.textContent = '↑';
    upBtn.setAttribute('aria-label', `Move ${item.author} up`);
    upBtn.disabled = index === 0;
    upBtn.addEventListener('click', () => moveItem(index, -1));

    const downBtn = document.createElement('button');
    downBtn.type = 'button';
    downBtn.className = 'btn-secondary admin-xs-btn';
    downBtn.textContent = '↓';
    downBtn.setAttribute('aria-label', `Move ${item.author} down`);
    downBtn.disabled = index === items.length - 1;
    downBtn.addEventListener('click', () => moveItem(index, 1));

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn-secondary admin-xs-btn';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => startEdit(item));

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'btn-secondary admin-xs-btn';
    toggleBtn.textContent = item.published === false ? 'Publish' : 'Hide';
    toggleBtn.addEventListener('click', () => togglePublished(item));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-secondary admin-xs-btn admin-xs-danger';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => promptDelete(item));

    actions.append(upBtn, downBtn, editBtn, toggleBtn, delBtn);
    li.appendChild(actions);
    fragment.appendChild(li);
  });

  listEl.replaceChildren(fragment);
}

async function loadAllTastemonials() {
  const doc = await apiRequest('?all=1');
  renderDocument(doc);
}

async function moveItem(index, delta) {
  const targetIdx = index + delta;
  const items = [...currentDoc.items];
  if (targetIdx < 0 || targetIdx >= items.length) return;
  const [moved] = items.splice(index, 1);
  items.splice(targetIdx, 0, moved);

  try {
    const res = await apiRequest('/bulk', {
      method: 'PUT',
      body: JSON.stringify({ items }),
    });
    renderDocument(res.document);
    setFormFeedback(formStatus, 'Order updated.');
  } catch (err) {
    if (!err.handledAuth) {
      setFormFeedback(formStatus, err.message, true);
    }
  }
}

async function togglePublished(item) {
  try {
    const res = await apiRequest(`/${encodeURIComponent(item.id)}`, {
      method: 'PUT',
      body: JSON.stringify({ published: item.published === false }),
    });
    renderDocument(res.document);
    setFormFeedback(
      formStatus,
      res.item.published ? 'Tasty-monial published.' : 'Tasty-monial hidden.'
    );
  } catch (err) {
    if (!err.handledAuth) {
      setFormFeedback(formStatus, err.message, true);
    }
  }
}

function promptDelete(item) {
  pendingDeleteId = item.id;
  deletePreviewEl.textContent = `${item.author}: “${item.quote}”`;
  deleteDialog.showModal();
}

async function confirmDelete() {
  if (!pendingDeleteId) return;
  const idToDelete = pendingDeleteId;
  deleteConfirmBtn.disabled = true;
  try {
    const res = await apiRequest(`/${encodeURIComponent(idToDelete)}`, {
      method: 'DELETE',
    });
    if (editingId === idToDelete) {
      resetEditor();
    }
    deleteDialog.close();
    pendingDeleteId = null;
    renderDocument(res.document);
    setFormFeedback(formStatus, 'Tasty-monial deleted.');
  } catch (err) {
    if (!err.handledAuth) {
      setFormFeedback(formStatus, err.message, true);
    }
  } finally {
    deleteConfirmBtn.disabled = false;
  }
}

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const passcode = passcodeInput.value.trim();
  if (!passcode) {
    setFormFeedback(authStatus, 'Please enter your admin passcode.', true);
    passcodeInput.focus();
    return;
  }

  unlockBtn.disabled = true;
  setFormFeedback(authStatus, 'Verifying passcode…');

  try {
    const res = await fetch('/api/tastemonials/auth', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ passcode }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.token) {
      throw new Error(data.error || 'Authentication failed.');
    }
    setToken(data.token);
    showWorkspace();
    await loadAllTastemonials();
  } catch (err) {
    setFormFeedback(authStatus, err.message || 'Authentication failed.', true);
  } finally {
    unlockBtn.disabled = false;
  }
});

signoutBtn.addEventListener('click', () => {
  setToken('');
  resetEditor();
  showGate('Signed out.');
});

crudForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  setFormFeedback(formStatus, '');

  const payload = {
    quote: quoteInput.value.trim(),
    quoteEs: quoteEsInput.value.trim(),
    firstName: firstNameInput.value.trim(),
    lastInitial: lastInitialInput.value.trim(),
    flavor: flavorSelect.value.trim(),
    published: publishedCheckbox.checked,
  };

  if (payload.quote.length < 5) {
    setFormFeedback(formStatus, 'English quote must be at least 5 characters.', true);
    quoteInput.focus();
    return;
  }
  if (payload.firstName.length < 2) {
    setFormFeedback(formStatus, 'Please enter a first name.', true);
    firstNameInput.focus();
    return;
  }

  submitBtn.disabled = true;
  try {
    if (editingId) {
      const res = await apiRequest(`/${encodeURIComponent(editingId)}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      renderDocument(res.document);
      resetEditor();
      setFormFeedback(formStatus, 'Tasty-monial updated and saved to Firebase.');
    } else {
      const res = await apiRequest('', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      renderDocument(res.document);
      resetEditor();
      setFormFeedback(formStatus, 'Tasty-monial added and saved to Firebase.');
    }
  } catch (err) {
    if (!err.handledAuth) {
      setFormFeedback(formStatus, err.message, true);
    }
  } finally {
    submitBtn.disabled = false;
  }
});

cancelEditBtn.addEventListener('click', () => {
  resetEditor();
  setFormFeedback(formStatus, '');
});

quoteInput.addEventListener('input', updateCharCounts);
quoteEsInput.addEventListener('input', updateCharCounts);
firstNameInput.addEventListener('input', updateAuthorPreview);
lastInitialInput.addEventListener('input', updateAuthorPreview);

copyJsonBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(jsonPreEl.textContent || '');
    jsonStatusEl.textContent = 'Copied JSON to clipboard.';
  } catch {
    jsonStatusEl.textContent = 'Unable to copy automatically; copy from the box below.';
  }
});

downloadJsonBtn.addEventListener('click', () => {
  const blob = new Blob([jsonPreEl.textContent || '{}'], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tasty-monials.json';
  a.click();
  URL.revokeObjectURL(url);
  jsonStatusEl.textContent = 'Downloaded tasty-monials.json.';
});

importForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const raw = importTextarea.value.trim();
  if (!raw) return;

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    jsonStatusEl.textContent = 'Invalid JSON syntax.';
    return;
  }
  const items = Array.isArray(parsed) ? parsed : parsed?.items;
  if (!Array.isArray(items)) {
    jsonStatusEl.textContent = 'JSON must be an array or an object with an "items" array.';
    return;
  }

  importBtn.disabled = true;
  jsonStatusEl.textContent = 'Saving JSON to Firebase…';
  try {
    const res = await apiRequest('/bulk', {
      method: 'PUT',
      body: JSON.stringify({ items }),
    });
    renderDocument(res.document);
    importTextarea.value = '';
    resetEditor();
    jsonStatusEl.textContent = 'Replaced Firestore JSON successfully.';
  } catch (err) {
    if (!err.handledAuth) {
      jsonStatusEl.textContent = err.message;
    }
  } finally {
    importBtn.disabled = false;
  }
});

deleteCloseBtn.addEventListener('click', () => {
  pendingDeleteId = null;
  deleteDialog.close();
});
deleteCancelBtn.addEventListener('click', () => {
  pendingDeleteId = null;
  deleteDialog.close();
});
deleteDialog.addEventListener('click', (event) => {
  if (event.target === deleteDialog) {
    pendingDeleteId = null;
    deleteDialog.close();
  }
});
deleteConfirmBtn.addEventListener('click', confirmDelete);

// Initialize session on page load
(async function init() {
  updateCharCounts();
  updateAuthorPreview();

  const token = getToken();
  if (!token) {
    showGate();
    return;
  }

  try {
    showWorkspace();
    await loadAllTastemonials();
  } catch (err) {
    if (!err.handledAuth) {
      showGate(err.message || 'Could not load tasty-monials.', true);
    }
  }
})();
