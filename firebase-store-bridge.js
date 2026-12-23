import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  query,
  limit,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';
import {
  DEFAULT_PRODUCTS,
  DEFAULT_SETTINGS,
  OperationType,
  handleFirestoreError,
  mergeSettings,
  normalizePhone,
} from '/public-defaults.js';

let customizerFnPromise = null;
function notifyCustomizer(settings) {
  if (!customizerFnPromise) {
    customizerFnPromise = import('/store-customizer.js')
      .then((m) => m.applyStoreCustomization)
      .catch(() => null);
  }
  customizerFnPromise.then((fn) => {
    if (typeof fn === 'function') fn(settings);
  });
}

const originalFetch = (window.__SK_ORIG_FETCH__ || window.fetch).bind(window);

let firebaseReadyPromise = null;
let cachedProducts = null;
let cachedSettings = null;
let cacheVersion = '1';

function makeJsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function initFirebase() {
  if (!firebaseReadyPromise) {
    firebaseReadyPromise = (async () => {
      const cfg = await originalFetch('/firebase-applet-config.json', { cache: 'no-store' }).then((r) => r.json());
      const app = getApps().length ? getApp() : initializeApp(cfg);
      // CRITICAL: Pass firestoreDatabaseId explicitly (never default to '(default)')
      const db = getFirestore(app, cfg.firestoreDatabaseId);
      // Startup connection validation
      try {
        await getDocFromServer(doc(db, 'settings', 'store'));
      } catch (err) {
        if (err instanceof Error && err.message.includes('the client is offline')) {
          console.error('Please check your Firebase configuration.');
        }
      }
      return { db };
    })();
  }
  return firebaseReadyPromise;
}

async function loadProductsFromDb(force = false) {
  if (cachedProducts && !force) return cachedProducts;
  try {
    const { db } = await initFirebase();
    const q = query(collection(db, 'products'), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      cachedProducts = [];
      return cachedProducts;
    }
    const items = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (Number(a.sortOrder) || 999) - (Number(b.sortOrder) || 999));
    cachedProducts = items;
    return cachedProducts;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.LIST, 'products', null);
    } catch {
      // Keep storefront functional using bundled defaults if read fails
    }
    return [];
  }
}

async function loadSettingsFromDb(force = false) {
  if (cachedSettings !== null && !force) return cachedSettings;
  try {
    const { db } = await initFirebase();
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (!snap.exists()) {
      cachedSettings = mergeSettings(DEFAULT_SETTINGS);
      notifyCustomizer(cachedSettings);
      return cachedSettings;
    }
    const data = snap.data();
    cachedSettings = mergeSettings(data);
    if (data.updatedAt && typeof data.updatedAt.toMillis === 'function') {
      cacheVersion = String(data.updatedAt.toMillis());
    }
    try {
      localStorage.setItem('serakhabar_admin_settings', JSON.stringify(cachedSettings));
    } catch { /* ignore */ }
    notifyCustomizer(cachedSettings);
    return cachedSettings;
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.GET, 'settings/store', null);
    } catch {
      // Fallback to bundled defaults
    }
    const fallback = mergeSettings(DEFAULT_SETTINGS);
    notifyCustomizer(fallback);
    return fallback;
  }
}

function generateOrderRef() {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `SK-${num}`;
}

function generateOrderId() {
  const rand = Math.random().toString(36).slice(2, 8);
  return `ord_${Date.now()}_${rand}`;
}

