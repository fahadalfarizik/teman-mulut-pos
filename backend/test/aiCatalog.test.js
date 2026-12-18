const test = require('node:test');
const assert = require('node:assert/strict');
const products = require('../src/db/products.seed');
const { normalizeExtractedOrder } = require('../src/controllers/aiController');

test('catalogue has 32 unique SKU with integer prices', () => {
  assert.equal(products.length, 32);
  assert.equal(new Set(products.map((p) => p.sku)).size, 32);
  assert.ok(products.every((p) => Number.isInteger(p.price) && p.price > 0));
});

test('original 12 SKU remain stable', () => {
  for (const sku of ['DIMSUM_ORIGINAL_4','DIMSUM_ORIGINAL_6','DIMSUM_MENTAI_6',
    'DIMSUM_GORENG_KEJU_2','PANGSIT_AYAM_KUAH_7','PANGSIT_AYAM_GORENG_7',
    'MOCHI_MIX_3','MOCHI_MIX_6','MOCHI_BIRTHDAY_REGULER',
    'MOCHI_BIRTHDAY_PREMIUM','TIRAMISU_CLASSIC','MOCHI_TIRAMISU']) {
    assert.ok(products.some((p) => p.sku === sku), sku);
  }
});

test('AI ID maps to canonical POS SKU without trusting AI prices', () => {
  const result = normalizeExtractedOrder({
    items: [{ menu_id: 'DIMSUM_ORIGINAL_6', name: 'anything', qty: 2, price: 1 }],
    unmatched: [], note: 'testing', needs_review: false,
  });
  assert.equal(result.items[0].sku, 'DIMSUM_ORIGINAL_6');
  assert.equal(result.items[0].price, 25000);
  assert.equal(result.needs_review, true);
  assert.equal(result.requires_cashier_confirmation, true);
});

test('unrecognised AI menu stays out of checkout list', () => {
  const result = normalizeExtractedOrder({
    items: [{ menu_id: 'UNKNOWN_SKU', qty: 1 }], unmatched: [],
  });
  assert.equal(result.items.length, 0);
  assert.ok(result.unmatched.length > 0);
});

test('three grouped flavour pairs require human review', () => {
  for (const menu_id of ['MOCHI_OREO_CHEESE','MOCHI_OREO_CREAM',
    'DAIFUKU_MOCHI_STRAWBERRY_WHIPCREAM',
    'DAIFUKU_MOCHI_STRAWBERRY_CHOCOCREAM',
    'SOFT_COOKIES_COKLAT_CHEESE','SOFT_COOKIES_MATCHA_CHEESE']) {
    const result = normalizeExtractedOrder({
      items: [{ menu_id, qty: 1 }], unmatched: [],
    });
    assert.equal(result.items.length, 0, menu_id);
    assert.ok(result.unmatched.some((message) => message.includes(menu_id)));
  }
});

test('malformed AI payload rejected', () => {
  assert.throws(() => normalizeExtractedOrder({items: null}));
});
