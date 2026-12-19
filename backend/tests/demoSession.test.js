const { test } = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'production';
process.env.DEMO_AUTH_ENABLED = 'true';
process.env.DEMO_USERNAME = 'test_demo';
process.env.DEMO_PASSWORD = 'test_only_password';

const app = require('../src/app');

test('Demo login session endpoint', async (t) => {
  const server = app.listen(0, '127.0.0.1');

  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });

    const url = 'http://127.0.0.1:' +
      server.address().port + '/api/v1/auth/session';

    await t.test('AUTH-01: rejects missing credentials', async () => {
      const res = await fetch(url);
      assert.equal(res.status, 401);
    });

    await t.test('AUTH-02: rejects incorrect credentials', async () => {
      const res = await fetch(url, {
        headers: {
          Authorization: 'Basic ' +
            Buffer.from('test_demo:wrong').toString('base64'),
        },
      });
      assert.equal(res.status, 401);
    });

    await t.test('AUTH-03: accepts valid credentials', async () => {
      const res = await fetch(url, {
        headers: {
          Authorization: 'Basic ' +
            Buffer.from('test_demo:test_only_password').toString('base64'),
        },
      });

      assert.equal(res.status, 200);
      assert.equal(res.headers.get('cache-control'), 'no-store');

      assert.deepEqual(await res.json(), {
        status: 'success',
        data: { authenticated: true },
      });
    });

    await t.test('AUTH-04: rejects missing server configuration', async () => {
      delete process.env.DEMO_PASSWORD;

      try {
        const res = await fetch(url);
        assert.equal(res.status, 503);
      } finally {
        process.env.DEMO_PASSWORD = 'test_only_password';
      }
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
