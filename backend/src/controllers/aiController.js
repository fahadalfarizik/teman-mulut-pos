const { requestAi } = require('../config/aiClient');
const PRODUCTS = require('../db/products.seed');

const MAX_QUANTITY = 1000;
const MAX_ITEMS = 100;
const MAX_INTEGER = 2147483647;

const productBySku = new Map(
  PRODUCTS.map((product) => [product.sku, product])
);

const pendingSkus = new Set([
  'MOCHI_OREO_CHEESE',
  'MOCHI_OREO_CREAM',
  'DAIFUKU_MOCHI_STRAWBERRY_WHIPCREAM',
  'DAIFUKU_MOCHI_STRAWBERRY_CHOCOCREAM',
  'SOFT_COOKIES_COKLAT_CHEESE',
  'SOFT_COOKIES_MATCHA_CHEESE',
]);

const normalizeExtractedOrder = (payload) => {
  if (
    !payload ||
    !Array.isArray(payload.items) ||
    !Array.isArray(payload.unmatched) ||
    !payload.unmatched.every((item) => typeof item === 'string')
  ) {
    throw new Error('Respons ekstraksi AI tidak sesuai kontrak.');
  }

  if (payload.items.length > MAX_ITEMS) {
    throw new Error('Jumlah item AI melebihi batas.');
  }

  const unmatched = [...payload.unmatched];
  const quantities = new Map();
  const rejectedSkus = new Set();

  for (const item of payload.items) {
    if (!item || typeof item.menu_id !== 'string') {
      unmatched.push('Menu ID dari AI tidak valid.');
      continue;
    }

    const sku = item.menu_id;

    if (
      item.matched !== true ||
      !Number.isSafeInteger(item.qty) ||
      item.qty < 1 ||
      item.qty > MAX_QUANTITY
    ) {
      rejectedSkus.add(sku);
      unmatched.push(`Item AI tidak valid: ${sku}`);
      continue;
    }

    if (pendingSkus.has(sku)) {
      unmatched.push(`Varian belum dikonfirmasi UMKM: ${sku}`);
      continue;
    }

    if (!productBySku.has(sku)) {
      unmatched.push(`SKU tidak terdaftar di POS: ${sku}`);
      continue;
    }

    const qty = (quantities.get(sku) || 0) + item.qty;

    if (qty > MAX_QUANTITY) {
      rejectedSkus.add(sku);
      unmatched.push(`Total quantity melebihi batas: ${sku}`);
      continue;
    }

    quantities.set(sku, qty);
  }

  const items = [];
  let total = 0;

  for (const [sku, qty] of quantities) {
    if (rejectedSkus.has(sku)) continue;

    const product = productBySku.get(sku);
    const subtotal = product.price * qty;

    if (
      !Number.isSafeInteger(subtotal) ||
      subtotal < 1 ||
      subtotal > MAX_INTEGER ||
      total + subtotal > MAX_INTEGER
    ) {
      throw new Error('Nilai draf pesanan melebihi batas.');
    }

    items.push({
      sku,
      menu_id: sku,
      name: product.name,
      variant: product.variant,
      qty,
      price: product.price,
      subtotal,
    });

    total += subtotal;
  }

  if (!items.length && !unmatched.length) {
    unmatched.push('Tidak ada item pesanan yang dapat dikonfirmasi.');
  }

  return {
    items,
    unmatched: [...new Set(unmatched)],
    note: typeof payload.note === 'string' ? payload.note : '',
    total,
    needs_review: true,
    requires_cashier_confirmation: true,
    price_verified: false,
    stock_verified: false,
  };
};

