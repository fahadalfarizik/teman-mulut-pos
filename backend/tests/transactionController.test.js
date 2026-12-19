
const { test } = require('node:test');
const assert = require('node:assert/strict');

const pool = require('../src/config/db');

const {
  createTransaction,
} = require('../src/controllers/transactionController');

// ========================================
// Test fixtures
// ========================================

const createProduct = (overrides = {}) => ({
  sku: 'DIMSUM_ORIGINAL_4',
  name: 'Dimsum Original',
  variant: 'Isi 4',
  price: 15000,
  stock: 100,
  ...overrides,
});

const createRequest = (items) => ({
  body: {
    items,
    payment: {
      method: 'cash',
    },
    channel: 'offline',
  },
});

// ========================================
// Mock response and next middleware
// ========================================

const createResponse = () => {
  const response = {
    statusCode: null,
    body: null,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(body) {
      this.body = body;
      return this;
    },
  };

  return response;
};

const createNext = () => {
  const errors = [];

  const next = (error) => {
    errors.push(error);
  };

  return {
    next,
    errors,
  };
};

// ========================================
// Mock PostgreSQL client
// ========================================


const setupMockDatabase = (t, products = []) => {
  const queries = [];

  let releaseCount = 0;

  const client = {
    async query(sql, params = []) {
      const normalizedSql = sql
        .replace(/\s+/g, ' ')
        .trim();

      queries.push({
        sql: normalizedSql,
        params,
      });

      if (
        normalizedSql === 'BEGIN' ||
        normalizedSql === 'ROLLBACK' ||
        normalizedSql === 'COMMIT'
      ) {
        return { rows: [] };
      }

      if (
        normalizedSql.startsWith(
          'SELECT sku, name, variant, price, stock'
        )
      ) {
        return {
          rows: products,
        };
      }

      if (
        normalizedSql.startsWith(
          'INSERT INTO transactions '
        )
      ) {
        return {
          rows: [
            {
              id: 999,
              total: params[0],
              payment_method: params[1],
              payment_status: 'paid',
              channel: params[2],
              created_at: '2026-12-18T10:00:00.000Z',
            },
          ],
          rowCount: 1,
        };
      }

      if (
        normalizedSql.startsWith(
          'INSERT INTO transaction_items '
        )
      ) {
        return {
          rows: [],
          rowCount: 1,
        };
      }

      if (
        normalizedSql.startsWith(
          'UPDATE products SET stock'
        )
      ) {
        return {
          rows: [],
          rowCount: 1,
        };
      }

      throw new Error(
        `Unexpected SQL query: ${normalizedSql}`
      );
    },

    release() {
      releaseCount += 1;
    },
  };

  const connectMock = t.mock.method(
    pool,
    'connect',
    async () => client
  );

  return {
    queries,
    connectMock,
    getReleaseCount: () => releaseCount,
  };
};

// ========================================
// Rejection assertions
// ========================================

const assertRejected = (
  response,
  errors,
  expectedStatus
) => {
  assert.equal(errors.length, 1);

  assert.equal(
    errors[0].statusCode,
    expectedStatus
  );

  assert.equal(response.statusCode, null);
  assert.equal(response.body, null);
};

const assertRolledBack = (database) => {
  const sqlStatements = database.queries.map(
    (query) => query.sql
  );

  assert.equal(
    database.connectMock.mock.callCount(),
    1
  );

  assert.equal(sqlStatements[0], 'BEGIN');

  assert.equal(
    sqlStatements.at(-1),
    'ROLLBACK'
  );

  assert.equal(
    sqlStatements.includes('COMMIT'),
    false
  );

  assert.equal(
    sqlStatements.some(
      (sql) => sql.startsWith('INSERT')
    ),
    false
  );

  assert.equal(
    sqlStatements.some(
      (sql) => sql.startsWith('UPDATE')
    ),
    false
  );

  assert.equal(
    database.getReleaseCount(),
    1
  );
};

// ========================================
// Controller rejection testing
// ========================================

