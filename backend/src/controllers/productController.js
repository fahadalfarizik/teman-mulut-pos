const products = [];

const getProducts = (req, res) => {
  res.status(200).json({ status: 'success', data: products });
};

const createProduct = (req, res) => {
  const prd = { id: products.length + 1, ...req.body, createdAt: new Date().toISOString() };
  products.push(prd);
  res.status(200).json({ status: 'success', message: 'Produk berhasil disimpan', data: prd });
};

module.exports = { getProducts, createProduct };