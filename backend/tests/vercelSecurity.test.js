const { test } = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'production';
process.env.VERCEL = '1';
process.env.DEMO_AUTH_ENABLED = 'true';
process.env.DEMO_USERNAME = 'test_demo';
process.env.DEMO_PASSWORD = 'test_only_password';
process.env.CORS_ORIGINS = 'https://demo.example.com';

const app = require('../src/app');

const authorization = 'Basic ' + Buffer.from(
  'test_demo:test_only_password'
).toString('base64');

test('Vercel production security', async (t) => {
  const server = app.listen(0, '127.0.0.1');

  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });

    const base = 'http://127.0.0.1:' + server.address().port;

    await t.test('VC-01: public health is accessible', async () => {
      const res = await fetch(base + '/api/health');
      assert.equal(res.status, 200);
      assert.equal((await res.json()).status, 'ok');
    });

    await t.test('VC-02: products require authentication', async () => {
      const res = await fetch(base + '/api/v1/products');
      assert.equal(res.status, 401);
      assert.match(res.headers.get('www-authenticate'), /Basic/);
    });

    await t.test('VC-03: transactions require authentication', async () => {
      const res = await fetch(base + '/api/v1/transactions');
      assert.equal(res.status, 401);
    });

    await t.test('VC-04: AI requires authentication', async () => {
      const res = await fetch(base + '/api/v1/ai/health');
      assert.equal(res.status, 401);
    });

    await t.test('VC-05: invalid credentials are rejected', async () => {
      const res = await fetch(base + '/api/v1/products', {
        headers: {
          Authorization: 'Basic ' + Buffer.from(
            'test_demo:wrong_password'
          ).toString('base64'),
        },
      });
      assert.equal(res.status, 401);
    });

    await t.test('VC-06: valid credentials pass middleware', async () => {
      const res = await fetch(base + '/api/v1/nonexistent', {
        headers: { Authorization: authorization },
      });
      assert.equal(res.status, 404);
    });

    await t.test('VC-07: allowed origin receives CORS access', async () => {
      const res = await fetch(base + '/api/v1/products', {
        method: 'OPTIONS',
        headers: {
          Origin: 'https://demo.example.com',
          'Access-Control-Request-Method': 'GET',
          'Access-Control-Request-Headers': 'authorization,content-type',
        },
      });

      assert.equal(res.status, 204);
      assert.equal(
        res.headers.get('access-control-allow-origin'),
        'https://demo.example.com'
      );
      assert.match(
        res.headers.get('access-control-allow-headers'),
        /authorization/i
      );
    });

    await t.test('VC-08: unknown origin receives no CORS access', async () => {
      const res = await fetch(base + '/api/v1/products', {
        headers: { Origin: 'https://unknown.example.com' },
      });

      assert.equal(
        res.headers.get('access-control-allow-origin'),
        null
      );
    });

    await t.test('VC-09: security headers remain active', async () => {
      const res = await fetch(base + '/api/health');

      assert.equal(
        res.headers.get('x-content-type-options'),
        'nosniff'
      );

      assert.equal(res.headers.get('x-powered-by'), null);
    });

    await t.test('VC-10: missing credentials fail securely', async () => {
      delete process.env.DEMO_PASSWORD;

      try {
        const res = await fetch(base + '/api/v1/products');
        assert.equal(res.status, 503);
      } finally {
        process.env.DEMO_PASSWORD = 'test_only_password';
      }
    });

    await t.test('VC-11: protected responses are not cached', async () => {
      const res = await fetch(base + '/api/v1/products');
      assert.equal(res.headers.get('cache-control'), 'no-store');
    });

  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
