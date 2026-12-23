import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';
import {
  DEFAULT_PRODUCTS,
  DEFAULT_SETTINGS,
  AVAILABLE_IMAGES,
  ORDER_STATUSES,
  OperationType,
  BOOTSTRAP_ADMIN_EMAIL,
  handleFirestoreError,
  normalizePhone,
  toBnDigits,
  formatBDT,
  formatDateBn,
} from '/public-defaults.js';

const TAB_TITLES = {
  dashboard: 'ড্যাশবোর্ড',
  orders: 'অর্ডারসমূহ',
  products: 'প্রোডাক্টসমূহ',
  settings: 'স্টোর সেটিংস',
  admins: 'এডমিন অ্যাক্সেস',
};

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const VALID_PHONE_RE = /^(?:\+?88)?01[3-9][0-9]{8}$/;

let app = null;
let auth = null;
let db = null;
let googleProvider = null;

const state = {
  user: null,
  isAdmin: false,
  activeTab: 'dashboard',
  orders: [],
  products: [],
  settings: cloneSettings(DEFAULT_SETTINGS),
  admins: [],
  orderFilter: 'all',
  orderSearch: '',
  editingOrderId: null,
  confirmAction: null,
  dataLoaded: false,
};

const $ = (id) => document.getElementById(id);

function cloneSettings(src) {
  const s = src || {};
  return {
    maintenance: Boolean(s.maintenance),
    deliveryCharge: Number.isFinite(Number(s.deliveryCharge)) ? Number(s.deliveryCharge) : 100,
    content: {
      bannerText: String(s.content?.bannerText ?? DEFAULT_SETTINGS.content.bannerText),
      catalogTitle: String(s.content?.catalogTitle ?? DEFAULT_SETTINGS.content.catalogTitle),
      mainLogo: String(s.content?.mainLogo ?? s.branding?.logoUrl ?? DEFAULT_SETTINGS.content.mainLogo),
      supportPhone: String(s.content?.supportPhone ?? DEFAULT_SETTINGS.content.supportPhone),
    },
    branding: {
      logoUrl: String(s.branding?.logoUrl ?? s.content?.mainLogo ?? DEFAULT_SETTINGS.branding.logoUrl),
    },
    sections: {
      topBanner: Boolean(s.sections?.topBanner ?? DEFAULT_SETTINGS.sections.topBanner),
      hero: Boolean(s.sections?.hero ?? DEFAULT_SETTINGS.sections.hero),
      kuasha: Boolean(s.sections?.kuasha ?? DEFAULT_SETTINGS.sections.kuasha),
      about: Boolean(s.sections?.about ?? DEFAULT_SETTINGS.sections.about),
      quality: Boolean(s.sections?.quality ?? DEFAULT_SETTINGS.sections.quality),
    },
    integrations: {
      meta: {
        enabled: Boolean(s.integrations?.meta?.enabled),
        pixelId: String(s.integrations?.meta?.pixelId ?? ''),
      },
      tiktok: {
        enabled: Boolean(s.integrations?.tiktok?.enabled),
        pixelId: String(s.integrations?.tiktok?.pixelId ?? ''),
      },
    },
  };
}

function safeImageUrl(raw) {
  const str = String(raw || '').trim();
  if (!str) return '/assets/WEBP/960.webp';
  if (str.startsWith('http://') || str.startsWith('https://') || str.startsWith('/')) {
    return str;
  }
  if (/^[a-zA-Z0-9_./-]+$/.test(str) && !str.includes('..')) {
    return `/${str}`;
  }
  return '/assets/WEBP/960.webp';
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (val == null || val === false) continue;
    if (key === 'className') node.className = val;
    else if (key === 'textContent') node.textContent = val;
    else if (key === 'style') node.setAttribute('style', val);
    else if (key.startsWith('on') && typeof val === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), val);
    } else if (key === 'checked') node.checked = Boolean(val);
    else if (key === 'disabled') node.disabled = Boolean(val);
    else node.setAttribute(key, String(val));
  }
  for (const child of children) {
    if (child == null || child === false) continue;
    if (typeof child === 'string' || typeof child === 'number') {
      node.appendChild(document.createTextNode(String(child)));
    } else {
      node.appendChild(child);
    }
  }
  return node;
}

function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

let toastTimer = null;
function showToast(msg, type = 'info') {
  const toast = $('toast');
  toast.textContent = msg;
  toast.className = `toast${type === 'ok' ? ' ok' : type === 'err' ? ' err' : ''}`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.add('hidden');
  }, 3600);
}

function openModal(id) {
  const m = $(id);
  if (m) m.classList.remove('hidden');
}

function closeModal(id) {
  const m = $(id);
  if (m) m.classList.add('hidden');
}

function askConfirm(title, text, onYes) {
  $('confirm-title').textContent = title;
  $('confirm-text').textContent = text;
  state.confirmAction = onYes;
  openModal('confirm-modal');
}

function broadcastProductsUpdated() {
  try {
    localStorage.setItem('admin_products_updated', String(Date.now()));
  } catch { /* ignore storage restrictions */ }
  try {
    const ch = new BroadcastChannel('store_sync');
    ch.postMessage({ type: 'products_updated', ts: Date.now() });
    ch.close();
  } catch { /* ignore */ }
}

function broadcastSettingsUpdated(settingsObj) {
  const cleanPayload = cloneSettings(settingsObj);
  try {
    localStorage.setItem('serakhabar_admin_settings', JSON.stringify(cleanPayload));
    localStorage.setItem('admin_settings_updated', String(Date.now()));
  } catch { /* ignore */ }
  try {
    const ch = new BroadcastChannel('serakhabar_settings_sync');
    ch.postMessage({ type: 'settings_updated', settings: cleanPayload, ts: Date.now() });
    ch.close();
  } catch { /* ignore */ }
}