test('CTRL-01: rejects excessive aggregate quantity before connecting to database', async (t) => {
  const database = setupMockDatabase(t);

  const request = createRequest([
    { sku: 'DIMSUM_ORIGINAL_4', qty: 600 },
    { sku: 'DIMSUM_ORIGINAL_4', qty: 401 },
  ]);

  const response = createResponse();
  const { next, errors } = createNext();

  await createTransaction(
    request,
    response,
    next
  );

  assertRejected(response, errors, 400);

  assert.equal(
    database.connectMock.mock.callCount(),
    0
  );

  assert.equal(database.queries.length, 0);

  assert.equal(
    database.getReleaseCount(),
    0
  );
});

test('CTRL-02: rolls back when product is not found', async (t) => {
  const database = setupMockDatabase(t, []);

  const request = createRequest([
    { sku: 'UNKNOWN_PRODUCT', qty: 1 },
  ]);

  const response = createResponse();
  const { next, errors } = createNext();

  await createTransaction(
    request,
    response,
    next
  );

  assertRejected(response, errors, 404);

  assertRolledBack(database);
});

test('CTRL-03: rolls back when stock is insufficient', async (t) => {
  const database = setupMockDatabase(t, [
    createProduct({
      stock: 1,
    }),
  ]);

  const request = createRequest([
    { sku: 'DIMSUM_ORIGINAL_4', qty: 2 },
  ]);

  const response = createResponse();
  const { next, errors } = createNext();

  await createTransaction(
    request,
    response,
    next
  );

  assertRejected(response, errors, 409);

  assertRolledBack(database);
});

test('CTRL-04: validates combined stock requirement for duplicate SKUs', async (t) => {
  const database = setupMockDatabase(t, [
    createProduct({
      stock: 3,
    }),
  ]);

  const request = createRequest([
    { sku: 'DIMSUM_ORIGINAL_4', qty: 2 },
    { sku: 'DIMSUM_ORIGINAL_4', qty: 2 },
  ]);

  const response = createResponse();
  const { next, errors } = createNext();

  await createTransaction(
    request,
    response,
    next
  );

  assertRejected(response, errors, 409);

  assertRolledBack(database);
});

// ========================================
// Successful transaction assertions
// ========================================

const assertCommitted = (
  database,
  response,
  errors,
  expectedTotal,
  expectedMethod
) => {
  assert.equal(errors.length, 0);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.status, 'success');

  const transaction = response.body.data;

  assert.equal(transaction.id, 'TRX-00999');
  assert.equal(transaction.total, expectedTotal);
  assert.equal(transaction.payment.method, expectedMethod);
  assert.equal(transaction.payment.status, 'paid');
  assert.equal(transaction.channel, 'offline');

  assert.equal(
    database.connectMock.mock.callCount(),
    1
  );

  const sqlStatements = database.queries.map(
    (query) => query.sql
  );

  assert.equal(sqlStatements[0], 'BEGIN');

  assert.match(
    sqlStatements[1],
    /ORDER BY sku FOR UPDATE$/
  );

  assert.equal(
    sqlStatements.at(-1),
    'COMMIT'
  );

  assert.equal(
    sqlStatements.includes('ROLLBACK'),
    false
  );

  assert.equal(
    sqlStatements.filter(
      (sql) => sql === 'COMMIT'
    ).length,
    1
  );

  assert.equal(
    database.getReleaseCount(),
    1
  );
};

// ========================================
// Monetary rejection testing
// ========================================

test('CTRL-05: rolls back when subtotal exceeds integer limit', async (t) => {
  const database = setupMockDatabase(t, [
    createProduct({
      price: 2147483647,
      stock: 2,
    }),
  ]);

  const request = createRequest([
    { sku: 'DIMSUM_ORIGINAL_4', qty: 2 },
  ]);

  const response = createResponse();
  const { next, errors } = createNext();

  await createTransaction(
    request,
    response,
    next
  );

  assertRejected(response, errors, 400);
  assertRolledBack(database);
});

test('CTRL-06: rolls back when total exceeds integer limit', async (t) => {
  const database = setupMockDatabase(t, [
    createProduct({
      price: 2000000000,
      stock: 1,
    }),
    createProduct({
      sku: 'MOCHI_TIRAMISU',
      name: 'Mochi Tiramisu',
      variant: 'Reguler',
      price: 147483648,
      stock: 1,
    }),
  ]);

  const request = createRequest([
    { sku: 'DIMSUM_ORIGINAL_4', qty: 1 },
    { sku: 'MOCHI_TIRAMISU', qty: 1 },
  ]);

  const response = createResponse();
  const { next, errors } = createNext();

  await createTransaction(
    request,
    response,
    next
  );

  assertRejected(response, errors, 400);
  assertRolledBack(database);
});