const normalizeRoutedResponse = (payload) => {
  const intents = {
    tanya_produk: 'ask_menu',
    pemesanan: 'extract_order',
    rekomendasi_paket: 'recommend_bundle',
    keluhan: 'handoff_to_cashier',
    lainnya: 'fallback',
  };

  const statuses = [
    'completed',
    'needs_clarification',
    'requires_human',
  ];

  if (
    !Object.hasOwn(intents, payload.intent) ||
    intents[payload.intent] !== payload.action ||
    !statuses.includes(payload.status) ||
    !Number.isFinite(payload.confidence) ||
    payload.confidence < 0 ||
    payload.confidence > 1 ||
    !payload.data ||
    typeof payload.data !== 'object' ||
    Array.isArray(payload.data)
  ) {
    throw new Error('Respons routing AI tidak sesuai kontrak.');
  }

  if (
    payload.action === 'extract_order' &&
    payload.status === 'completed'
  ) {
    return {
      ...payload,
      data: normalizeExtractedOrder(payload.data),
    };
  }

  return payload;
};

const proxyAiRequest = (endpoint) => async (req, res) => {
  try {
    const upstream = await requestAi(endpoint, req.body);
    let payload = upstream.payload;

    if (!upstream.ok) {
      if ([401, 403].includes(upstream.status)) {
        return res.status(502).json({
          status: 'error',
          code: 'AI_AUTH_FAILED',
          message: 'Autentikasi layanan AI gagal.',
        });
      }

      const safeStatus = [400, 422, 429, 503].includes(upstream.status)
        ? upstream.status
        : 502;

      const upstreamError = payload?.error;

      const response = {
        status: 'error',
        code: safeStatus === 502
          ? 'AI_UPSTREAM_ERROR'
          : typeof upstreamError?.code === 'string'
            ? upstreamError.code
            : 'AI_UPSTREAM_ERROR',

        message: safeStatus === 502
          ? 'Layanan AI gagal memproses permintaan.'
          : typeof upstreamError?.message === 'string'
            ? upstreamError.message
            : 'Layanan AI gagal memproses permintaan.',
      };

      if (safeStatus === 422) {
        if (typeof upstreamError?.suggested_intent === 'string') {
          response.suggested_intent = upstreamError.suggested_intent;
        }

        if (
          Number.isFinite(upstreamError?.confidence) &&
          upstreamError.confidence >= 0 &&
          upstreamError.confidence <= 1
        ) {
          response.confidence = upstreamError.confidence;
        }
      }

      return res.status(safeStatus).json(response);
    }

    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return res.status(502).json({
        status: 'error',
        code: 'AI_INVALID_RESPONSE',
        message: 'Respons AI tidak valid.',
      });
    }

    try {
      if (endpoint === 'extract-order') {
        payload = normalizeExtractedOrder(payload);
      }

      if (endpoint === 'route-intent') {
        payload = normalizeRoutedResponse(payload);
      }

      if (endpoint === 'health' && payload.status !== 'ok') {
        throw new Error('Invalid AI health response');
      }
    } catch {
      return res.status(502).json({
        status: 'error',
        code: 'AI_INVALID_RESPONSE',
        message: 'Struktur respons AI tidak valid.',
      });
    }

    return res.status(200).json({
      status: 'success',
      data: payload,
    });
  } catch (error) {
    if (error.code === 'AI_NOT_CONFIGURED') {
      return res.status(503).json({
        status: 'error',
        code: 'AI_NOT_CONFIGURED',
        message: 'Konfigurasi layanan AI belum tersedia atau tidak valid.',
      });
    }

    const timedOut = [
      'ECONNABORTED',
      'ETIMEDOUT',
      'ERR_CANCELED',
    ].includes(error.code);

    return res.status(timedOut ? 504 : 503).json({
      status: 'error',
      code: timedOut
        ? 'AI_TIMEOUT'
        : 'AI_SERVICE_UNAVAILABLE',

      message: timedOut
        ? 'Layanan AI terlalu lama merespons.'
        : 'Layanan AI sedang tidak tersedia.',
    });
  }
};

module.exports = {
  proxyAiRequest,
  normalizeExtractedOrder,
  normalizeRoutedResponse,
};

