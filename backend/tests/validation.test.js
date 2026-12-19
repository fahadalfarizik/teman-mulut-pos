
const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  productSchema,
  transactionSchema,
} = require('../src/validators/schema');

const createValidProduct = () => ({
  sku: 'DIMSUM_ORIGINAL_4',
  name: 'Dimsum Original',
  variant: 'Isi 4',
  category: 'Dimsum',
  price: 15000,
  stock: 100,
});

const createValidTransaction = () => ({
  items: [
    {
      sku: 'DIMSUM_ORIGINAL_4',
      qty: 2,
    },
  ],
  payment: {
    method: 'cash',
  },
  channel: 'offline',
});

const validate = (schema, payload) =>
  schema.validate(payload, {
    abortEarly: false,
    stripUnknown: true,
  });

// ========================================
// Product validation
// ========================================

test('VAL-01: accepts a valid product', () => {
  const { error } = validate(
    productSchema,
    createValidProduct()
  );

  assert.equal(error, undefined);
});

test('VAL-02: rejects an invalid product SKU', () => {
  const product = createValidProduct();
  product.sku = 'invalid sku';

  const { error } = validate(productSchema, product);

  assert.ok(error);
});

test('VAL-03: rejects a negative product price', () => {
  const product = createValidProduct();
  product.price = -15000;

  const { error } = validate(productSchema, product);

  assert.ok(error);
});

test('VAL-04: rejects negative product stock', () => {
  const product = createValidProduct();
  product.stock = -1;

  const { error } = validate(productSchema, product);

  assert.ok(error);
});

// ========================================
// Transaction validation
// ========================================

test('VAL-05: accepts a valid cash transaction', () => {
  const { error } = validate(
    transactionSchema,
    createValidTransaction()
  );

  assert.equal(error, undefined);
});

test('VAL-06: accepts a valid QRIS transaction', () => {
  const transaction = createValidTransaction();
  transaction.payment.method = 'qris';

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.equal(error, undefined);
});

test('VAL-07: rejects an empty cart', () => {
  const transaction = createValidTransaction();
  transaction.items = [];

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.ok(error);
});

test('VAL-08: rejects zero quantity', () => {
  const transaction = createValidTransaction();
  transaction.items[0].qty = 0;

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.ok(error);
});

test('VAL-09: rejects fractional quantity', () => {
  const transaction = createValidTransaction();
  transaction.items[0].qty = 1.5;

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.ok(error);
});

test('VAL-10: rejects an unsupported payment method', () => {
  const transaction = createValidTransaction();
  transaction.payment.method = 'credit_card';

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.ok(error);
});

test('VAL-11: defaults channel to offline', () => {
  const transaction = createValidTransaction();
  delete transaction.channel;

  const { error, value } = validate(
    transactionSchema,
    transaction
  );

  assert.equal(error, undefined);
  assert.equal(value.channel, 'offline');
});

test('VAL-12: converts legacy id into SKU', () => {
  const transaction = createValidTransaction();

  transaction.items = [
    {
      id: 'DIMSUM_ORIGINAL_4',
      qty: 2,
    },
  ];

  const { error, value } = validate(
    transactionSchema,
    transaction
  );

  assert.equal(error, undefined);
  assert.equal(
    value.items[0].sku,
    'DIMSUM_ORIGINAL_4'
  );
  assert.equal(value.items[0].id, undefined);
});

// ========================================
// Hardened validation requirements
// ========================================

test('VAL-13: rejects an invalid transaction SKU', () => {
  const transaction = createValidTransaction();
  transaction.items[0].sku = 'invalid sku';

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.ok(error);
});

test('VAL-14: rejects an excessively long SKU', () => {
  const transaction = createValidTransaction();
  transaction.items[0].sku = 'A'.repeat(65);

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.ok(error);
});

test('VAL-15: rejects quantity above 1000', () => {
  const transaction = createValidTransaction();
  transaction.items[0].qty = 1001;

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.ok(error);
});