function createStatusBadge(statusKey) {
  const st = ORDER_STATUSES[statusKey] || ORDER_STATUSES.pending;
  return el(
    'span',
    {
      className: 'status-badge',
      style: `background:${st.bg};color:${st.color};`,
    },
    [
      el('span', { className: 'status-dot', style: `background:${st.dot};` }),
      st.label,
    ]
  );
}

function toTimestampMs(val) {
  if (!val) return 0;
  if (typeof val.toMillis === 'function') return val.toMillis();
  if (typeof val.toDate === 'function') return val.toDate().getTime();
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? 0 : d.getTime();
}

function csvSafeCell(value) {
  let str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

// ---------- Firebase Bootstrap ----------
async function initFirebase() {
  const res = await fetch('/firebase-applet-config.json', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('Firebase কনফিগারেশন ফাইল পাওয়া যায়নি।');
  }
  const cfg = await res.json();
  app = initializeApp(cfg);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
  db = cfg.firestoreDatabaseId ? getFirestore(app, cfg.firestoreDatabaseId) : getFirestore(app);

  // One-time connectivity sanity check against public settings doc
  try {
    await getDocFromServer(doc(db, 'settings', 'store'));
  } catch (err) {
    const msg = String(err?.message || '');
    if (msg.toLowerCase().includes('offline') || msg.toLowerCase().includes('client is offline')) {
      showToast('ইন্টারনেট বা Firebase সংযোগে সমস্যা হচ্ছে।', 'err');
    }
  }
}

async function checkAdminAccess(user) {
  if (!user) return false;
  if (user.emailVerified && user.email === BOOTSTRAP_ADMIN_EMAIL) {
    return true;
  }
  if (!user.emailVerified) {
    return false;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (err) {
    console.warn('Admin doc check failed:', err?.message || err);
    return false;
  }
}

function showAuthScreen({ errorText = '', showSignOut = false, desc = '' } = {}) {
  $('admin-shell').classList.add('hidden');
  $('auth-screen').classList.remove('hidden');
  if (desc) $('auth-desc').textContent = desc;
  const errBox = $('auth-error');
  if (errorText) {
    errBox.textContent = errorText;
    errBox.classList.remove('hidden');
  } else {
    errBox.textContent = '';
    errBox.classList.add('hidden');
  }
  $('auth-signout-btn').classList.toggle('hidden', !showSignOut);
}

function showAdminShell(user) {
  $('auth-screen').classList.add('hidden');
  $('admin-shell').classList.remove('hidden');
  $('admin-email-label').textContent = user.email || user.displayName || user.uid;
  $('bootstrap-admin-label').textContent = BOOTSTRAP_ADMIN_EMAIL;
}

// ---------- Data Loading ----------
async function safeFirestoreCall(fn, opType, path) {
  try {
    return await fn();
  } catch (err) {
    try {
      handleFirestoreError(err, opType, path, auth);
    } catch {
      // Logged structured error via handleFirestoreError; rethrow clean error for toast
      throw err;
    }
  }
}

async function loadOrders() {
  const wrap = $('orders-table-wrap');
  const recentWrap = $('recent-orders-wrap');
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(200));
  const snap = await safeFirestoreCall(() => getDocs(q), OperationType.LIST, 'orders');
  state.orders = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
  renderDashboard();
  renderOrders();
  if (!wrap.children.length && !recentWrap.children.length) {
    renderDashboard();
  }
}

async function loadProducts() {
  const q = query(collection(db, 'products'), limit(100));
  const snap = await safeFirestoreCall(() => getDocs(q), OperationType.LIST, 'products');
  state.products = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => Number(a.sortOrder ?? 999) - Number(b.sortOrder ?? 999));
  renderProducts();
  renderDashboard();
}

async function loadSettings() {
  const snap = await safeFirestoreCall(
    () => getDoc(doc(db, 'settings', 'store')),
    OperationType.GET,
    'settings/store'
  );
  if (snap.exists()) {
    state.settings = cloneSettings(snap.data());
  } else {
    state.settings = cloneSettings(DEFAULT_SETTINGS);
  }
  populateSettingsForm();
}

async function loadAdmins() {
  const q = query(collection(db, 'admins'), limit(50));
  const snap = await safeFirestoreCall(() => getDocs(q), OperationType.LIST, 'admins');
  state.admins = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
  renderAdmins();
}

async function loadAllData() {
  const btn = $('refresh-btn');
  btn.disabled = true;
  btn.textContent = 'লোড হচ্ছে...';
  try {
    await Promise.all([loadProducts(), loadOrders(), loadSettings(), loadAdmins()]);
    state.dataLoaded = true;
  } catch (err) {
    const code = err?.code || '';
    if (code === 'permission-denied') {
      showToast('অনুমতি নেই। সঠিক এডমিন অ্যাকাউন্ট দিয়ে সাইন ইন করেছেন কিনা দেখুন।', 'err');
    } else {
      showToast('ডাটা লোড করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।', 'err');
    }
  } finally {
    btn.disabled = false;
    btn.textContent = 'রিফ্রেশ করুন';
  }
}

// ---------- Tab Switching ----------
function switchTab(tabKey) {
  if (!TAB_TITLES[tabKey]) return;
  state.activeTab = tabKey;
  $('page-title').textContent = TAB_TITLES[tabKey];
  document.querySelectorAll('.nav-btn[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabKey);
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('hidden', panel.id !== `tab-${tabKey}`);
  });
}

// ---------- Render: Dashboard ----------
function estimateOrderCost(order) {
  const costMap = new Map();
  for (const p of state.products) {
    costMap.set(p.id, Number(p.costPrice) || 0);
  }
  let cost = 0;
  for (const item of order.items || []) {
    const unitCost = costMap.get(item.productId) || 0;
    cost += unitCost * (Number(item.quantity) || 0);
  }
  return cost;
}

