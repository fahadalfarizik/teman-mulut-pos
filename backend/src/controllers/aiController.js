const PRODUCTS = require('../db/products.seed');

const productBySku = new Map(PRODUCTS.map((product) => [product.sku, product]));
// Three lines in the printed price list contain two selectable flavours.
// They are a single sellable catalogue row for the requested 32-SKU version.
// AI must not silently turn flavour-specific requests into confirmed sales.
const groupByAiId = {
  MOCHI_OREO_CHEESE: 'MOCHI_OREO_CHEESE_CREAM',
  MOCHI_OREO_CREAM: 'MOCHI_OREO_CHEESE_CREAM',
  DAIFUKU_MOCHI_STRAWBERRY_WHIPCREAM: 'DAIFUKU_MOCHI_STRAWBERRY_WHIPCREAM_CHOCOCREAM',
  DAIFUKU_MOCHI_STRAWBERRY_CHOCOCREAM: 'DAIFUKU_MOCHI_STRAWBERRY_WHIPCREAM_CHOCOCREAM',
  SOFT_COOKIES_COKLAT_CHEESE: 'SOFT_COOKIES_CHEESE_PILIHAN',
  SOFT_COOKIES_MATCHA_CHEESE: 'SOFT_COOKIES_CHEESE_PILIHAN',
};

const normalizeExtractedOrder = (payload) => {
  if (!payload || !Array.isArray(payload.items)) {
    throw new Error('Respons ekstraksi AI tidak sesuai kontrak.');
  }
  const unmatched = Array.isArray(payload.unmatched) ? [...payload.unmatched] : [];
  const items = [];
  for (const item of payload.items) {
    if (!item || typeof item.menu_id !== 'string' || !Number.isInteger(item.qty) || item.qty <= 0) {
      unmatched.push('Ada item AI dengan menu_id atau qty tidak valid.');
      continue;
    }
    const sku = groupByAiId[item.menu_id] || item.menu_id;
    const product = productBySku.get(sku);
    if (!product) {
      unmatched.push('SKU dari AI tidak terdaftar di POS: ' + item.menu_id);
      continue;
    }
    if (groupByAiId[item.menu_id]) {
      unmatched.push('Konfirmasi pilihan varian untuk ' + item.menu_id + ' sebelum transaksi.');
      // Current transaction schema does not store a selected sub-variant.
      // Do not put this item into the checkout-ready list.
      continue;
    }
    items.push({ sku, menu_id: item.menu_id, name: product.name, variant: product.variant, qty: item.qty, price: product.price });
  }
  return {
    items,
    unmatched,
    note: typeof payload.note === 'string' ? payload.note : '',
    needs_review: true, // AI output is never automatically a paid POS transaction.
    requires_cashier_confirmation: true,
  };
};

const proxyAiRequest = (endpoint) => async (req, res) => {
  const baseUrl = process.env.AI_SERVICE_URL;
  if (!baseUrl) {
    return res.status(503).json({ status: 'error', code: 'AI_NOT_CONFIGURED', message: 'Layanan AI belum dikonfigurasi.' });
  }
  let target;
  try {
    const url = new URL(baseUrl);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
      throw new Error('Invalid AI_SERVICE_URL');
    }
    target = new URL(url.pathname.replace(/\/$/, '') + '/api/v1/' + endpoint, url.origin);
  } catch {
    return res.status(503).json({ status: 'error', code: 'AI_NOT_CONFIGURED', message: 'Konfigurasi layanan AI tidak valid.' });
  }
  const configured = Number(process.env.AI_TIMEOUT_MS);
  const timeout = Number.isFinite(configured) && configured >= 1000 && configured <= 60000 ? configured : 15000;
  try {
    const upstream = await fetch(target, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(req.body),
      signal: AbortSignal.timeout(timeout),
    });
    const raw = await upstream.text();
    let payload;
    try { payload = JSON.parse(raw); } catch { payload = null; }
    if (!upstream.ok) {
      const safeStatus = [400, 422, 429, 503].includes(upstream.status) ? upstream.status : 502;
      const message = payload?.error?.message || 'Layanan AI gagal memproses permintaan.';
      return res.status(safeStatus).json({
        status: 'error', code: payload?.error?.code || 'AI_UPSTREAM_ERROR', message,
      });
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return res.status(502).json({ status: 'error', code: 'AI_INVALID_RESPONSE', message: 'Respons AI tidak valid.' });
    }
    if (endpoint === 'extract-order') {
      try { payload = normalizeExtractedOrder(payload); }
      catch {
        return res.status(502).json({ status: 'error', code: 'AI_INVALID_RESPONSE', message: 'Struktur draf pesanan AI tidak valid.' });
      }
    }
    // For other endpoints, forward the FastAPI contract unchanged inside data.
    return res.status(200).json({ status: 'success', data: payload });
  } catch (error) {
    const timedOut = error.name === 'TimeoutError' || error.name === 'AbortError';
    return res.status(timedOut ? 504 : 503).json({
      status: 'error', code: timedOut ? 'AI_TIMEOUT' : 'AI_SERVICE_UNAVAILABLE',
      message: timedOut ? 'Layanan AI terlalu lama merespons.' : 'Layanan AI sedang tidak tersedia.',
    });
  }
};

module.exports = { proxyAiRequest, normalizeExtractedOrder };
