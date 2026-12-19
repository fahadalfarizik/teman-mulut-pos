const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const {
  getAiConfig,
  requestAi,
} = require('../src/config/aiClient');

const app = require('../src/app');

const envKeys = [
  'AI_SERVICE_URL',
  'AI_SERVICE_USERNAME',
  'AI_SERVICE_PASSWORD',
  'AI_TIMEOUT_MS',
];

const originalEnv = Object.fromEntries(
  envKeys.map(key => [key, process.env[key]])
);

let aiServer;
let backendServer;
let redirectServer;

let aiUrl;
let backendUrl;
let redirectUrl;

let lastRequest;
let redirectHits = 0;
let mode = 'normal';

const listen = server => new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => {
    resolve(`http://127.0.0.1:${server.address().port}`);
  });
});

const close = server => new Promise(resolve => {
  if (!server) return resolve();
  server.close(resolve);
  server.closeAllConnections();
});

const configure = (overrides = {}) => {
  for (const key of envKeys) {
    delete process.env[key];
  }

  Object.assign(process.env, {
    AI_SERVICE_URL: aiUrl,
    AI_TIMEOUT_MS: '1000',
    ...overrides,
  });

  mode = 'normal';
};

const json = (res, status, body) => {
  res.writeHead(status, {
    'content-type': 'application/json',
  });

  res.end(JSON.stringify(body));
};

before(async () => {
  redirectServer = http.createServer((req, res) => {
    redirectHits++;
    json(res, 200, { status: 'ok' });
  });

  redirectUrl = await listen(redirectServer);

  aiServer = http.createServer(async (req, res) => {
    let raw = '';

    for await (const chunk of req) {
      raw += chunk;
    }

    lastRequest = {
      method: req.method,
      path: req.url,
      headers: req.headers,
      body: raw ? JSON.parse(raw) : null,
    };

    if (mode === 'unauthorized') {
      return json(res, 401, {
        message: 'Private upstream information',
      });
    }

    if (mode === 'forbidden') {
      return json(res, 403, {
        message: 'Private upstream information',
      });
    }

    if (mode === 'redirect') {
      res.writeHead(302, {
        location: redirectUrl,
      });

      return res.end();
    }

    if (mode === 'invalid-health') {
      return json(res, 200, {
        status: 'unexpected',
      });
    }

    if (mode === 'large-response') {
      return json(res, 200, {
        data: 'x'.repeat(2 * 1024 * 1024),
      });
    }

    if (req.url === '/api/v1/health') {
      return json(res, 200, {
        status: 'ok',
        model_version: 'mock-test',
      });
    }

    return json(res, 200, {
      intent: 'pemesanan',
      confidence: 0.95,
    });
  });

  aiUrl = await listen(aiServer);

  backendServer = http.createServer(app);
  backendUrl = await listen(backendServer);
});