async function handleCreateOrder(rawBody) {
  let payload = {};
  try {
    payload = typeof rawBody === 'string' ? JSON.parse(rawBody) : (rawBody || {});
  } catch {
    return makeJsonResponse({ ok: false, message: 'অর্ডার তথ্য সঠিক নয়।' }, 400);
  }

  const customerName = String(payload.customerName || '').trim().slice(0, 120);
  const phone = normalizePhone(payload.phone).slice(0, 20);
  const address = String(payload.address || '').trim().slice(0, 400);
  const district = String(payload.district || '').trim().slice(0, 80);
  const thana = String(payload.thana || '').trim().slice(0, 80);
  const rawItems = Array.isArray(payload.items) ? payload.items.slice(0, 20) : [];

  if (!customerName) {
    return makeJsonResponse({ ok: false, message: 'আপনার পুরো নাম লিখুন।' }, 400);
  }
  if (!/^(?:\+?88)?01[3-9][0-9]{8}$/.test(phone)) {
    return makeJsonResponse({ ok: false, message: 'সঠিক ১১ সংখ্যার মোবাইল নম্বর লিখুন।' }, 400);
  }
  if (address.length < 8) {
    return makeJsonResponse({ ok: false, message: 'সম্পূর্ণ ঠিকানা লিখুন (কমপক্ষে ৮ অক্ষর)।' }, 400);
  }
  if (rawItems.length === 0) {
    return makeJsonResponse({ ok: false, message: 'অন্তত একটি গুড় নির্বাচন করুন।' }, 400);
  }

  try {
    const { db } = await initFirebase();
    const dbProducts = await loadProductsFromDb(true);
    const catalog = dbProducts.length > 0 ? dbProducts : DEFAULT_PRODUCTS;
    const settings = await loadSettingsFromDb(true);
    const deliveryFee =
      settings && typeof settings.deliveryCharge === 'number' && settings.deliveryCharge >= 0
        ? Math.min(5000, Math.round(settings.deliveryCharge))
        : 100;

    const normalizedItems = [];
    let subtotal = 0;

    for (const row of rawItems) {
      const pid = String(row?.productId || '').trim();
      const qty = Math.max(1, Math.min(20, parseInt(row?.quantity, 10) || 1));
      const product = catalog.find((p) => p.id === pid);
      if (!product) {
        return makeJsonResponse({ ok: false, message: 'নির্বাচিত পণ্যটি খুঁজে পাওয়া যায়নি।' }, 400);
      }
      if (product.available === false) {
        return makeJsonResponse({ ok: false, message: `${product.name} এখন স্টকে নেই।` }, 400);
      }
      const unitPrice = Math.round(Number(product.price) || 0);
      if (unitPrice <= 0) continue;
      normalizedItems.push({
        productId: String(product.id).slice(0, 64),
        name: String(product.name).slice(0, 120),
        variant: String(product.variant || '').slice(0, 60),
        unitPrice,
        quantity: qty,
      });
      subtotal += unitPrice * qty;
    }

    if (normalizedItems.length === 0 || subtotal <= 0) {
      return makeJsonResponse({ ok: false, message: 'অন্তত একটি বৈধ পণ্য নির্বাচন করুন।' }, 400);
    }

    const total = subtotal + deliveryFee;
    const orderRef = generateOrderRef();
    const orderId = generateOrderId();

    const orderDoc = {
      orderRef,
      customerName,
      phone,
      address,
      district,
      thana,
      items: normalizedItems,
      subtotal,
      delivery: deliveryFee,
      total,
      status: 'pending',
      note: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'orders', orderId), orderDoc);

    // Save enriched receipt summary for /thank-you page
    try {
      const receipt = {
        id: orderId,
        ref: orderRef,
        name: customerName,
        phone,
        address,
        items: normalizedItems,
        subtotal,
        delivery: deliveryFee,
        total,
        createdAt: new Date().toISOString(),
        supportPhone: settings?.content?.supportPhone || '01792250709',
      };
      sessionStorage.setItem('lastOrder', JSON.stringify(receipt));
      // Store extra copy for slight timing window if the Next.js chunk overwrites lastOrder
      sessionStorage.setItem('lastOrderItems', JSON.stringify(normalizedItems));
      sessionStorage.setItem('lastOrderMeta', JSON.stringify({
        ref: orderRef,
        delivery: deliveryFee,
        subtotal,
        total,
        supportPhone: receipt.supportPhone,
        createdAt: receipt.createdAt,
      }));
    } catch {
      // Ignore storage quota errors
    }

    return makeJsonResponse(
      {
        ok: true,
        order: {
          id: orderId,
          orderRef,
          customerName,
          phone,
          address,
          items: normalizedItems,
          subtotal,
          delivery: deliveryFee,
          total,
          status: 'pending',
        },
      },
      201
    );
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.CREATE, 'orders', null);
    } catch {
      // Return friendly Bengali error message to customer
    }
    return makeJsonResponse(
      { ok: false, message: 'অর্ডার সংরক্ষণ করা যায়নি। অনুগ্রহ করে একটু পরে আবার চেষ্টা করুন।' },
      500
    );
  }
}

