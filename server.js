const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT_DIR = __dirname;

// In-memory store for demo order submissions (no external database connected)
const orders = [];
let orderSeq = 8401;

app.use(express.json());

// Fallback API endpoint returning default settings if Firebase client bridge is bypassed
app.get('/api/settings', (req, res) => {
  res.json({
    ok: true,
    settings: {
      maintenance: false,
      deliveryCharge: 100,
      content: {
        bannerText: 'খাঁটি খেজুরের রস থেকে তৈরি পাটালি ও ঝোলা গুড় — সারা দেশে ক্যাশ অন ডেলিভারি!',
        catalogTitle: 'শীতের ছয় গুড়',
        mainLogo: 'uploads/seraguur-removebg-preview_1794826094835.png',
        supportPhone: '01792250709',
      },
      branding: {
        logoUrl: 'uploads/seraguur-removebg-preview_1794826094835.png',
      },
      sections: {
        topBanner: true,
        hero: true,
        kuasha: true,
        journey: true,
        catalog: true,
        about: true,
        quality: true,
        checkout: true,
        footer: true,
        stickyBar: true,
      },
      integrations: {
        meta: { enabled: false, pixelId: '' },
        tiktok: { enabled: false, pixelId: '' },
      },
    },
  });
});

// Returns an empty list so the frontend keeps its bundled product catalog
app.get('/api/products', (req, res) => {
  res.json({ ok: true, products: [] });
});

app.post('/api/orders', (req, res) => {
  const payload = req.body || {};
  const customerName = String(payload.customerName || '').trim();
  const phone = String(payload.phone || '').trim();
  const address = String(payload.address || '').trim();
  const items = Array.isArray(payload.items) ? payload.items : [];

  if (!customerName || !phone || !address || items.length === 0) {
    return res.status(400).json({
      ok: false,
      message: 'অনুগ্রহ করে সব প্রয়োজনীয় তথ্য পূরণ করুন।'
    });
  }

  const orderRef = `SK-${orderSeq++}`;
  const order = {
    orderRef,
    customerName,
    phone,
    address,
    district: String(payload.district || ''),
    thana: String(payload.thana || ''),
    items,
    createdAt: new Date().toISOString()
  };
  orders.push(order);

  res.status(201).json({ ok: true, order });
});

app.get('/api/cache/version', (req, res) => {
  res.json({ version: '1' });
});

app.get('/api/cache/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
  res.write(`data: ${JSON.stringify({ version: '1' })}\n\n`);

  const keepAlive = setInterval(() => {
    res.write(': keepalive\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
  });
});

// Avoid exposing config/rules/source artifacts as public static assets
const BLOCKED_PATHS = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/bun.lock',
  '/File.zip',
  '/files_count.xml',
  '/firestore.rules',
  '/firebase-blueprint.json',
  '/security_spec.md',
  '/eslint.config.mjs',
  '/firestore.rules.test.ts',
]);

app.use((req, res, next) => {
  if (BLOCKED_PATHS.has(req.path)) {
    return res.status(404).end();
  }
  next();
});

// Dedicated standalone routes for Admin Panel and Order Confirmation Receipt
app.get(['/admin', '/admin/'], (req, res) => {
  res.sendFile(path.join(ROOT_DIR, 'admin.html'));
});

app.get(['/thank-you', '/thank-you/'], (req, res) => {
  res.sendFile(path.join(ROOT_DIR, 'thank-you.html'));
});

// Serve static assets (index.html, _next/, assets/, fonts/, uploads/, firebase-applet-config.json, etc.)
app.use(express.static(ROOT_DIR));

// SPA / route fallback to index.html
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ ok: false, error: 'Not found' });
  }
  res.sendFile(path.join(ROOT_DIR, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
