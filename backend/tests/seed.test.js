const test = require('node:test');
const assert = require('node:assert/strict');

const {
  parseInitialStock,
  validateCatalog,
  seedProducts
} = require('../src/db/seed');

const PRODUCTS = require('../src/db/products.seed');

const sample = {
  sku: 'TEST_PRODUCT',
  name: 'Test Product',
  variant: 'Satuan',
  category: 'Test',
  price: 10000
};

function createMockPool(options = {}) {
  const calls = [];
  const releases = [];

  let connectCount = 0;
  let insertCount = 0;

  const client = {
    async query(sql, params) {
      calls.push({ sql, params });

      if (sql === 'BEGIN' && options.beginError) {
        throw options.beginError;
      }

      if (sql.startsWith('INSERT INTO products')) {
        insertCount += 1;

        if (insertCount === options.failAtInsert) {
          throw options.insertError;
        }
      }

      if (sql === 'COMMIT' && options.commitError) {
        throw options.commitError;
      }

      if (sql === 'ROLLBACK' && options.rollbackError) {
        throw options.rollbackError;
      }

      return { rowCount: 1 };
    },

    release(error) {
      releases.push(error);
    }
  };

  const pool = {
    async connect() {
      connectCount += 1;

      if (options.connectError) {
        throw options.connectError;
      }

      return client;
    }
  };

  return {
    pool,
    calls,
    releases,
    getConnectCount: () => connectCount
  };
}

test('SEED-01: defaults initial stock to zero', () => {
  assert.equal(parseInitialStock(), 0);
});

test('SEED-02: accepts configured testing stock', () => {
  assert.equal(parseInitialStock('100'), 100);
});

test('SEED-03: rejects negative stock', () => {
  assert.throws(() => parseInitialStock('-1'));
});

test('SEED-04: rejects fractional stock', () => {
  assert.throws(() => parseInitialStock('1.5'));
});

test('SEED-05: rejects invalid stock text', () => {
  for (const value of ['', 'abc', 'NaN', 'Infinity']) {
    assert.throws(() => parseInitialStock(value));
  }
});

test('SEED-06: enforces PostgreSQL integer limit', () => {
  assert.equal(parseInitialStock('2147483647'), 2147483647);
  assert.throws(() => parseInitialStock('2147483648'));
});

test('SEED-07: validates actual catalog', () => {
  assert.doesNotThrow(() => validateCatalog(PRODUCTS));
});

test('SEED-08: rejects duplicate SKUs', () => {
  assert.throws(() => validateCatalog([sample, sample]));
});

test('SEED-09: rejects invalid product metadata', () => {
  assert.throws(() => validateCatalog([
    { ...sample, name: '' }
  ]));

  assert.throws(() => validateCatalog([
    { ...sample, sku: 'invalid sku' }
  ]));
});

test('SEED-10: rejects invalid product prices', () => {
  for (const price of [0, -1, 1.5, 2147483648]) {
    assert.throws(() => validateCatalog([
      { ...sample, price }
    ]));
  }
});

test('SEED-11: rejects invalid catalog before connecting', async () => {
  const mock = createMockPool();

  await assert.rejects(
    seedProducts(mock.pool, [], 100)
  );

  assert.equal(mock.getConnectCount(), 0);
});

test('SEED-12: rejects invalid stock before connecting', async () => {
  const mock = createMockPool();

  await assert.rejects(
    seedProducts(mock.pool, [sample], -1)
  );

  assert.equal(mock.getConnectCount(), 0);
});

test('SEED-13: commits all 35 products atomically', async () => {
  const mock = createMockPool();

  const count = await seedProducts(
    mock.pool,
    PRODUCTS,
    100
  );

  assert.equal(count, 35);
  assert.equal(mock.getConnectCount(), 1);
  assert.equal(mock.calls.length, 37);
  assert.equal(mock.calls[0].sql, 'BEGIN');
  assert.equal(mock.calls.at(-1).sql, 'COMMIT');

  const inserts = mock.calls.slice(1, -1);

  assert.equal(inserts.length, 35);

  for (const call of inserts) {
    assert.match(call.sql, /^INSERT INTO products/);
  }

  assert.deepEqual(mock.releases, [undefined]);
});