async function handleApiRequest(input, init) {
  let rawUrl = '';
  if (typeof input === 'string') {
    rawUrl = input;
  } else if (input instanceof Request) {
    rawUrl = input.url;
  } else if (input && typeof input.toString === 'function') {
    rawUrl = input.toString();
  }

  let pathname = '';
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    if (parsed.origin === window.location.origin) {
      pathname = parsed.pathname;
    }
  } catch {
    return originalFetch(input, init);
  }

  const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();

  if (pathname === '/api/settings' && method === 'GET') {
    const force = rawUrl.includes('t=');
    const settings = await loadSettingsFromDb(force);
    return makeJsonResponse({ ok: true, settings });
  }

  if (pathname === '/api/products' && method === 'GET') {
    const force = rawUrl.includes('t=');
    const products = await loadProductsFromDb(force);
    return makeJsonResponse({ ok: true, products });
  }

  if (pathname === '/api/orders' && method === 'POST') {
    let body = init?.body;
    if (!body && input instanceof Request) {
      body = await input.clone().text();
    }
    return handleCreateOrder(body);
  }

  if (pathname === '/api/cache/version' && method === 'GET') {
    return makeJsonResponse({ version: cacheVersion });
  }

  return originalFetch(input, init);
}

// Intercept storefront API requests and flush any queued early requests from index.html
if (typeof window.__SK_FB_RESOLVE__ === 'function') {
  window.__SK_FB_RESOLVE__(handleApiRequest);
} else {
  window.fetch = handleApiRequest;
}

// Redirect Next.js client-side push("/thank-you") cleanly to our standalone /thank-you receipt page
const originalPushState = history.pushState.bind(history);
history.pushState = function patchedPushState(state, title, url) {
  if (url && typeof url === 'string' && url.startsWith('/thank-you')) {
    window.location.href = '/thank-you';
    return;
  }
  return originalPushState(state, title, url);
};

// Listen for admin updates across tabs
window.addEventListener('storage', (ev) => {
  if (ev.key === 'admin_products_updated' || ev.key === 'serakhabar_admin_settings') {
    cachedProducts = null;
    cachedSettings = null;
    if (ev.key === 'serakhabar_admin_settings' && ev.newValue) {
      try {
        notifyCustomizer(mergeSettings(JSON.parse(ev.newValue)));
      } catch { /* ignore */ }
    }
    window.dispatchEvent(new CustomEvent('sk:cache-updated'));
  }
});

// Defer customizer loading until after DOM is parsed so React hydration stays completely clean
const startCustomizerAfterLoad = () => {
  try {
    const saved = localStorage.getItem('serakhabar_admin_settings');
    notifyCustomizer(saved ? mergeSettings(JSON.parse(saved)) : mergeSettings(DEFAULT_SETTINGS));
  } catch {
    notifyCustomizer(mergeSettings(DEFAULT_SETTINGS));
  }
};
if (document.readyState === 'complete') {
  startCustomizerAfterLoad();
} else {
  window.addEventListener('load', startCustomizerAfterLoad, { once: true });
}

// Warm up Firestore connection (without racing ahead of hydration)
initFirebase().catch(() => {});

const injectFooterAdminLink = () => {
  const footer = document.querySelector('footer');
  if (!footer || footer.querySelector('.sk-admin-portal-link')) return;
  const wrap = document.createElement('div');
  wrap.style.cssText = 'text-align:center;margin:18px auto 0;padding:0 16px 12px;opacity:0.78;';
  wrap.innerHTML =
    '<a class="sk-admin-portal-link" href="/admin" style="display:inline-flex;align-items:center;gap:6px;font-family:\'Noto Sans Bengali\',sans-serif;font-size:13px;color:inherit;text-decoration:none;border-bottom:1px dashed currentColor;padding-bottom:2px;">এডমিন প্যানেল</a>';
  const target = footer.querySelector('.ft1-in') || footer;
  target.appendChild(wrap);
};

const observer = new MutationObserver(() => injectFooterAdminLink());
document.addEventListener('DOMContentLoaded', () => {
  injectFooterAdminLink();
  observer.observe(document.body, { childList: true, subtree: true });
});
setTimeout(injectFooterAdminLink, 1500);