function renderDashboard() {
  const orders = state.orders;
  const counts = { pending: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0 };
  let revenue = 0;
  let totalCost = 0;

  for (const o of orders) {
    const st = o.status && counts[o.status] !== undefined ? o.status : 'pending';
    counts[st] += 1;
    if (st !== 'cancelled') {
      const subtotal = Number(o.subtotal) || 0;
      revenue += Number(o.total) || subtotal;
      totalCost += estimateOrderCost(o);
    }
  }

  const profit = Math.max(0, revenue - totalCost - orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + (Number(o.delivery) || 0), 0));

  $('kpi-total-orders').textContent = toBnDigits(orders.length);
  $('kpi-pending-orders').textContent = toBnDigits(counts.pending);
  $('kpi-delivered-orders').textContent = toBnDigits(counts.delivered);
  $('kpi-revenue').textContent = formatBDT(revenue);
  $('kpi-profit').textContent = `আনুমানিক লাভ: ${formatBDT(profit)}`;
  $('pending-count-pill').textContent = toBnDigits(counts.pending);

  // Breakdown bars
  const bd = $('status-breakdown');
  clear(bd);
  const total = Math.max(1, orders.length);
  for (const [key, meta] of Object.entries(ORDER_STATUSES)) {
    const c = counts[key] || 0;
    const pct = Math.round((c / total) * 100);
    bd.appendChild(
      el('div', { className: 'bd-row' }, [
        el('strong', { textContent: meta.label }),
        el('div', { className: 'bd-track' }, [
          el('div', {
            className: 'bd-fill',
            style: `width:${orders.length ? pct : 0}%;background:${meta.dot};`,
          }),
        ]),
        el('span', { textContent: `${toBnDigits(c)} টি`, style: 'text-align:right;font-weight:700;' }),
      ])
    );
  }

  // Recent orders
  const recentWrap = $('recent-orders-wrap');
  clear(recentWrap);
  if (!orders.length) {
    recentWrap.appendChild(el('div', { className: 'empty', textContent: 'এখনো কোনো অর্ডার আসেনি।' }));
    return;
  }
  recentWrap.appendChild(buildOrdersTable(orders.slice(0, 8), true));
}

// ---------- Render: Orders ----------
function getFilteredOrders() {
  const q = state.orderSearch.trim().toLowerCase();
  const qPhone = normalizePhone(q);
  return state.orders.filter((o) => {
    if (state.orderFilter !== 'all' && o.status !== state.orderFilter) return false;
    if (!q) return true;
    const name = String(o.customerName || '').toLowerCase();
    const ref = String(o.orderRef || '').toLowerCase();
    const phone = normalizePhone(o.phone || '');
    return name.includes(q) || ref.includes(q) || (qPhone && phone.includes(qPhone));
  });
}

function buildOrdersTable(list, compact = false) {
  const headCols = compact
    ? ['রেফারেন্স', 'গ্রাহক', 'মোবাইল', 'মোট', 'স্ট্যাটাস', 'অ্যাকশন']
    : ['রেফারেন্স', 'তারিখ', 'গ্রাহক ও ঠিকানা', 'পণ্যসমূহ', 'মোট', 'স্ট্যাটাস', 'অ্যাকশন'];

  const thead = el('thead', {}, [
    el('tr', {}, headCols.map((h) => el('th', { textContent: h }))),
  ]);

  const tbody = el('tbody');
  for (const o of list) {
    const itemsText = (o.items || [])
      .map((it) => `${it.name || it.productId} × ${toBnDigits(it.quantity || 1)}`)
      .join(', ');

    const rowChildren = [
      el('td', {}, [el('strong', { textContent: o.orderRef || o.id })]),
    ];

    if (!compact) {
      rowChildren.push(el('td', { textContent: formatDateBn(o.createdAt), style: 'font-size:12px;color:var(--muted);white-space:nowrap;' }));
      rowChildren.push(
        el('td', {}, [
          el('div', { textContent: o.customerName || '—', style: 'font-weight:700;' }),
          el('div', { textContent: o.phone || '—', style: 'font-size:12px;color:var(--accent);font-weight:600;' }),
          el('div', { textContent: [o.address, o.thana, o.district].filter(Boolean).join(', '), style: 'font-size:12px;color:var(--muted);max-width:240px;' }),
        ])
      );
      rowChildren.push(el('td', { textContent: itemsText || '—', style: 'font-size:13px;max-width:220px;' }));
    } else {
      rowChildren.push(el('td', { textContent: o.customerName || '—' }));
      rowChildren.push(el('td', { textContent: o.phone || '—' }));
    }

    rowChildren.push(el('td', { textContent: formatBDT(o.total), style: 'font-weight:800;white-space:nowrap;' }));
    rowChildren.push(el('td', {}, [createStatusBadge(o.status)]));
    rowChildren.push(
      el('td', {}, [
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          textContent: 'বিস্তারিত',
          onClick: () => openOrderModal(o.id),
        }),
      ])
    );

    tbody.appendChild(el('tr', {}, rowChildren));
  }

  return el('table', {}, [thead, tbody]);
}

function renderOrders() {
  // Status filter chips
  const chips = $('order-status-chips');
  clear(chips);
  const counts = { all: state.orders.length };
  for (const k of Object.keys(ORDER_STATUSES)) counts[k] = 0;
  for (const o of state.orders) {
    if (counts[o.status] !== undefined) counts[o.status] += 1;
  }

  const chipItems = [
    { key: 'all', label: `সব (${toBnDigits(counts.all)})` },
    ...Object.entries(ORDER_STATUSES).map(([k, m]) => ({
      key: k,
      label: `${m.label} (${toBnDigits(counts[k] || 0)})`,
    })),
  ];

  for (const item of chipItems) {
    chips.appendChild(
      el('button', {
        type: 'button',
        className: `chip${state.orderFilter === item.key ? ' active' : ''}`,
        textContent: item.label,
        onClick: () => {
          state.orderFilter = item.key;
          renderOrders();
        },
      })
    );
  }

  const wrap = $('orders-table-wrap');
  clear(wrap);
  const filtered = getFilteredOrders();
  if (!filtered.length) {
    wrap.appendChild(
      el('div', {
        className: 'empty',
        textContent: state.orders.length ? 'খুঁজে পাওয়া কোনো অর্ডার নেই।' : 'এখনো কোনো অর্ডার আসেনি।',
      })
    );
    return;
  }
  wrap.appendChild(buildOrdersTable(filtered, false));
}

