const pool = require('../config/db');

const {
  aggregateItems,
  buildTransactionLines,
  calculateTotal,
} = require('../utils/transactionIntegrity');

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

  // Validasi quantity sebelum mengambil koneksi database
  let qtyBySku;

  try {
    qtyBySku = aggregateItems(items);
  } catch (err) {
    return next(err);
  }

  const skus = [...qtyBySku.keys()];
  let client;
  let transactionStarted = false;
  let releaseError;

  try {
    client = await pool.connect();

    await client.query('BEGIN');

    transactionStarted = true;

    // Kunci produk dengan urutan SKU yang konsisten
    const { rows: products } = await client.query(
      `SELECT sku, name, variant, price, stock
       FROM products
       WHERE sku = ANY($1)
       ORDER BY sku
       FOR UPDATE`,
      [skus]
    );

    // Validasi produk, stok, harga, dan subtotal
    const lines = buildTransactionLines(
      products,
      qtyBySku
    );

    // Validasi total sebelum menyimpan transaksi
    const total = calculateTotal(lines);

    const { rows: [trx] } = await client.query(
      `INSERT INTO transactions
        (total, payment_method, payment_status, channel)
       VALUES ($1, $2, 'paid', $3)
       RETURNING *`,
      [total, payment.method, channel]
    );

    for (const line of lines) {
      await client.query(
        `INSERT INTO transaction_items
          (transaction_id, sku, name, variant, qty, price, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          trx.id,
          line.sku,
          line.name,
          line.variant,
          line.qty,
          line.price,
          line.subtotal,
        ]
      );

      await client.query(
        'UPDATE products SET stock = stock - $1 WHERE sku = $2',
        [line.qty, line.sku]
      );
    }

    await client.query('COMMIT');
    transactionStarted = false;

    res.status(200).json({
      status: 'success',
      message: 'Transaksi berhasil disimpan',
      data: formatTransaction(trx, lines),
    });
  } catch (err) {
    if (client && transactionStarted) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        releaseError = rollbackError;
      }
    } else if (client) {
      releaseError = err;
    }

    next(err);
  } finally {
    if (client) {
      if (releaseError) {
        client.release(releaseError);
      } else {
        client.release();
      }
    }
  }
};


module.exports = { getTransactions, createTransaction };
