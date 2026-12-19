const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../src/app');

let aiServer;
let backendServer;
let aiUrl;
let backendUrl;
let mode = 'normal';
let lastRequest;
let requestCount = 0;

const previousUrl = process.env.AI_SERVICE_URL;
const previousTimeout = process.env.AI_TIMEOUT_MS;

const order = {
  items: [
    {
      menu_id: 'MOCHI_MIX_6',
      name: 'Mochi Mix',
      qty: 1,
      matched: true,
    },
    {
      menu_id: 'DIMSUM_MENTAI_6',
      name: 'Dimsum Mentai',
      qty: 2,
      matched: true,
    },
  ],
  unmatched: [],
  note: 'Ambil jam 3 sore',
  needs_review: false,
};

const listen = (server) => new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => {
    resolve(`http://127.0.0.1:${server.address().port}`);
  });
});

const close = (server) => new Promise((resolve) => {
  if (!server) return resolve();
  server.close(resolve);
  server.closeAllConnections();
});

const sendJson = (res, status, payload) => {
  res.writeHead(status, {
    'content-type': 'application/json',
  });
  res.end(JSON.stringify(payload));
};

before(async () => {
  aiServer = http.createServer(async (req, res) => {
    let raw = '';

    for await (const chunk of req) {
      raw += chunk;
    }

    requestCount++;

    lastRequest = {
      path: req.url,
      method: req.method,
      body: JSON.parse(raw || '{}'),
    };

    if (mode === 'timeout') {
      const timer = setTimeout(() => {
        sendJson(res, 200, {});
      }, 2000);

      res.once('close', () => clearTimeout(timer));
      return;
    }

    if (mode === 'invalid-json') {
      res.writeHead(200, {
        'content-type': 'application/json',
      });
      return res.end('invalid JSON');
    }

    if (mode === 'invalid-order') {
      return sendJson(res, 200, { items: 'invalid' });
    }

    if (mode === 'low-confidence') {
      return sendJson(res, 422, {
        error: {
          code: 'LOW_CONFIDENCE',
          message: 'Confidence rendah.',
          suggested_intent: 'pemesanan',
          confidence: 0.35,
        },
      });
    }

    if (mode === 'quota') {
      return sendJson(res, 429, {
        error: {
          code: 'QUOTA_EXCEEDED',
          message: 'Kuota API habis.',
        },
      });
    }

    if (mode === 'unavailable') {
      return sendJson(res, 503, {
        error: {
          code: 'AI_SERVICE_UNAVAILABLE',
          message: 'AI tidak tersedia.',
        },
      });
    }

    if (mode === 'internal-error') {
      return sendJson(res, 500, {
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Internal diagnostic information',
        },
      });
    }

    switch (req.url) {
      case '/api/v1/predict-intent':
        return sendJson(res, 200, {
          intent: 'pemesanan',
          confidence: 0.95,
        });

      case '/api/v1/extract-order':
        return sendJson(res, 200, order);

      case '/api/v1/recommend-bundle':
        return sendJson(res, 200, {
          budget: lastRequest.body.budget,
          bundles: [],
        });

      case '/api/v1/ask-menu':
        return sendJson(res, 200, {
          answer: 'Mochi Mix Isi 6 Rp40.000.',
          in_scope: true,
        });

      case '/api/v1/route-intent':
        return sendJson(res, 200, {
          intent: 'pemesanan',
          confidence: 0.95,
          status: 'completed',
          action: 'extract_order',
          data: order,
        });

      default:
        return sendJson(res, 404, {
          error: { code: 'NOT_FOUND' },
        });
    }
  });

  aiUrl = await listen(aiServer);

  process.env.AI_SERVICE_URL = aiUrl;
  process.env.AI_TIMEOUT_MS = '1000';

  backendServer = http.createServer(app);
  backendUrl = await listen(backendServer);
});

after(async () => {
  await close(backendServer);
  await close(aiServer);

  if (previousUrl === undefined) {
    delete process.env.AI_SERVICE_URL;
  } else {
    process.env.AI_SERVICE_URL = previousUrl;
  }

  if (previousTimeout === undefined) {
    delete process.env.AI_TIMEOUT_MS;
  } else {
    process.env.AI_TIMEOUT_MS = previousTimeout;
  }
});