test('SEED-14: uses configured stock and product parameters', async () => {
  const mock = createMockPool();

  await seedProducts(mock.pool, [sample], 100);

  assert.deepEqual(mock.calls[1].params, [
    sample.sku,
    sample.name,
    sample.variant,
    sample.category,
    sample.price,
    100
  ]);
});

test('SEED-15: upsert does not overwrite existing stock', async () => {
  const mock = createMockPool();

  await seedProducts(mock.pool, [sample], 100);

  const sql = mock.calls[1].sql;

  assert.match(sql, /ON CONFLICT \(sku\) DO UPDATE/);

  const update = sql.split('DO UPDATE')[1];

  assert.match(update, /name = EXCLUDED.name/);
  assert.match(update, /variant = EXCLUDED.variant/);
  assert.match(update, /category = EXCLUDED.category/);
  assert.match(update, /price = EXCLUDED.price/);
  assert.doesNotMatch(update, /\bstock\b/i);
});

test('SEED-16: processes products in deterministic SKU order', async () => {
  const mock = createMockPool();

  await seedProducts(mock.pool, [
    { ...sample, sku: 'ZZZ' },
    { ...sample, sku: 'AAA' }
  ]);

  assert.equal(mock.calls[1].params[0], 'AAA');
  assert.equal(mock.calls[2].params[0], 'ZZZ');
});

test('SEED-17: rolls back when an insert fails', async () => {
  const failure = new Error('Insert failed');

  const mock = createMockPool({
    failAtInsert: 2,
    insertError: failure
  });

  await assert.rejects(
    seedProducts(mock.pool, PRODUCTS, 100),
    error => error === failure
  );

  assert.equal(mock.calls.at(-1).sql, 'ROLLBACK');

  assert.equal(
    mock.calls.some(call => call.sql === 'COMMIT'),
    false
  );

  assert.deepEqual(mock.releases, [failure]);
});

test('SEED-18: handles BEGIN and connection failures', async () => {
  const beginError = new Error('BEGIN failed');
  const beginMock = createMockPool({ beginError });

  await assert.rejects(
    seedProducts(beginMock.pool, [sample]),
    error => error === beginError
  );

  assert.deepEqual(
    beginMock.calls.map(call => call.sql),
    ['BEGIN']
  );

  assert.deepEqual(beginMock.releases, [beginError]);

  const connectError = new Error('Connection failed');
  const connectMock = createMockPool({ connectError });

  await assert.rejects(
    seedProducts(connectMock.pool, [sample]),
    error => error === connectError
  );

  assert.equal(connectMock.calls.length, 0);
  assert.equal(connectMock.releases.length, 0);
});

test('SEED-19: attempts rollback after commit failure', async () => {
  const failure = new Error('COMMIT failed');
  const mock = createMockPool({ commitError: failure });

  await assert.rejects(
    seedProducts(mock.pool, [sample]),
    error => error === failure
  );

  assert.equal(mock.calls.at(-1).sql, 'ROLLBACK');
  assert.deepEqual(mock.releases, [failure]);
});

test('SEED-20: preserves original error if rollback fails', async () => {
  const original = new Error('Insert failed');
  const rollback = new Error('Rollback failed');

  const mock = createMockPool({
    failAtInsert: 1,
    insertError: original,
    rollbackError: rollback
  });

  await assert.rejects(
    seedProducts(mock.pool, [sample]),
    error => error === original
  );

  assert.equal(mock.calls.at(-1).sql, 'ROLLBACK');
  assert.deepEqual(mock.releases, [rollback]);
});
