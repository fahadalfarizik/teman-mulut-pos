const express = require('express');
const cors = require('cors');
const productRoutes = require('./routes/productRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const aiRoutes = require('./routes/aiRoutes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => res.json({ message: 'Teman Mulut POS API' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

['/api', '/api/v1'].forEach((prefix) => {
  app.use(`${prefix}/products`, productRoutes);
  app.use(`${prefix}/transactions`, transactionRoutes);
});

app.use('/api/v1/ai', aiRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;