
const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  aggregateItems,
  buildTransactionLines,
  calculateTotal,
} = require('../src/utils/transactionIntegrity');

const MAX_POSTGRES_INTEGER = 2147483647;

const createProduct = (overrides = {}) => ({
  sku: 'DIMSUM_ORIGINAL_4',
  name: 'Dimsum Original',
  variant: 'Isi 4',
  price: 15000,
  stock: 100,
  ...overrides,
});

// ========================================
// Aggregate quantity
// ========================================

test('INT-01: aggregates a single valid SKU', () => {
  const result = aggregateItems([
    { sku: 'DIMSUM_ORIGINAL_4', qty: 2 },
  ]);

  assert.equal(result.size, 1);
  assert.equal(result.get('DIMSUM_ORIGINAL_4'), 2);
});

test('INT-02: combines duplicate SKUs', () => {
  const result = aggregateItems([
    { sku: 'DIMSUM_ORIGINAL_4', qty: 2 },
    { sku: 'DIMSUM_ORIGINAL_4', qty: 3 },
  ]);

  assert.equal(result.size, 1);
  assert.equal(result.get('DIMSUM_ORIGINAL_4'), 5);
});

test('INT-03: accepts aggregate quantity of 1000', () => {
  const result = aggregateItems([
    { sku: 'DIMSUM_ORIGINAL_4', qty: 600 },
    { sku: 'DIMSUM_ORIGINAL_4', qty: 400 },
  ]);

  assert.equal(
    result.get('DIMSUM_ORIGINAL_4'),
    1000
  );
});

test('INT-04: rejects aggregate quantity above 1000', () => {
  assert.throws(
    () => aggregateItems([
      { sku: 'DIMSUM_ORIGINAL_4', qty: 600 },
      { sku: 'DIMSUM_ORIGINAL_4', qty: 401 },
    ]),
    { statusCode: 400 }
  );
});

// ========================================
// Subtotal validation
// ========================================

test('INT-05: calculates a valid subtotal', () => {
  const products = [createProduct()];

  const quantities = aggregateItems([
    { sku: 'DIMSUM_ORIGINAL_4', qty: 2 },
  ]);

  const lines = buildTransactionLines(
    products,
    quantities
  );

  assert.equal(lines.length, 1);
  assert.equal(lines[0].subtotal, 30000);
});

test('INT-06: accepts maximum integer subtotal', () => {
  const products = [
    createProduct({
      price: MAX_POSTGRES_INTEGER,
      stock: 1,
    }),
  ];

  const quantities = aggregateItems([
    { sku: 'DIMSUM_ORIGINAL_4', qty: 1 },
  ]);

  const lines = buildTransactionLines(
    products,
    quantities
  );

  assert.equal(
    lines[0].subtotal,
    MAX_POSTGRES_INTEGER
  );
});

test('INT-07: rejects subtotal above integer limit', () => {
  const products = [
    createProduct({
      price: MAX_POSTGRES_INTEGER,
      stock: 2,
    }),
  ];

  const quantities = aggregateItems([
    { sku: 'DIMSUM_ORIGINAL_4', qty: 2 },
  ]);

  assert.throws(
    () => buildTransactionLines(
      products,
      quantities
    ),
    { statusCode: 400 }
  );
});

// ========================================
// Total validation
// ========================================

test('INT-08: accepts maximum integer total', () => {
  const lines = [
    { subtotal: 2000000000 },
    { subtotal: 147483647 },
  ];

  assert.equal(
    calculateTotal(lines),
    MAX_POSTGRES_INTEGER
  );
});

test('INT-09: rejects total above integer limit', () => {
  const lines = [
    { subtotal: 2000000000 },
    { subtotal: 147483648 },
  ];

  assert.throws(
    () => calculateTotal(lines),
    { statusCode: 400 }
  );
});

// ========================================
// Server-side price integrity
// ========================================

test('INT-10: uses database price instead of client price', () => {
  const products = [createProduct()];

  const quantities = aggregateItems([
    {
      sku: 'DIMSUM_ORIGINAL_4',
      qty: 2,
      price: 1,
      subtotal: 2,
    },
  ]);

  const lines = buildTransactionLines(
    products,
    quantities
  );

  assert.equal(lines[0].price, 15000);
  assert.equal(lines[0].subtotal, 30000);
  assert.equal(calculateTotal(lines), 30000);
});
