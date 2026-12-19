const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const backend = require('../src/db/products.seed');

const {
  normalizeExtractedOrder,
} = require('../src/controllers/aiController');

// Reference catalog from AI commit 54ecc98.
const raw = fs.readFileSync(
  path.join(__dirname, 'fixtures', 'ai-menu-catalog.json'),
  'utf8'
).replace(/^\uFEFF/, '');

const catalog = JSON.parse(raw);

const ai = Array.isArray(catalog)
  ? catalog
  : catalog.products || catalog.items || catalog.menu;

assert.ok(Array.isArray(ai));

const backendMap = new Map(
  backend.map(p => [p.sku, p])
);

const aiMap = new Map(
  ai.map(p => [p.menu_id, p])
);

const active = ai.filter(
  p => p.requires_variant_confirmation !== true
);

const pending = ai.filter(
  p => p.requires_variant_confirmation === true
);

test('SYNC-01: AI catalog contains 35 SKUs', () => {
  assert.equal(ai.length, 35);
});

test('SYNC-02: backend catalog contains 35 SKUs', () => {
  assert.equal(backend.length, 35);
});

test('SYNC-03: AI catalog contains no duplicate SKUs', () => {
  assert.equal(aiMap.size, ai.length);
});

test('SYNC-04: backend catalog contains no duplicate SKUs', () => {
  assert.equal(backendMap.size, backend.length);
});

test('SYNC-05: AI catalog has exactly six pending variants', () => {
  assert.equal(pending.length, 6);
  assert.equal(active.length, 29);
});

test('SYNC-06: all non-pending AI SKUs exist in backend', () => {
  for (const product of active) {
    assert.ok(
      backendMap.has(product.menu_id),
      `Missing backend SKU: ${product.menu_id}`
    );
  }
});

test('SYNC-07: all backend SKUs exist in AI catalog', () => {
  for (const product of backend) {
    assert.ok(
      aiMap.has(product.sku),
      `Missing AI SKU: ${product.sku}`
    );
  }
});

test('SYNC-08: all 35 AI prices match backend', () => {
  for (const product of ai) {
    const local = backendMap.get(product.menu_id);

    assert.ok(local);

    assert.equal(
      local.price,
      product.price,
      `Price mismatch: ${product.menu_id}`
    );
  }
});

test('SYNC-09: pending variants are registered but not confirmed', () => {
  for (const product of pending) {
    assert.equal(
      backendMap.get(product.menu_id)?.requires_variant_confirmation,
      true,
      `Pending SKU activated: ${product.menu_id}`
    );
  }
});

test('SYNC-10: all 29 active SKUs can be normalized', () => {
  for (const product of active) {
    const result = normalizeExtractedOrder({
      items: [{
        menu_id: product.menu_id,
        qty: 1,
        matched: true,
      }],
      unmatched: [],
      note: '',
    });

    assert.equal(result.items.length, 1);
    assert.equal(result.items[0].sku, product.menu_id);
    assert.equal(result.total, product.price);
    assert.equal(result.requires_cashier_confirmation, true);
  }
});

test('SYNC-11: all pending AI variants are rejected', () => {
  for (const product of pending) {
    const result = normalizeExtractedOrder({
      items: [{
        menu_id: product.menu_id,
        qty: 1,
        matched: true,
      }],
      unmatched: [],
      note: '',
    });

    assert.equal(result.items.length, 0);
    assert.equal(result.total, 0);
    assert.ok(result.unmatched.length > 0);
  }
});

test('SYNC-12: combined catalog order uses backend prices', () => {
  const result = normalizeExtractedOrder({
    items: active.map(product => ({
      menu_id: product.menu_id,
      qty: 1,
      matched: true,
      price: 1,
    })),
    unmatched: [],
    note: '',
  });

  const expectedTotal = backend.filter(p => !p.requires_variant_confirmation).reduce(
    (sum, product) => sum + product.price,
    0
  );

  assert.equal(result.items.length, 29);
  assert.equal(result.total, expectedTotal);
  assert.equal(result.unmatched.length, 0);
  assert.equal(result.price_verified, false);
  assert.equal(result.stock_verified, false);
});
