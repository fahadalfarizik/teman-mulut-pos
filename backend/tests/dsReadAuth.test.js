const { test } = require('node:test');
const assert = require('node:assert/strict');
const auth = require('../src/middlewares/demoAuth');

test('restricted analytics role enforces exact GET allowlist and distinct credentials', async (t) => {
  Object.assign(process.env, { NODE_ENV: 'production', DEMO_USERNAME: 'demo_test', DEMO_PASSWORD: 'demo_test_secret', DS_READ_USERNAME: 'ds_test', DS_READ_PASSWORD: 'ds_test_secret' });
  function request(method, path, credentials) {
    let status = 0;
    let continued = false;
    const req = { method, path, headers: { authorization: credentials ? 'Basic ' + Buffer.from(credentials).toString('base64') : '' } };
    const res = { set() {}, status(value) { status = value; return this; }, json() {} };
    auth(req, res, () => { continued = true; });
    return continued ? 200 : status;
  }
  for (const path of ['/v1/products', '/v1/transactions']) {
    await t.test('allows GET ' + path, () => assert.equal(request('GET', path, 'ds_test:ds_test_secret'), 200));
    await t.test('denies POST ' + path, () => assert.equal(request('POST', path, 'ds_test:ds_test_secret'), 403));
  }
  for (const path of ['/v1/auth/session', '/v1/ai/health', '/v1/products/other', '/products']) {
    await t.test('denies ' + path, () => assert.equal(request('GET', path, 'ds_test:ds_test_secret'), 403));
  }
  await t.test('invalid credentials are rejected', () => {
    assert.equal(request('GET', '/v1/products', 'ds_test:wrong'), 401);
    assert.equal(request('GET', '/v1/products'), 401);
  });
  await t.test('demo retains write permission', () => assert.equal(request('POST', '/v1/transactions', 'demo_test:demo_test_secret'), 200));
  await t.test('shared or partial analytics credentials cannot authenticate', () => {
    process.env.DS_READ_PASSWORD = 'demo_test_secret';
    assert.equal(request('GET', '/v1/products', 'ds_test:demo_test_secret'), 401);
    delete process.env.DS_READ_PASSWORD;
    assert.equal(request('GET', '/v1/products', 'ds_test:ds_test_secret'), 401);
  });
});
