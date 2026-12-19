const pool = require('../config/db');
const httpError = require('../utils/httpError');

const getProducts = async (req, res, next) => {
  try {
    const { category } = req.query;
    const { rows } = category
      ? await pool.query('SELECT * FROM products WHERE category = $1 ORDER BY sku', [category])
      : await pool.query('SELECT * FROM products ORDER BY sku');
    res.status(200).json({ status: 'success', data: rows });
  } catch (err) {
    next(err);
  }
};

const createProduct = async (req, res, next) => {
  const { sku, name, variant, category, price, stock } = req.body;
  try {
    const { rows } = await pool.query(
      `INSERT INTO products (sku, name, variant, category, price, stock)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [sku, name, variant, category, price, stock]
    );
    res.status(200).json({ status: 'success', message: 'Produk berhasil ditambahkan', data: rows[0] });
  } catch (err) {
    if (err.code === '23505') return next(httpError(409, `SKU ${sku} sudah terdaftar`));
    next(err);
  }
};

module.exports = { getProducts, createProduct };