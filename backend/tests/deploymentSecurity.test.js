const { test } = require('node:test');
const assert = require('node:assert/strict');

process.env.DEMO_AUTH_ENABLED = 'true';
process.env.DEMO_USERNAME = 'test-cashier';
process.env.DEMO_PASSWORD = 'test-only-password';

const app = require('../src/app');

test('Deployment security HTTP checks', async (t) => {
  const server = app.listen(0, '127.0.0.1');

  await new Promise(resolve => {
    if (server.listening) resolve();
    else server.once('listening', resolve);
  });

  t.after(() => new Promise(resolve => {
    server.close(resolve);
  }));

  const base = `http://127.0.0.1:${server.address().port}`;

  const auth = 'Basic ' + Buffer.from(
    'test-cashier:test-only-password'
  ).toString('base64');

  await t.test('SEC-01: public health remains accessible', async () => {
    const response = await fetch(`${base}/api/health`);
    assert.equal(response.status, 200);
  });

  await t.test('SEC-02: products require authentication', async () => {
    const response = await fetch(`${base}/api/v1/products`);
    assert.equal(response.status, 401);
    assert.match(response.headers.get('www-authenticate'), /Basic/);
  });

  await t.test('SEC-03: transactions require authentication', async () => {
    const response = await fetch(`${base}/api/v1/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    assert.equal(response.status, 401);
  });

  await t.test('SEC-04: AI requires authentication', async () => {
    const response = await fetch(`${base}/api/v1/ai/health`);
    assert.equal(response.status, 401);
  });

  await t.test('SEC-05: invalid credentials are rejected', async () => {
    const response = await fetch(`${base}/api/v1/products`, {
      headers: {
        Authorization: 'Basic ' +
          Buffer.from('test-cashier:wrong').toString('base64'),
      },
    });
    assert.equal(response.status, 401);
  });

  await t.test('SEC-06: valid credentials pass authentication', async () => {
    const response = await fetch(`${base}/api/v1/transactions`, {
      method: 'POST',
      headers: {
        Authorization: auth,
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
    assert.equal(response.status, 400);
  });

  await t.test('SEC-07: security headers are present', async () => {
    const response = await fetch(`${base}/api/health`);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-powered-by'), null);
  });

  await t.test('SEC-08: legacy API requires authentication', async () => {
    const response = await fetch(`${base}/api/products`);
    assert.equal(response.status, 401);
  });

  await t.test('SEC-09: unapproved origin receives no CORS access', async () => {
    const response = await fetch(`${base}/api/health`, {
      headers: { Origin: 'https://unapproved.example' },
    });
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  });

  await t.test('SEC-10: AI rate limit is enforced', async () => {
    for (let i = 0; i < 11; i++) {
      const response = await fetch(`${base}/api/v1/ai/extract-order`, {
        method: 'POST',
        headers: {
          Authorization: auth,
          'Content-Type': 'application/json',
        },
        body: '{}',
      });

      assert.equal(response.status, i < 10 ? 400 : 429);
    }
  });
});