const post = async (endpoint, body) => {
  const response = await fetch(
    `${backendUrl}/api/v1/ai/${endpoint}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }
  );

  return {
    status: response.status,
    body: await response.json(),
  };
};

test('HTTP-01: proxies predict-intent', async () => {
  mode = 'normal';

  const result = await post('predict-intent', {
    text: 'Pesan mochi',
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.data.intent, 'pemesanan');
  assert.equal(lastRequest.path, '/api/v1/predict-intent');
  assert.equal(lastRequest.method, 'POST');
});

test('HTTP-02: proxies and normalizes extract-order', async () => {
  mode = 'normal';

  const result = await post('extract-order', {
    text: 'Pesan mochi mix isi 6 dan dimsum mentai',
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.data.total, 100000);
  assert.equal(result.body.data.items.length, 2);
  assert.equal(
    result.body.data.requires_cashier_confirmation,
    true
  );
});

test('HTTP-03: forwards bundle request parameters', async () => {
  mode = 'normal';

  const result = await post('recommend-bundle', {
    budget: 100000,
    people: 4,
    preference: 'Mochi',
  });

  assert.equal(result.status, 200);
  assert.equal(lastRequest.path, '/api/v1/recommend-bundle');
  assert.equal(lastRequest.body.budget, 100000);
  assert.equal(lastRequest.body.people, 4);
  assert.equal(lastRequest.body.preference, 'Mochi');
});

test('HTTP-04: proxies ask-menu', async () => {
  mode = 'normal';

  const result = await post('ask-menu', {
    question: 'Berapa harga mochi mix isi 6?',
  });

  assert.equal(result.status, 200);
  assert.equal(lastRequest.path, '/api/v1/ask-menu');
  assert.ok(result.body.data.answer);
});

test('HTTP-05: normalizes routed order and forwards budget', async () => {
  mode = 'normal';

  const result = await post('route-intent', {
    text: 'Pesan mochi dan dimsum',
    budget: 100000,
    people: 4,
  });

  assert.equal(result.status, 200);
  assert.equal(lastRequest.body.budget, 100000);
  assert.equal(result.body.data.action, 'extract_order');
  assert.equal(result.body.data.data.total, 100000);
});

test('HTTP-06: rejects invalid text before contacting AI', async () => {
  mode = 'normal';

  const count = requestCount;

  const result = await post('extract-order', {
    text: '   ',
  });

  assert.equal(result.status, 400);
  assert.equal(requestCount, count);
});

test('HTTP-07: rejects invalid bundle budget', async () => {
  const count = requestCount;

  const result = await post('recommend-bundle', {
    budget: -10000,
  });

  assert.equal(result.status, 400);
  assert.equal(requestCount, count);
});

test('HTTP-08: strips unknown request fields', async () => {
  mode = 'normal';

  const result = await post('predict-intent', {
    text: 'Pesan mochi',
    price: 1,
    unknown: true,
  });

  assert.equal(result.status, 200);
  assert.deepEqual(lastRequest.body, {
    text: 'Pesan mochi',
  });
});

test('HTTP-09: preserves low-confidence error details', async () => {
  mode = 'low-confidence';

  const result = await post('predict-intent', {
    text: 'Tidak jelas',
  });

  assert.equal(result.status, 422);
  assert.equal(result.body.code, 'LOW_CONFIDENCE');
  assert.equal(result.body.suggested_intent, 'pemesanan');
  assert.equal(result.body.confidence, 0.35);
});

test('HTTP-10: handles quota exceeded', async () => {
  mode = 'quota';

  const result = await post('ask-menu', {
    question: 'Harga mochi?',
  });

  assert.equal(result.status, 429);
  assert.equal(result.body.code, 'QUOTA_EXCEEDED');
});

test('HTTP-11: handles upstream service unavailable', async () => {
  mode = 'unavailable';

  const result = await post('extract-order', {
    text: 'Pesan mochi',
  });

  assert.equal(result.status, 503);
  assert.equal(result.body.code, 'AI_SERVICE_UNAVAILABLE');
});

test('HTTP-12: maps internal upstream error to 502', async () => {
  mode = 'internal-error';

  const result = await post('extract-order', {
    text: 'Pesan mochi',
  });

  assert.equal(result.status, 502);
  assert.notEqual(
    result.body.message,
    'Internal diagnostic information'
  );
});

test('HTTP-13: rejects invalid upstream JSON', async () => {
  mode = 'invalid-json';

  const result = await post('extract-order', {
    text: 'Pesan mochi',
  });

  assert.equal(result.status, 502);
  assert.equal(result.body.code, 'AI_INVALID_RESPONSE');
});

test('HTTP-14: rejects malformed extraction response', async () => {
  mode = 'invalid-order';

  const result = await post('extract-order', {
    text: 'Pesan mochi',
  });

  assert.equal(result.status, 502);
  assert.equal(result.body.code, 'AI_INVALID_RESPONSE');
});

test('HTTP-15: handles upstream timeout', async () => {
  mode = 'timeout';

  const result = await post('extract-order', {
    text: 'Pesan mochi',
  });

  assert.equal(result.status, 504);
  assert.equal(result.body.code, 'AI_TIMEOUT');
});

test('HTTP-16: handles missing AI configuration', async () => {
  delete process.env.AI_SERVICE_URL;

  try {
    const result = await post('predict-intent', {
      text: 'Pesan mochi',
    });

    assert.equal(result.status, 503);
    assert.equal(result.body.code, 'AI_NOT_CONFIGURED');
  } finally {
    process.env.AI_SERVICE_URL = aiUrl;
  }
});

test('HTTP-17: rejects invalid AI service URL', async () => {
  process.env.AI_SERVICE_URL = 'ftp://127.0.0.1';

  try {
    const result = await post('predict-intent', {
      text: 'Pesan mochi',
    });

    assert.equal(result.status, 503);
    assert.equal(result.body.code, 'AI_NOT_CONFIGURED');
  } finally {
    process.env.AI_SERVICE_URL = aiUrl;
  }
});

test('HTTP-18: preserves existing backend health endpoint', async () => {
  const response = await fetch(`${backendUrl}/api/health`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.status, 'ok');
});