function openOrderModal(orderId) {
  const o = state.orders.find((x) => x.id === orderId);
  if (!o) return;
  state.editingOrderId = o.id;
  $('ord-modal-title').textContent = `অর্ডার #${o.orderRef || o.id}`;

  const body = $('order-modal-body');
  clear(body);

  const statusSelect = el('select', { id: 'ord-edit-status', className: 'select' },
    Object.entries(ORDER_STATUSES).map(([k, meta]) => {
      const opt = el('option', { value: k, textContent: `${meta.label} (${meta.en})` });
      if (k === o.status) opt.selected = true;
      return opt;
    })
  );

  const itemsTable = el('table', { style: 'min-width:100%;margin-top:8px;' }, [
    el('thead', {}, [
      el('tr', {}, ['পণ্য', 'পরিমাণ', 'দর', 'মোট'].map((h) => el('th', { textContent: h }))),
    ]),
    el('tbody', {}, (o.items || []).map((it) => {
      const qty = Number(it.quantity) || 1;
      const unit = Number(it.unitPrice) || 0;
      return el('tr', {}, [
        el('td', {}, [
          el('strong', { textContent: it.name || it.productId }),
          it.variant ? el('div', { textContent: it.variant, style: 'font-size:12px;color:var(--muted);' }) : null,
        ]),
        el('td', { textContent: toBnDigits(qty) }),
        el('td', { textContent: formatBDT(unit) }),
        el('td', { textContent: formatBDT(qty * unit), style: 'font-weight:700;' }),
      ]);
    })),
  ]);

  const form = el('div', { className: 'form-grid' }, [
    el('div', { className: 'field' }, [
      el('label', { textContent: 'স্ট্যাটাস' }),
      statusSelect,
    ]),
    el('div', { className: 'field' }, [
      el('label', { textContent: 'অর্ডারের তারিখ' }),
      el('div', { textContent: formatDateBn(o.createdAt), style: 'padding:9px 12px;background:var(--surface-alt);border-radius:10px;border:1px solid var(--line);font-size:13px;' }),
    ]),
    el('div', { className: 'field' }, [
      el('label', { textContent: 'গ্রাহকের নাম' }),
      el('input', { id: 'ord-edit-name', className: 'input', type: 'text', maxlength: '120', value: o.customerName || '' }),
    ]),
    el('div', { className: 'field' }, [
      el('label', { textContent: 'মোবাইল নম্বর' }),
      el('input', { id: 'ord-edit-phone', className: 'input', type: 'text', maxlength: '20', value: o.phone || '' }),
    ]),
    el('div', { className: 'field full' }, [
      el('label', { textContent: 'ডেলিভারি ঠিকানা' }),
      el('textarea', { id: 'ord-edit-address', className: 'textarea', maxlength: '400', textContent: o.address || '' }),
    ]),
    el('div', { className: 'field' }, [
      el('label', { textContent: 'জেলা' }),
      el('input', { id: 'ord-edit-district', className: 'input', type: 'text', maxlength: '80', value: o.district || '' }),
    ]),
    el('div', { className: 'field' }, [
      el('label', { textContent: 'থানা / উপজেলা' }),
      el('input', { id: 'ord-edit-thana', className: 'input', type: 'text', maxlength: '80', value: o.thana || '' }),
    ]),
    el('div', { className: 'field full' }, [
      el('label', { textContent: 'এডমিন নোট' }),
      el('textarea', { id: 'ord-edit-note', className: 'textarea', maxlength: '400', placeholder: 'কুরিয়ার বুকিং নম্বর বা কল করার নোট...', textContent: o.note || '' }),
    ]),
  ]);

  const summary = el('div', { style: 'margin-top:16px;padding:14px;border-radius:12px;background:var(--surface-alt);border:1px solid var(--line);' }, [
    el('strong', { textContent: 'অর্ডারকৃত পণ্যসমূহ', style: 'color:var(--brown);font-size:14px;' }),
    el('div', { className: 'table-wrap' }, [itemsTable]),
    el('div', { style: 'margin-top:10px;display:flex;flex-direction:column;gap:4px;align-items:flex-end;font-size:14px;' }, [
      el('div', { textContent: `সাবটোটাল: ${formatBDT(o.subtotal)}` }),
      el('div', { textContent: `ডেলিভারি চার্জ: ${formatBDT(o.delivery)}` }),
      el('div', { textContent: `সর্বমোট: ${formatBDT(o.total)}`, style: 'font-size:18px;font-weight:800;color:var(--accent);' }),
    ]),
  ]);

  body.appendChild(form);
  body.appendChild(summary);
  openModal('order-modal');
}

async function saveOrderChanges() {
  const orderId = state.editingOrderId;
  if (!orderId) return;

  const status = $('ord-edit-status').value;
  const customerName = $('ord-edit-name').value.trim();
  const phone = normalizePhone($('ord-edit-phone').value);
  const address = $('ord-edit-address').value.trim();
  const district = $('ord-edit-district').value.trim();
  const thana = $('ord-edit-thana').value.trim();
  const note = $('ord-edit-note').value.trim();

  if (!ORDER_STATUSES[status]) {
    showToast('সঠিক স্ট্যাটাস নির্বাচন করুন।', 'err');
    return;
  }
  if (!customerName || customerName.length > 120) {
    showToast('গ্রাহকের সঠিক নাম লিখুন।', 'err');
    return;
  }
  if (!VALID_PHONE_RE.test(phone)) {
    showToast('সঠিক ১১ সংখ্যার মোবাইল নম্বর লিখুন (যেমন: 017XXXXXXXX)।', 'err');
    return;
  }
  if (address.length < 8 || address.length > 400) {
    showToast('ডেলিভারি ঠিকানা কমপক্ষে ৮ অক্ষরের হতে হবে।', 'err');
    return;
  }

  const btn = $('ord-save-btn');
  btn.disabled = true;
  try {
    const updatePayload = {
      status,
      customerName,
      phone,
      address,
      district,
      thana,
      note,
      updatedAt: serverTimestamp(),
    };
    await safeFirestoreCall(
      () => updateDoc(doc(db, 'orders', orderId), updatePayload),
      OperationType.UPDATE,
      `orders/${orderId}`
    );
    showToast('অর্ডার সফলভাবে আপডেট হয়েছে।', 'ok');
    closeModal('order-modal');
    await loadOrders();
  } catch {
    showToast('অর্ডার আপডেট করতে সমস্যা হয়েছে।', 'err');
  } finally {
    btn.disabled = false;
  }
}