test('VAL-16: rejects more than 100 cart items', () => {
  const transaction = createValidTransaction();

  transaction.items = Array.from(
    { length: 101 },
    () => ({
      sku: 'DIMSUM_ORIGINAL_4',
      qty: 1,
    })
  );

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.ok(error);
});

test('VAL-17: rejects an unsupported sales channel', () => {
  const transaction = createValidTransaction();
  transaction.channel = 'invalid_channel';

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.ok(error);
});

test('VAL-18: rejects simultaneous id and SKU', () => {
  const transaction = createValidTransaction();

  transaction.items[0].id = 'MOCHI_TIRAMISU';

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.ok(error);
});

test('VAL-19: rejects price above PostgreSQL integer limit', () => {
  const product = createValidProduct();
  product.price = 2147483648;

  const { error } = validate(
    productSchema,
    product
  );

  assert.ok(error);
});

test('VAL-20: rejects stock above PostgreSQL integer limit', () => {
  const product = createValidProduct();
  product.stock = 2147483648;

  const { error } = validate(
    productSchema,
    product
  );

  assert.ok(error);
});

// ========================================
// Boundary and compatibility testing
// ========================================

test('VAL-21: accepts a product SKU of 64 characters', () => {
  const product = createValidProduct();
  product.sku = 'A'.repeat(64);

  const { error } = validate(productSchema, product);

  assert.equal(error, undefined);
});

test('VAL-22: rejects a product SKU of 65 characters', () => {
  const product = createValidProduct();
  product.sku = 'A'.repeat(65);

  const { error } = validate(productSchema, product);

  assert.ok(error);
});

test('VAL-23: accepts a transaction SKU of 64 characters', () => {
  const transaction = createValidTransaction();
  transaction.items[0].sku = 'A'.repeat(64);

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.equal(error, undefined);
});

test('VAL-24: accepts quantity of exactly 1000', () => {
  const transaction = createValidTransaction();
  transaction.items[0].qty = 1000;

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.equal(error, undefined);
});

test('VAL-25: accepts exactly 100 cart items', () => {
  const transaction = createValidTransaction();

  transaction.items = Array.from(
    { length: 100 },
    (_, index) => ({
      sku: `TEST_PRODUCT_${index + 1}`,
      qty: 1,
    })
  );

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.equal(error, undefined);
});

test('VAL-26: accepts maximum PostgreSQL integer price', () => {
  const product = createValidProduct();
  product.price = 2147483647;

  const { error } = validate(productSchema, product);

  assert.equal(error, undefined);
});

test('VAL-27: accepts maximum PostgreSQL integer stock', () => {
  const product = createValidProduct();
  product.stock = 2147483647;

  const { error } = validate(productSchema, product);

  assert.equal(error, undefined);
});

test('VAL-28: accepts zero product stock', () => {
  const product = createValidProduct();
  product.stock = 0;

  const { error } = validate(productSchema, product);

  assert.equal(error, undefined);
});

test('VAL-29: rejects an item without SKU or id', () => {
  const transaction = createValidTransaction();

  transaction.items = [
    {
      qty: 2,
    },
  ];

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.ok(error);
});

test('VAL-30: rejects id and SKU even when values match', () => {
  const transaction = createValidTransaction();

  transaction.items[0].id =
    transaction.items[0].sku;

  const { error } = validate(
    transactionSchema,
    transaction
  );

  assert.ok(error);
});

test('VAL-31: strips untrusted client price and total', () => {
  const transaction = createValidTransaction();

  transaction.items[0].price = 1;
  transaction.total = 1;

  const { error, value } = validate(
    transactionSchema,
    transaction
  );

  assert.equal(error, undefined);
  assert.equal(value.items[0].price, undefined);
  assert.equal(value.total, undefined);
  assert.equal(value.items[0].qty, 2);
});

test('VAL-32: converts numeric string quantity', () => {
  const transaction = createValidTransaction();
  transaction.items[0].qty = '2';

  const { error, value } = validate(
    transactionSchema,
    transaction
  );

  assert.equal(error, undefined);
  assert.equal(value.items[0].qty, 2);
  assert.equal(typeof value.items[0].qty, 'number');
});
