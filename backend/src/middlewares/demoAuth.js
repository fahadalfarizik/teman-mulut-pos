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
    }
  }

  res.set('WWW-Authenticate', 'Basic realm="Teman Mulut Demo"');

  return res.status(401).json({
    status: 'error',
    message: 'Autentikasi diperlukan',
  });
}

module.exports = demoAuth;