after(async () => {
  await close(backendServer);
  await close(aiServer);
  await close(redirectServer);

  for (const key of envKeys) {
    if (originalEnv[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = originalEnv[key];
    }
  }
});

test('CLIENT-01: accepts local HTTP configuration', () => {
  configure();

  assert.equal(getAiConfig().baseUrl, aiUrl);
});

test('CLIENT-02: accepts remote HTTPS with credentials', () => {
  configure({
    AI_SERVICE_URL: 'https://example.com',
    AI_SERVICE_USERNAME: 'test-user',
    AI_SERVICE_PASSWORD: 'test-password',
  });

  const config = getAiConfig();

  assert.equal(config.baseUrl, 'https://example.com');
  assert.equal(config.auth.username, 'test-user');
});

test('CLIENT-03: rejects remote insecure HTTP', () => {
  configure({
    AI_SERVICE_URL: 'http://example.com',
    AI_SERVICE_USERNAME: 'test-user',
    AI_SERVICE_PASSWORD: 'test-password',
  });

  assert.throws(getAiConfig, {
    code: 'AI_NOT_CONFIGURED',
  });
});

test('CLIENT-04: rejects remote URL without credentials', () => {
  configure({
    AI_SERVICE_URL: 'https://example.com',
  });

  assert.throws(getAiConfig, {
    code: 'AI_NOT_CONFIGURED',
  });
});

test('CLIENT-05: rejects incomplete credentials', () => {
  configure({
    AI_SERVICE_USERNAME: 'test-user',
  });

  assert.throws(getAiConfig, {
    code: 'AI_NOT_CONFIGURED',
  });
});

test('CLIENT-06: rejects credentials embedded in URL', () => {
  configure({
    AI_SERVICE_URL: 'https://user:password@example.com',
  });

  assert.throws(getAiConfig, {
    code: 'AI_NOT_CONFIGURED',
  });
});

test('CLIENT-07: rejects URL query and fragment', () => {
  for (const suffix of ['?token=test', '#fragment']) {
    configure({
      AI_SERVICE_URL: aiUrl + suffix,
    });

    assert.throws(getAiConfig, {
      code: 'AI_NOT_CONFIGURED',
    });
  }
});

test('CLIENT-08: rejects invalid Basic Auth username', () => {
  configure({
    AI_SERVICE_USERNAME: 'invalid:user',
    AI_SERVICE_PASSWORD: 'test-password',
  });

  assert.throws(getAiConfig, {
    code: 'AI_NOT_CONFIGURED',
  });
});

test('CLIENT-09: accepts timeout of 120 seconds', () => {
  configure({
    AI_TIMEOUT_MS: '120000',
  });

  assert.equal(getAiConfig().timeout, 120000);
});

test('CLIENT-10: defaults invalid timeout safely', () => {
  for (const timeout of ['abc', '-1', '999', '120001']) {
    configure({
      AI_TIMEOUT_MS: timeout,
    });

    assert.equal(getAiConfig().timeout, 120000);
  }
});

test('CLIENT-11: rejects unapproved endpoints', async () => {
  configure();

  await assert.rejects(
    requestAi('../private'),
    { code: 'AI_INVALID_ENDPOINT' }
  );
});

test('CLIENT-12: sends correct Basic Auth header', async () => {
  configure({
    AI_SERVICE_USERNAME: 'test-user',
    AI_SERVICE_PASSWORD: 'test-password',
  });

  await requestAi('predict-intent', {
    text: 'Pesan mochi',
  });

  const expected = 'Basic ' + Buffer
    .from('test-user:test-password')
    .toString('base64');

  assert.equal(lastRequest.headers.authorization, expected);
});

test('CLIENT-13: supports local requests without credentials', async () => {
  configure();

  await requestAi('predict-intent', {
    text: 'Pesan mochi',
  });

  assert.equal(lastRequest.headers.authorization, undefined);
});

test('CLIENT-14: sends ngrok bypass header', async () => {
  configure();

  await requestAi('predict-intent', {
    text: 'Pesan mochi',
  });

  assert.equal(
    lastRequest.headers['ngrok-skip-browser-warning'],
    'true'
  );
});

test('CLIENT-15: health uses GET without request body', async () => {
  configure();

  const result = await requestAi('health');

  assert.equal(result.status, 200);
  assert.equal(result.payload.status, 'ok');
  assert.equal(lastRequest.method, 'GET');
  assert.equal(lastRequest.path, '/api/v1/health');
  assert.equal(lastRequest.body, null);
});

test('CLIENT-16: Express AI health endpoint works', async () => {
  configure();

  const response = await fetch(
    `${backendUrl}/api/v1/ai/health`
  );

  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.status, 'success');
  assert.equal(body.data.status, 'ok');
});

test('CLIENT-17: rejects invalid health response', async () => {
  configure();
  mode = 'invalid-health';

  const response = await fetch(
    `${backendUrl}/api/v1/ai/health`
  );

  const body = await response.json();

  assert.equal(response.status, 502);
  assert.equal(body.code, 'AI_INVALID_RESPONSE');
});

test('CLIENT-18: maps upstream authentication failures safely', async () => {
  configure();

  for (const scenario of ['unauthorized', 'forbidden']) {
    mode = scenario;

    const response = await fetch(
      `${backendUrl}/api/v1/ai/health`
    );

    const body = await response.json();

    assert.equal(response.status, 502);
    assert.equal(body.code, 'AI_AUTH_FAILED');

    assert.ok(
      !JSON.stringify(body).includes('Private upstream information')
    );
  }
});

test('CLIENT-19: never follows upstream redirects', async () => {
  configure({
    AI_SERVICE_USERNAME: 'test-user',
    AI_SERVICE_PASSWORD: 'test-password',
  });

  mode = 'redirect';

  const count = redirectHits;

  const result = await requestAi('health');

  assert.equal(result.status, 302);
  assert.equal(result.ok, false);
  assert.equal(redirectHits, count);
});

test('CLIENT-20: rejects oversized upstream responses', async () => {
  configure();
  mode = 'large-response';

  await assert.rejects(
    requestAi('health')
  );
});
