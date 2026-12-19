const test = require('node:test');
const assert = require('node:assert/strict');
const PRODUCTS = require('../src/db/products.seed');

const PENDING_SKUS = [
  'MOCHI_OREO_CHEESE',
  'MOCHI_OREO_CREAM',
  'DAIFUKU_MOCHI_STRAWBERRY_WHIPCREAM',
  'DAIFUKU_MOCHI_STRAWBERRY_CHOCOCREAM',
  'SOFT_COOKIES_COKLAT_CHEESE',
  'SOFT_COOKIES_MATCHA_CHEESE'
];

const LEGACY_PRICES = {
  DIMSUM_ORIGINAL_4: 15000,
  DIMSUM_ORIGINAL_6: 25000,
  DIMSUM_MENTAI_6: 30000,
  DIMSUM_GORENG_KEJU_2: 16000,
  PANGSIT_AYAM_KUAH_7: 15000,
  PANGSIT_AYAM_GORENG_7: 15000,
  MOCHI_MIX_3: 20000,
  MOCHI_MIX_6: 40000,
  MOCHI_BIRTHDAY_REGULER: 75000,
  MOCHI_BIRTHDAY_PREMIUM: 90000,
  TIRAMISU_CLASSIC: 15000,
  MOCHI_TIRAMISU: 6000
};

const NEW_PRICES = {
  MOCHI_NUTELLA: 8000,
  MOCHI_COKLAT_CRUNCHY: 6000,
  MOCHI_GREENTEA_CRUNCHY: 6000,
  MOCHI_NUTELLA_CREAM: 6000,
  DAIFUKU_MOCHI_STRAWBERRY_COKLAT: 6000,
  DAIFUKU_MOCHI_STRAWBERRY_NUTELLA: 10000,
  DAIFUKU_MOCHI_STRAWBERRY_GREENTEA: 6000,
  DAIFUKU_MOCHI_DURIAN_WHIPCREAM: 7000,
  DAIFUKU_MOCHI_MANGGA_WHIPCREAM: 6000,
  DAIFUKU_MOCHI_BLUEBERRY_WHIPCREAM: 6000,
  SOFT_COOKIES_ORIGINAL: 6000,
  SOFT_COOKIES_COKLAT: 7000,
  SOFT_COOKIES_MATCHA: 7000,
  SOFT_COOKIES_NUTELLA: 10000,
  DUBAI_CHEWY_MOCHI_ORIGINAL: 15000,
  DUBAI_CHEWY_MOCHI_STRAWBERRY: 18000,
  DUBAI_CHEWY_MOCHI_STRAWBERRY_NUTELLA: 25000
};

const bySku = new Map(
  PRODUCTS.map(p => [p.sku, p])
);

test('CAT-01: contains exactly 35 products', () => {
  assert.equal(PRODUCTS.length, 35);
});

test('CAT-02: contains no duplicate SKUs', () => {
  assert.equal(bySku.size, PRODUCTS.length);
});

test('CAT-03: contains exactly nine categories', () => {
  assert.equal(
    new Set(PRODUCTS.map(p => p.category)).size,
    9
  );
});

test('CAT-04: contains valid SKU formats', () => {
  for (const p of PRODUCTS) {
    assert.match(p.sku, /^[A-Z0-9_]{1,64}$/);
  }
});

test('CAT-05: contains valid integer prices', () => {
  for (const p of PRODUCTS) {
    assert.ok(Number.isInteger(p.price));
    assert.ok(p.price > 0);
    assert.ok(p.price <= 2147483647);
  }
});

test('CAT-06: contains complete product metadata', () => {
  for (const p of PRODUCTS) {
    for (const field of ['name', 'variant', 'category']) {
      assert.equal(typeof p[field], 'string');
      assert.ok(p[field].trim().length > 0);
    }
  }
});

test('CAT-07: preserves all legacy SKUs and prices', () => {
  for (const [sku, price] of Object.entries(LEGACY_PRICES)) {
    assert.ok(bySku.has(sku), sku);
    assert.equal(bySku.get(sku).price, price);
  }
});

test('CAT-08: contains all 17 new SKUs and prices', () => {
  for (const [sku, price] of Object.entries(NEW_PRICES)) {
    assert.ok(bySku.has(sku), sku);
    assert.equal(bySku.get(sku).price, price);
  }
});

test('CAT-09: marks six unconfirmed variants as pending', () => {
  for (const sku of PENDING_SKUS) {
    assert.equal(bySku.get(sku)?.requires_variant_confirmation, true, sku);
  }
});

test('CAT-10: matches expected category distribution', () => {
  const counts = {};

  for (const p of PRODUCTS) {
    counts[p.category] = (counts[p.category] || 0) + 1;
  }

  assert.deepEqual(counts, {
    Dimsum: 4,
    'Pangsit Ayam': 2,
    'Mochi Mix Varian': 2,
    'Mochi Birthday': 2,
    Tiramisu: 2,
    Mochi: 6,
    'Daifuku Mochi': 8,
    'Soft Cookies': 6,
    'Dubai Chewy Mochi': 3
  });
});
