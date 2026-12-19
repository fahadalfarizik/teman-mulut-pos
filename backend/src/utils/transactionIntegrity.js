
const httpError = require('./httpError');

const MAX_POSTGRES_INTEGER = 2147483647;
const MAX_AGGREGATE_QUANTITY = 1000;

// ========================================
// Aggregate quantity validation
// ========================================

const aggregateItems = (items) => {
  const qtyBySku = new Map();

  for (const item of items) {
    const qty =
      (qtyBySku.get(item.sku) || 0) + item.qty;

    if (
      !Number.isSafeInteger(qty) ||
      qty < 1 ||
      qty > MAX_AGGREGATE_QUANTITY
    ) {
      throw httpError(
        400,
        `Total quantity SKU ${item.sku} harus antara 1 dan ${MAX_AGGREGATE_QUANTITY}`
      );
    }

    qtyBySku.set(item.sku, qty);
  }

  return qtyBySku;
};

// ========================================
// Monetary value validation
// ========================================

const validateAmount = (amount, label) => {
  if (
    !Number.isSafeInteger(amount) ||
    amount < 1 ||
    amount > MAX_POSTGRES_INTEGER
  ) {
    throw httpError(
      400,
      `${label} harus antara 1 dan ${MAX_POSTGRES_INTEGER}`
    );
  }

  return amount;
};

// ========================================
// Transaction line validation
// ========================================

const buildTransactionLines = (products, qtyBySku) => {
  const skus = [...qtyBySku.keys()];

  const missing = skus.filter(
    (sku) => !products.some(
      (product) => product.sku === sku
    )
  );

  if (missing.length) {
    throw httpError(
      404,
      `Produk tidak ditemukan: ${missing.join(', ')}`
    );
  }

  return products.map((product) => {
    const qty = qtyBySku.get(product.sku);

    if (product.stock < qty) {
      throw httpError(
        409,
        `Stok ${product.name} (${product.variant}) tidak cukup. Tersedia ${product.stock}, diminta ${qty}`
      );
    }

    const subtotal = validateAmount(
      product.price * qty,
      `Subtotal SKU ${product.sku}`
    );

    return {
      sku: product.sku,
      name: product.name,
      variant: product.variant,
      qty,
      price: product.price,
      subtotal,
    };
  });
};

// ========================================
// Transaction total validation
// ========================================

const calculateTotal = (lines) => {
  let total = 0;

  for (const line of lines) {
    const subtotal = validateAmount(
      line.subtotal,
      'Subtotal transaksi'
    );

    total = validateAmount(
      total + subtotal,
      'Total transaksi'
    );
  }

  return validateAmount(
    total,
    'Total transaksi'
  );
};

module.exports = {
  aggregateItems,
  buildTransactionLines,
  calculateTotal,
};
