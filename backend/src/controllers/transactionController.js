const transactions = [];

const getTransactions = (req, res) => {
  res.status(200).json({ status: 'success', data: transactions });
};

const createTransaction = (req, res) => {
  const trx = { id: transactions.length + 1, ...req.body, createdAt: new Date().toISOString() };
  transactions.push(trx);
  res.status(200).json({ status: 'success', message: 'Transaksi berhasil disimpan', data: trx });
};

module.exports = { getTransactions, createTransaction };