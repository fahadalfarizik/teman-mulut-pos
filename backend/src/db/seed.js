require('dotenv').config();
const pool = require('../config/db');
const PRODUCTS = require('./products.seed');

// TODO: angka sementara untuk testing. Ganti sesuai stok awal yang disepakati tim/UMKM.
const INITIAL_STOCK = 100;

(async () => {
  for (const p of PRODUCTS) {
    await pool.query(
      `INSERT INTO products (sku, name, variant, category, price, stock)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (sku) DO UPDATE
       SET name = EXCLUDED.name, variant = EXCLUDED.variant,
           category = EXCLUDED.category, price = EXCLUDED.price`,
      [p.sku, p.name, p.variant, p.category, p.price, INITIAL_STOCK]
    );
  }
  console.log(`Seed selesai: ${PRODUCTS.length} produk`);
  await pool.end();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});