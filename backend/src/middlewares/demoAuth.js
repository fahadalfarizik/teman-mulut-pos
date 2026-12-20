const crypto = require('node:crypto');

function safeEqual(a, b) {
  const left = crypto.createHash('sha256').update(a).digest();
  const right = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(left, right);
}

function demoAuth(req, res, next) {
  const enabled =
    process.env.NODE_ENV === 'production' ||
    process.env.DEMO_AUTH_ENABLED === 'true';

  if (!enabled) return next();

  const username = process.env.DEMO_USERNAME;
  const password = process.env.DEMO_PASSWORD;

  res.set('Cache-Control', 'no-store');

  if (!username || !password) {
    return res.status(503).json({
      status: 'error',
      message: 'Konfigurasi autentikasi belum tersedia',
    });
  }

  const header = req.headers.authorization || '';

  if (header.startsWith('Basic ')) {
    const decoded = Buffer.from(
      header.slice(6),
      'base64'
    ).toString('utf8');

    const separator = decoded.indexOf(':');

    if (separator >= 0) {
      const suppliedUser = decoded.slice(0, separator);
      const suppliedPassword = decoded.slice(separator + 1);

      const validUser = safeEqual(suppliedUser, username);
      const validPassword = safeEqual(suppliedPassword, password);

      if (validUser && validPassword) return next();

      // Analytics credentials can read transaction history and product metadata only.
      const dsUser = process.env.DS_READ_USERNAME;
      const dsPassword = process.env.DS_READ_PASSWORD;
      if (dsUser && dsPassword && dsUser !== username && dsPassword !== password &&
          safeEqual(suppliedUser, dsUser) && safeEqual(suppliedPassword, dsPassword)) {
        if (req.method === 'GET' && ['/v1/products', '/v1/transactions'].includes(req.path)) {
          return next();
        }
        return res.status(403).json({
          status: 'error',
          message: 'Akun analitik hanya memiliki akses baca data POS',
        });
      }
    }
  }

  res.set('WWW-Authenticate', 'Basic realm="Teman Mulut Demo"');

  return res.status(401).json({
    status: 'error',
    message: 'Autentikasi diperlukan',
  });
}

module.exports = demoAuth;
