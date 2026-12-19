const PRODUCTS = require('./products.seed');

const MAX_INTEGER = 2147483647;

function parseInitialStock(value = '0') {
  const text = String(value);

  if (!/^[0-9]+$/.test(text)) {
    throw new Error('Invalid SEED_INITIAL_STOCK');
  }

  const stock = Number(text);

  if (!Number.isSafeInteger(stock) || stock > MAX_INTEGER) {
    throw new Error('Invalid SEED_INITIAL_STOCK');
  }

  return stock;
}

function validateCatalog(products) {
  if (!Array.isArray(products) || products.length === 0) {
    throw new Error('Product catalog is empty or invalid');
  }

  const seen = new Set();

  for (const product of products) {
    if (!product || typeof product !== 'object') {
      throw new Error('Invalid product');
    }

    if (
      typeof product.sku !== 'string' ||
      !/^[A-Z0-9_]{1,64}$/.test(product.sku)
    ) {
      throw new Error('Invalid product SKU');
    }

    if (seen.has(product.sku)) {
      throw new Error('Duplicate product SKU: ' + product.sku);
    }

    seen.add(product.sku);

    for (const field of ['name', 'variant', 'category']) {
      if (
        typeof product[field] !== 'string' ||
        !product[field].trim()
      ) {
        throw new Error('Invalid product field: ' + field);
      }
    }

    if (
      !Number.isInteger(product.price) ||
      product.price <= 0 ||
      product.price > MAX_INTEGER
    ) {
      throw new Error('Invalid product price: ' + product.sku);
    }
  }
}

async function seedProducts(
  pool,
  products = PRODUCTS,
  initialStock = 0
) {
  validateCatalog(products);

  const stock = parseInitialStock(initialStock);
  const client = await pool.connect();

  let transactionStarted = false;
  let releaseError;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const orderedProducts = [...products].sort((a, b) =>
      a.sku < b.sku ? -1 : a.sku > b.sku ? 1 : 0
    );

    for (const product of orderedProducts) {
      await client.query(
        [
          'INSERT INTO products',
          '(sku, name, variant, category, price, stock)',
          'VALUES ($1, $2, $3, $4, $5, $6)',
          'ON CONFLICT (sku) DO UPDATE',
          'SET name = EXCLUDED.name,',
          'variant = EXCLUDED.variant,',
          'category = EXCLUDED.category,',
          'price = EXCLUDED.price'
        ].join(' '),
        [
          product.sku,
          product.name,
          product.variant,
          product.category,
          product.price,
          product.requires_variant_confirmation === true ? 0 : stock
        ]
      );
    }

    await client.query('COMMIT');
    transactionStarted = false;

    return products.length;
  } catch (error) {
    releaseError = error;

    if (transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        releaseError = rollbackError;
      }
    }

    throw error;
  } finally {
    client.release(releaseError);
  }
}

async function main() {
  require('dotenv').config();

  const stock = parseInitialStock(
    process.env.SEED_INITIAL_STOCK
  );

  const pool = require('../config/db');

  try {
    const count = await seedProducts(pool, PRODUCTS, stock);

    console.log('Seed selesai: ' + count + ' produk');
    console.log('Stok awal SKU baru: ' + stock);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error('Seed gagal:', error.message);
    process.exitCode = 1;
  });
}

module.exports = {
  parseInitialStock,
  validateCatalog,
  seedProducts
};