function confirmDeleteOrder() {
  const orderId = state.editingOrderId;
  const o = state.orders.find((x) => x.id === orderId);
  if (!o) return;
  askConfirm(
    'অর্ডার মুছে ফেলবেন?',
    `অর্ডার #${o.orderRef || o.id} (${o.customerName}) স্থায়ীভাবে ডাটাবেজ থেকে মুছে যাবে।`,
    async () => {
      try {
        await safeFirestoreCall(
          () => deleteDoc(doc(db, 'orders', orderId)),
          OperationType.DELETE,
          `orders/${orderId}`
        );
        closeModal('confirm-modal');
        closeModal('order-modal');
        showToast('অর্ডার মুছে ফেলা হয়েছে।', 'ok');
        await loadOrders();
      } catch {
        showToast('অর্ডার মুছতে সমস্যা হয়েছে।', 'err');
      }
    }
  );
}

function exportOrdersCsv() {
  const list = getFilteredOrders();
  if (!list.length) {
    showToast('এক্সপোর্ট করার মতো কোনো অর্ডার নেই।', 'err');
    return;
  }
  const headers = ['OrderRef', 'Date', 'CustomerName', 'Phone', 'Address', 'District', 'Thana', 'Items', 'Subtotal', 'Delivery', 'Total', 'Status', 'Note'];
  const rows = [headers.map(csvSafeCell).join(',')];
  for (const o of list) {
    const itemsStr = (o.items || []).map((i) => `${i.name || i.productId} x${i.quantity}`).join('; ');
    rows.push(
      [
        o.orderRef || o.id,
        formatDateBn(o.createdAt),
        o.customerName || '',
        o.phone || '',
        o.address || '',
        o.district || '',
        o.thana || '',
        itemsStr,
        o.subtotal ?? 0,
        o.delivery ?? 0,
        o.total ?? 0,
        o.status || 'pending',
        o.note || '',
      ]
        .map(csvSafeCell)
        .join(',')
    );
  }
  const blob = new Blob([`\uFEFF${rows.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sera-gur-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('CSV ফাইল ডাউনলোড হয়েছে।', 'ok');
}

// ---------- Render: Products ----------
function renderImagePicks() {
  const wrap = $('prod-image-picks');
  clear(wrap);
  const current = $('prod-image').value.trim();
  for (const img of AVAILABLE_IMAGES) {
    const btn = el(
      'button',
      {
        type: 'button',
        className: `img-pick${current === img.path ? ' selected' : ''}`,
        title: img.label,
        onClick: () => {
          $('prod-image').value = img.path;
          renderImagePicks();
        },
      },
      [el('img', { src: safeImageUrl(img.path), alt: img.label })]
    );
    wrap.appendChild(btn);
  }
}

function renderProducts() {
  const grid = $('products-grid');
  $('products-count').textContent = toBnDigits(state.products.length);
  clear(grid);

  if (!state.products.length) {
    grid.appendChild(
      el('div', { className: 'empty', style: 'grid-column:1/-1;' }, [
        el('p', { textContent: 'ডাটাবেজে এখনো কোনো প্রোডাক্ট নেই। শুরু করতে উপরের "ডিফল্ট ৭টি প্রোডাক্ট লোড করুন" বাটনে ক্লিক করুন।' }),
      ])
    );
    return;
  }

  for (const p of state.products) {
    const stockBadge = el('span', {
      className: 'status-badge',
      style: p.available
        ? 'background:var(--green-bg);color:var(--green);align-self:flex-start;'
        : 'background:var(--red-bg);color:var(--red);align-self:flex-start;',
      textContent: p.available ? 'স্টকে আছে' : 'স্টক আউট',
    });

    const priceLine = el('div', { className: 'prod-price' }, [
      formatBDT(p.price),
      p.compareAtPrice && Number(p.compareAtPrice) > Number(p.price)
        ? el('del', { textContent: formatBDT(p.compareAtPrice) })
        : null,
    ]);

    const card = el('div', { className: 'prod-card' }, [
      el('img', { className: 'prod-img', src: safeImageUrl(p.image), alt: p.name || p.id }),
      el('div', { className: 'prod-body' }, [
        stockBadge,
        el('div', { className: 'prod-title', textContent: p.name || p.id }),
        el('div', { className: 'prod-sub', textContent: `${p.variant || ''} · ID: ${p.id}` }),
        priceLine,
        p.costPrice != null
          ? el('div', { className: 'prod-sub', textContent: `খরচ: ${formatBDT(p.costPrice)}` })
          : null,
      ]),
      el('div', { className: 'prod-actions' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          textContent: 'এডিট',
          onClick: () => openProductModal(p),
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          textContent: p.available ? 'স্টক অফ' : 'স্টক অন',
          onClick: () => toggleProductStock(p),
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-danger btn-sm',
          style: 'margin-left:auto;',
          textContent: 'মুছুন',
          onClick: () => confirmDeleteProduct(p),
        }),
      ]),
    ]);

    grid.appendChild(card);
  }
}

function openProductModal(product = null) {
  const isEdit = Boolean(product);
  $('prod-mode').value = isEdit ? 'edit' : 'create';
  $('prod-modal-title').textContent = isEdit ? 'প্রোডাক্ট আপডেট করুন' : 'নতুন প্রোডাক্ট যোগ করুন';

  $('prod-id').value = product?.id || '';
  $('prod-id').disabled = isEdit;
  $('prod-slug').value = product?.slug || '';
  $('prod-name').value = product?.name || '';
  $('prod-en').value = product?.englishName || '';
  $('prod-variant').value = product?.variant || '১ কেজি';
  $('prod-sort').value = product?.sortOrder ?? state.products.length + 1;
  $('prod-price').value = product?.price ?? '';
  $('prod-cost').value = product?.costPrice ?? '';
  $('prod-compare').value = product?.compareAtPrice ?? '';
  $('prod-available').checked = product ? Boolean(product.available) : true;
  $('prod-image').value = product?.image || 'assets/WEBP/foil-patali-v1.webp';
  $('prod-desc').value = product?.description || '';

  renderImagePicks();
  openModal('product-modal');
}

async function handleProductSubmit(e) {
  e.preventDefault();
  const mode = $('prod-mode').value;
  const id = $('prod-id').value.trim();
  const slug = $('prod-slug').value.trim();
  const name = $('prod-name').value.trim();
  const englishName = $('prod-en').value.trim();
  const variant = $('prod-variant').value.trim();
  const sortOrder = Number($('prod-sort').value) || 0;
  const price = Number($('prod-price').value);
  const costRaw = $('prod-cost').value.trim();
  const compareRaw = $('prod-compare').value.trim();
  const available = $('prod-available').checked;
  const image = $('prod-image').value.trim();
  const description = $('prod-desc').value.trim();

  if (!VALID_ID_RE.test(id) || id.length > 64) {
    showToast('প্রোডাক্ট ID-তে শুধু ইংরেজি অক্ষর, সংখ্যা, - বা _ ব্যবহার করুন।', 'err');
    return;
  }
  if (!VALID_ID_RE.test(slug) || slug.length > 120) {
    showToast('URL Slug-এ শুধু ইংরেজি অক্ষর, সংখ্যা, - বা _ ব্যবহার করুন।', 'err');
    return;
  }
  if (!Number.isFinite(price) || price <= 0 || price > 100000) {
    showToast('সঠিক বিক্রয় মূল্য দিন (১ থেকে ১,০০,০০০)।', 'err');
    return;
  }

  const costPrice = costRaw === '' ? null : Number(costRaw);
  const compareAtPrice = compareRaw === '' ? null : Number(compareRaw);
  if (costPrice !== null && (!Number.isFinite(costPrice) || costPrice < 0 || costPrice > 100000)) {
    showToast('সঠিক কেনা খরচ দিন।', 'err');
    return;
  }
  if (compareAtPrice !== null && (!Number.isFinite(compareAtPrice) || compareAtPrice < 0 || compareAtPrice > 200000)) {
    showToast('সঠিক পূর্বের মূল্য দিন।', 'err');
    return;
  }

  const btn = $('prod-save-btn');
  btn.disabled = true;
  try {
    const common = {
      slug,
      name,
      englishName,
      description,
      variant,
      price,
      costPrice,
      compareAtPrice,
      image,
      available,
      sortOrder: Math.max(0, Math.min(10000, Math.round(sortOrder))),
      updatedAt: serverTimestamp(),
    };
    if (mode === 'edit') {
      await safeFirestoreCall(
        () => updateDoc(doc(db, 'products', id), common),
        OperationType.UPDATE,
        `products/${id}`
      );
      showToast('প্রোডাক্ট আপডেট হয়েছে।', 'ok');
    } else {
      await safeFirestoreCall(
        () => setDoc(doc(db, 'products', id), { id, ...common, createdAt: serverTimestamp() }),
        OperationType.CREATE,
        `products/${id}`
      );
      showToast('নতুন প্রোডাক্ট যোগ হয়েছে।', 'ok');
    }
    closeModal('product-modal');
    broadcastProductsUpdated();
    await loadProducts();
  } catch {
    showToast('প্রোডাক্ট সংরক্ষণ করতে সমস্যা হয়েছে।', 'err');
  } finally {
    btn.disabled = false;
  }
}

async function toggleProductStock(product) {
  try {
    await safeFirestoreCall(
      () => updateDoc(doc(db, 'products', product.id), {
        available: !product.available,
        updatedAt: serverTimestamp(),
      }),
      OperationType.UPDATE,
      `products/${product.id}`
    );
    broadcastProductsUpdated();
    showToast(product.available ? 'প্রোডাক্ট স্টক আউট করা হয়েছে।' : 'প্রোডাক্ট স্টকে চালু হয়েছে।', 'ok');
    await loadProducts();
  } catch {
    showToast('স্টক পরিবর্তন করতে সমস্যা হয়েছে।', 'err');
  }
}

function confirmDeleteProduct(product) {
  askConfirm(
    'প্রোডাক্ট মুছে ফেলবেন?',
    `"${product.name}" (${product.id}) স্থায়ীভাবে মুছে ফেলা হবে।`,
    async () => {
      try {
        await safeFirestoreCall(
          () => deleteDoc(doc(db, 'products', product.id)),
          OperationType.DELETE,
          `products/${product.id}`
        );
        closeModal('confirm-modal');
        broadcastProductsUpdated();
        showToast('প্রোডাক্ট মুছে ফেলা হয়েছে।', 'ok');
        await loadProducts();
      } catch {
        showToast('প্রোডাক্ট মুছতে সমস্যা হয়েছে।', 'err');
      }
    }
  );
}

async function seedDefaultProducts() {
  const btn = $('seed-products-btn');
  btn.disabled = true;
  btn.textContent = 'লোড হচ্ছে...';
  try {
    let added = 0;
    let skipped = 0;
    for (const p of DEFAULT_PRODUCTS) {
      const ref = doc(db, 'products', p.id);
      const exists = await safeFirestoreCall(() => getDoc(ref), OperationType.GET, `products/${p.id}`);
      if (exists.exists()) {
        skipped += 1;
        continue;
      }
      await safeFirestoreCall(
        () => setDoc(ref, { ...p, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
        OperationType.CREATE,
        `products/${p.id}`
      );
      added += 1;
    }
    broadcastProductsUpdated();
    await loadProducts();
    if (added > 0) {
      showToast(`${toBnDigits(added)}টি ডিফল্ট প্রোডাক্ট ডাটাবেজে যোগ হয়েছে।${skipped ? ` (${toBnDigits(skipped)}টি আগে থেকেই ছিল)` : ''}`, 'ok');
    } else {
      showToast('সব ৭টি ডিফল্ট প্রোডাক্ট আগে থেকেই ডাটাবেজে আছে।', 'info');
    }
  } catch {
    showToast('ডিফল্ট প্রোডাক্ট লোড করতে সমস্যা হয়েছে।', 'err');
  } finally {
    btn.disabled = false;
    btn.textContent = 'ডিফল্ট ৭টি প্রোডাক্ট লোড করুন';
  }
}

// ---------- Render: Settings ----------
function populateSettingsForm() {
  const s = state.settings;
  $('set-bannerText').value = s.content.bannerText || '';
  $('set-catalogTitle').value = s.content.catalogTitle || '';
  $('set-deliveryCharge').value = s.deliveryCharge ?? 100;
  $('set-supportPhone').value = s.content.supportPhone || '';
  $('set-mainLogo').value = s.content.mainLogo || '';

  $('set-maintenance').checked = Boolean(s.maintenance);
  $('set-sec-topBanner').checked = Boolean(s.sections.topBanner);
  $('set-sec-hero').checked = Boolean(s.sections.hero);
  $('set-sec-kuasha').checked = Boolean(s.sections.kuasha);
  $('set-sec-about').checked = Boolean(s.sections.about);
  $('set-sec-quality').checked = Boolean(s.sections.quality);

  $('set-meta-enabled').checked = Boolean(s.integrations.meta.enabled);
  $('set-meta-id').value = s.integrations.meta.pixelId || '';
  $('set-tiktok-enabled').checked = Boolean(s.integrations.tiktok.enabled);
  $('set-tiktok-id').value = s.integrations.tiktok.pixelId || '';
}

async function handleSettingsSubmit(e) {
  e.preventDefault();
  if (!state.user) return;
  const deliveryCharge = Number($('set-deliveryCharge').value);
  if (!Number.isFinite(deliveryCharge) || deliveryCharge < 0 || deliveryCharge > 5000) {
    showToast('সঠিক ডেলিভারি চার্জ দিন (০ থেকে ৫,০০০)।', 'err');
    return;
  }
  const mainLogo = $('set-mainLogo').value.trim();

  const localObj = {
    maintenance: $('set-maintenance').checked,
    deliveryCharge: Math.round(deliveryCharge),
    content: {
      bannerText: $('set-bannerText').value.trim(),
      catalogTitle: $('set-catalogTitle').value.trim(),
      mainLogo,
      supportPhone: $('set-supportPhone').value.trim(),
    },
    branding: {
      logoUrl: mainLogo,
    },
    sections: {
      topBanner: $('set-sec-topBanner').checked,
      hero: $('set-sec-hero').checked,
      kuasha: $('set-sec-kuasha').checked,
      about: $('set-sec-about').checked,
      quality: $('set-sec-quality').checked,
    },
    integrations: {
      meta: {
        enabled: $('set-meta-enabled').checked,
        pixelId: $('set-meta-id').value.trim(),
      },
      tiktok: {
        enabled: $('set-tiktok-enabled').checked,
        pixelId: $('set-tiktok-id').value.trim(),
      },
    },
  };

  const btn = $('save-settings-btn');
  btn.disabled = true;
  try {
    await safeFirestoreCall(
      () => setDoc(doc(db, 'settings', 'store'), {
        ...localObj,
        updatedAt: serverTimestamp(),
        updatedBy: state.user.uid,
      }),
      OperationType.WRITE,
      'settings/store'
    );
    state.settings = localObj;
    broadcastSettingsUpdated(localObj);
    showToast('স্টোর সেটিংস সফলভাবে সংরক্ষিত হয়েছে।', 'ok');
  } catch {
    showToast('সেটিংস সংরক্ষণ করতে সমস্যা হয়েছে।', 'err');
  } finally {
    btn.disabled = false;
  }
}

// ---------- Render: Admins ----------
function renderAdmins() {
  const wrap = $('admins-table-wrap');
  clear(wrap);
  const thead = el('thead', {}, [
    el('tr', {}, ['ইমেইল', 'নাম', 'UID', 'ভূমিকা', 'অ্যাকশন'].map((h) => el('th', { textContent: h }))),
  ]);
  const tbody = el('tbody');

  // Show bootstrapped primary admin row clearly
  tbody.appendChild(
    el('tr', {}, [
      el('td', {}, [el('strong', { textContent: BOOTSTRAP_ADMIN_EMAIL })]),
      el('td', { textContent: 'প্রধান এডমিন' }),
      el('td', { textContent: 'Bootstrapped', style: 'font-size:12px;color:var(--muted);' }),
      el('td', {}, [el('span', { className: 'status-badge', style: 'background:var(--green-bg);color:var(--green);', textContent: 'Primary Admin' })]),
      el('td', { textContent: '—', style: 'color:var(--muted);' }),
    ])
  );

  for (const a of state.admins) {
    const isSelf = state.user && a.uid === state.user.uid;
    tbody.appendChild(
      el('tr', {}, [
        el('td', { textContent: a.email || '—' }),
        el('td', { textContent: a.displayName || '—' }),
        el('td', { textContent: a.uid, style: 'font-size:12px;font-family:monospace;color:var(--muted);' }),
        el('td', {}, [el('span', { className: 'status-badge', style: 'background:var(--accent-soft);color:var(--accent);', textContent: 'Admin' })]),
        el('td', {}, [
          el('button', {
            type: 'button',
            className: 'btn btn-danger btn-sm',
            disabled: isSelf,
            textContent: isSelf ? 'নিজের অ্যাকাউন্ট' : 'সরান',
            onClick: () => confirmDeleteAdmin(a),
          }),
        ]),
      ])
    );
  }

  wrap.appendChild(el('table', {}, [thead, tbody]));
}

async function handleAddAdmin(e) {
  e.preventDefault();
  const uid = $('adm-uid').value.trim();
  const email = $('adm-email').value.trim();
  const displayName = $('adm-name').value.trim();

  if (!VALID_ID_RE.test(uid) || uid.length > 128) {
    showToast('সঠিক Firebase Auth UID দিন।', 'err');
    return;
  }
  if (!email || !email.includes('@')) {
    showToast('সঠিক ইমেইল দিন।', 'err');
    return;
  }

  try {
    const ref = doc(db, 'admins', uid);
    const existing = await safeFirestoreCall(() => getDoc(ref), OperationType.GET, `admins/${uid}`);
    if (existing.exists()) {
      await safeFirestoreCall(
        () => updateDoc(ref, { email, displayName, role: 'admin' }),
        OperationType.UPDATE,
        `admins/${uid}`
      );
      showToast('এডমিন তথ্য আপডেট হয়েছে।', 'ok');
    } else {
      await safeFirestoreCall(
        () => setDoc(ref, { email, displayName, role: 'admin', createdAt: serverTimestamp() }),
        OperationType.CREATE,
        `admins/${uid}`
      );
      showToast('নতুন এডমিন যোগ হয়েছে।', 'ok');
    }
    $('admin-add-form').reset();
    await loadAdmins();
  } catch {
    showToast('এডমিন যোগ করতে সমস্যা হয়েছে।', 'err');
  }
}

function confirmDeleteAdmin(adm) {
  askConfirm(
    'এডমিন অ্যাক্সেস বাতিল করবেন?',
    `${adm.email} (${adm.uid}) আর এডমিন প্যানেলে প্রবেশ করতে পারবেন না।`,
    async () => {
      try {
        await safeFirestoreCall(
          () => deleteDoc(doc(db, 'admins', adm.uid)),
          OperationType.DELETE,
          `admins/${adm.uid}`
        );
        closeModal('confirm-modal');
        showToast('এডমিন অ্যাক্সেস বাতিল হয়েছে।', 'ok');
        await loadAdmins();
      } catch {
        showToast('এডমিন সরাতে সমস্যা হয়েছে।', 'err');
      }
    }
  );
}

// ---------- Wire Events ----------
function bindEvents() {
  $('google-login-btn').addEventListener('click', async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      if (err?.code === 'auth/popup-closed-by-user') return;
      showAuthScreen({
        errorText: 'Google সাইন ইন সম্পন্ন করা যায়নি। পপ-আপ ব্লক করা থাকলে তা চালু করে আবার চেষ্টা করুন।',
      });
    }
  });

  const doSignOut = async () => {
    try {
      await signOut(auth);
    } catch { /* ignore */ }
  };
  $('logout-btn').addEventListener('click', doSignOut);
  $('auth-signout-btn').addEventListener('click', doSignOut);

  document.querySelectorAll('.nav-btn[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll('[data-goto-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.gotoTab));
  });

  $('refresh-btn').addEventListener('click', loadAllData);

  $('order-search').addEventListener('input', (e) => {
    state.orderSearch = e.target.value;
    renderOrders();
  });
  $('export-csv-btn').addEventListener('click', exportOrdersCsv);
  $('ord-save-btn').addEventListener('click', saveOrderChanges);
  $('ord-delete-btn').addEventListener('click', confirmDeleteOrder);

  $('new-product-btn').addEventListener('click', () => openProductModal(null));
  $('seed-products-btn').addEventListener('click', seedDefaultProducts);
  $('product-form').addEventListener('submit', handleProductSubmit);
  $('prod-image').addEventListener('input', renderImagePicks);

  $('settings-form').addEventListener('submit', handleSettingsSubmit);
  $('admin-add-form').addEventListener('submit', handleAddAdmin);

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.add('hidden');
    });
  });

  $('confirm-yes-btn').addEventListener('click', async () => {
    const fn = state.confirmAction;
    state.confirmAction = null;
    if (typeof fn === 'function') await fn();
  });
}

// ---------- Startup ----------
async function main() {
  bindEvents();
  try {
    await initFirebase();
  } catch (err) {
    showAuthScreen({ errorText: err?.message || 'Firebase চালু করা যায়নি।' });
    return;
  }

  onAuthStateChanged(auth, async (user) => {
    state.user = user;
    if (!user) {
      state.isAdmin = false;
      state.dataLoaded = false;
      showAuthScreen({
        desc: 'অর্ডার, প্রোডাক্ট ও স্টোর সেটিংস পরিচালনা করতে আপনার অনুমোদিত Google অ্যাকাউন্ট দিয়ে সাইন ইন করুন।',
      });
      return;
    }

    const allowed = await checkAdminAccess(user);
    if (!allowed) {
      state.isAdmin = false;
      showAuthScreen({
        errorText: `দুঃখিত, "${user.email || user.uid}" অ্যাকাউন্টটির এডমিন অ্যাক্সেস নেই। প্রধান এডমিন (${BOOTSTRAP_ADMIN_EMAIL}) অথবা অনুমোদিত এডমিন অ্যাকাউন্ট দিয়ে সাইন ইন করুন।`,
        showSignOut: true,
      });
      return;
    }

    state.isAdmin = true;
    showAdminShell(user);
    if (!state.dataLoaded) {
      await loadAllData();
    }
  });
}

main();
