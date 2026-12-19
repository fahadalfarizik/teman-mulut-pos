const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');

const productRoutes = require('./routes/productRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const aiRoutes = require('./routes/aiRoutes');
const demoAuth = require('./middlewares/demoAuth');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();

const production = process.env.NODE_ENV === 'production';

const allowedOrigins = (
  process.env.CORS_ORIGINS ||
  'http://localhost:5173,http://127.0.0.1:5173'
).split(',').map(origin => origin.trim()).filter(Boolean);

if (production) {
  app.set('trust proxy', 1);
}

app.disable('x-powered-by');
app.use(helmet());

app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.includes(origin));
  },
}));

app.use(express.json({ limit: '64kb' }));

app.get('/', (req, res) => {
  res.json({ message: 'Teman Mulut POS API' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

if (production || process.env.DEMO_AUTH_ENABLED === 'true') {
  app.use('/api', rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      status: 'error',
      message: 'Terlalu banyak permintaan',
    },
  }));
}

app.use('/api', demoAuth);

app.get('/api/v1/auth/session', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ status: 'success', data: { authenticated: true } });
});

if (production || process.env.DEMO_AUTH_ENABLED === 'true') {
  app.use('/api/v1/ai', rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      status: 'error',
      message: 'Batas penggunaan AI tercapai. Coba lagi nanti.',
    },
  }));
}

['/api', '/api/v1'].forEach((prefix) => {
  app.use(`${prefix}/products`, productRoutes);
  app.use(`${prefix}/transactions`, transactionRoutes);
});

app.use('/api/v1/ai', aiRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