// ========================================
// Successful transaction testing
// ========================================

test('CTRL-07: commits a valid cash transaction', async (t) => {
  const database = setupMockDatabase(t, [
    createProduct(),
  ]);

  const request = createRequest([
    { sku: 'DIMSUM_ORIGINAL_4', qty: 2 },
  ]);

  const response = createResponse();
  const { next, errors } = createNext();

  await createTransaction(
    request,
    response,
    next
  );

  assertCommitted(
    database,
    response,
    errors,
    30000,
    'cash'
  );

  assert.equal(database.queries.length, 6);

  assert.match(
    database.queries[2].sql,
    /^INSERT INTO transactions /
  );

  assert.deepEqual(
    database.queries[2].params,
    [30000, 'cash', 'offline']
  );

  assert.match(
    database.queries[3].sql,
    /^INSERT INTO transaction_items /
  );

  assert.deepEqual(
    database.queries[3].params,
    [
      999,
      'DIMSUM_ORIGINAL_4',
      'Dimsum Original',
      'Isi 4',
      2,
      15000,
      30000,
    ]
  );

  assert.match(
    database.queries[4].sql,
    /^UPDATE products SET stock/
  );

  assert.deepEqual(
    database.queries[4].params,
    [2, 'DIMSUM_ORIGINAL_4']
  );
});

test('CTRL-08: commits a valid QRIS transaction', async (t) => {
  const database = setupMockDatabase(t, [
    createProduct(),
  ]);

  const request = createRequest([
    { sku: 'DIMSUM_ORIGINAL_4', qty: 1 },
  ]);

  request.body.payment.method = 'qris';

  const response = createResponse();
  const { next, errors } = createNext();

  await createTransaction(
    request,
    response,
    next
  );

  assertCommitted(
    database,
    response,
    errors,
    15000,
    'qris'
  );

  assert.deepEqual(
    database.queries[2].params,
    [15000, 'qris', 'offline']
  );
});

test('CTRL-09: combines duplicate SKUs into one transaction line', async (t) => {
  const database = setupMockDatabase(t, [
    createProduct(),
  ]);

  const request = createRequest([
    { sku: 'DIMSUM_ORIGINAL_4', qty: 2 },
    { sku: 'DIMSUM_ORIGINAL_4', qty: 3 },
  ]);

  const response = createResponse();
  const { next, errors } = createNext();

  await createTransaction(
    request,
    response,
    next
  );

  assertCommitted(
    database,
    response,
    errors,
    75000,
    'cash'
  );

  const items = response.body.data.items;

  assert.equal(items.length, 1);
  assert.equal(items[0].qty, 5);
  assert.equal(items[0].subtotal, 75000);

  assert.deepEqual(
    database.queries[1].params,
    [['DIMSUM_ORIGINAL_4']]
  );

  const inserts = database.queries.filter(
    (query) => query.sql.startsWith(
      'INSERT INTO transaction_items '
    )
  );

  const updates = database.queries.filter(
    (query) => query.sql.startsWith(
      'UPDATE products SET stock'
    )
  );

  assert.equal(inserts.length, 1);
  assert.equal(updates.length, 1);

  assert.deepEqual(
    updates[0].params,
    [5, 'DIMSUM_ORIGINAL_4']
  );
});

test('CTRL-10: ignores manipulated client price and total', async (t) => {
  const database = setupMockDatabase(t, [
    createProduct(),
  ]);

  const request = createRequest([
    {
      sku: 'DIMSUM_ORIGINAL_4',
      qty: 2,
      price: 1,
      subtotal: 2,
    },
  ]);

  request.body.total = 2;

  const response = createResponse();
  const { next, errors } = createNext();

  await createTransaction(
    request,
    response,
    next
  );

  assertCommitted(
    database,
    response,
    errors,
    30000,
    'cash'
  );

  const item = response.body.data.items[0];

  assert.equal(item.price, 15000);
  assert.equal(item.subtotal, 30000);

  assert.deepEqual(
    database.queries[2].params,
    [30000, 'cash', 'offline']
  );

  assert.equal(
    database.queries[3].params[5],
    15000
  );

  assert.equal(
    database.queries[3].params[6],
    30000
  );
});
