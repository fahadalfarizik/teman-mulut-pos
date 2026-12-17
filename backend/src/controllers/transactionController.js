const pool = require('../config/db');
const httpError = require('../utils/httpError');

const formatTransaction = (row, items) => ({
  id: `TRX-${String(row.id).padStart(5, '0')}`,
  createdAt: row.created_at,
  items,
  total: row.total,
  payment: { method: row.payment_method, status: row.payment_status },
  channel: row.channel,
});

const getTransactions = async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT t.*,
        COALESCE(
          json_agg(json_build_object(
            'sku', i.sku, 'name', i.name, 'variant', i.variant,
            'qty', i.qty, 'price', i.price, 'subtotal', i.subtotal
          ) ORDER BY i.id) FILTER (WHERE i.id IS NOT NULL), '[]'
        ) AS items
      FROM transactions t
      LEFT JOIN transaction_items i ON i.transaction_id = t.id
      GROUP BY t.id
      ORDER BY t.created_at DESC`);
    res.status(200).json({
      status: 'success',
      data: rows.map((r) => formatTransaction(r, r.items)),
    });
  } catch (err) {
    next(err);
  }
};

const createTransaction = async (req, res, next) => {
  const { items, payment, channel } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // gabungkan SKU yang dobel, urutkan supaya lock konsisten
    const qtyBySku = new Map();
    for (const it of items) qtyBySku.set(it.sku, (qtyBySku.get(it.sku) || 0) + it.qty);
    const skus = [...qtyBySku.keys()];

    // FOR UPDATE: kunci baris produk selama transaksi berjalan, biar stok nggak balapan
    const { rows: products } = await client.query(
      'SELECT sku, name, variant, price, stock FROM products WHERE sku = ANY($1) ORDER BY sku FOR UPDATE',
      [skus]
    );

    const missing = skus.filter((s) => !products.some((p) => p.sku === s));
    if (missing.length) throw httpError(404, `Produk tidak ditemukan: ${missing.join(', ')}`);

    const lines = products.map((p) => {
      const qty = qtyBySku.get(p.sku);
      if (p.stock < qty) {
        throw httpError(409, `Stok ${p.name} (${p.variant}) tidak cukup. Tersedia ${p.stock}, diminta ${qty}`);
      }
      return { sku: p.sku, name: p.name, variant: p.variant, qty, price: p.price, subtotal: p.price * qty };
    });
    const total = lines.reduce((sum, l) => sum + l.subtotal, 0);

    const { rows: [trx] } = await client.query(
      `INSERT INTO transactions (total, payment_method, payment_status, channel)
       VALUES ($1, $2, 'paid', $3) RETURNING *`,
      [total, payment.method, channel]
    );

    for (const l of lines) {
      await client.query(
        `INSERT INTO transaction_items (transaction_id, sku, name, variant, qty, price, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [trx.id, l.sku, l.name, l.variant, l.qty, l.price, l.subtotal]
      );
      await client.query('UPDATE products SET stock = stock - $1 WHERE sku = $2', [l.qty, l.sku]);
    }

    await client.query('COMMIT');
    res.status(200).json({
      status: 'success',
      message: 'Transaksi berhasil disimpan',
      data: formatTransaction(trx, lines),
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

module.exports = { getTransactions, createTransaction };