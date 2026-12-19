const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  normalizeExtractedOrder,
  normalizeRoutedResponse,
} = require('../src/controllers/aiController');

const makeItem = (menu_id, qty, extra = {}) => ({
  menu_id,
  qty,
  matched: true,
  ...extra,
});

const makeOrder = (items = [], extra = {}) => ({
  items,
  unmatched: [],
  note: '',
  needs_review: false,
  ...extra,
});

test('AI-01: maps valid AI menu ID to backend SKU', () => {
  const result = normalizeExtractedOrder(
    makeOrder([makeItem('MOCHI_MIX_6', 1)])
  );

  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].sku, 'MOCHI_MIX_6');
  assert.equal(result.total, 40000);
});

test('AI-02: aggregates duplicate SKUs', () => {
  const result = normalizeExtractedOrder(
    makeOrder([
      makeItem('DIMSUM_MENTAI_6', 1),
      makeItem('DIMSUM_MENTAI_6', 2),
    ])
  );

  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].qty, 3);
  assert.equal(result.total, 90000);
});

test('AI-03: ignores manipulated AI prices', () => {
  const result = normalizeExtractedOrder(
    makeOrder([
      makeItem('MOCHI_MIX_6', 1, {
        price: 1,
        subtotal: 1,
        name: 'Fake product',
      }),
    ])
  );

  assert.equal(result.items[0].price, 40000);
  assert.equal(result.total, 40000);
});

test('AI-04: rejects unknown SKU', () => {
  const result = normalizeExtractedOrder(
    makeOrder([makeItem('UNKNOWN_PRODUCT', 1)])
  );

  assert.equal(result.items.length, 0);
  assert.equal(result.total, 0);
  assert.ok(result.unmatched.length > 0);
});

test('AI-05: rejects all six unconfirmed variants', () => {
  const pending = [
    'MOCHI_OREO_CHEESE',
    'MOCHI_OREO_CREAM',
    'DAIFUKU_MOCHI_STRAWBERRY_WHIPCREAM',
    'DAIFUKU_MOCHI_STRAWBERRY_CHOCOCREAM',
    'SOFT_COOKIES_COKLAT_CHEESE',
    'SOFT_COOKIES_MATCHA_CHEESE',
  ];

  const result = normalizeExtractedOrder(
    makeOrder(pending.map((sku) => makeItem(sku, 1)))
  );

  assert.equal(result.items.length, 0);
  assert.equal(result.unmatched.length, 6);
  assert.equal(result.total, 0);
});

test('AI-06: rejects invalid quantities', () => {
  for (const qty of [0, -1, 1.5, 1001, '2', null]) {
    const result = normalizeExtractedOrder(
      makeOrder([makeItem('MOCHI_MIX_6', qty)])
    );

    assert.equal(result.items.length, 0);
    assert.ok(result.unmatched.length > 0);
  }
});

test('AI-07: rejects excessive aggregate quantity', () => {
  const result = normalizeExtractedOrder(
    makeOrder([
      makeItem('MOCHI_MIX_6', 600),
      makeItem('MOCHI_MIX_6', 500),
    ])
  );

  assert.equal(result.items.length, 0);
  assert.equal(result.total, 0);
  assert.ok(result.unmatched.length > 0);
});

test('AI-08: accepts maximum aggregate quantity', () => {
  const result = normalizeExtractedOrder(
    makeOrder([
      makeItem('MOCHI_MIX_6', 600),
      makeItem('MOCHI_MIX_6', 400),
    ])
  );

  assert.equal(result.items[0].qty, 1000);
  assert.equal(result.total, 40000000);
});

test('AI-09: rejects unmatched AI items', () => {
  const result = normalizeExtractedOrder(
    makeOrder([
      makeItem('MOCHI_MIX_6', 1, { matched: false }),
    ])
  );

  assert.equal(result.items.length, 0);
  assert.ok(result.unmatched.length > 0);
});

test('AI-10: handles empty order safely', () => {
  const result = normalizeExtractedOrder(makeOrder());

  assert.equal(result.items.length, 0);
  assert.equal(result.total, 0);
  assert.equal(result.needs_review, true);
  assert.ok(result.unmatched.length > 0);
});

test('AI-11: rejects malformed extraction response', () => {
  for (const payload of [null, {}, { items: [] }]) {
    assert.throws(() => normalizeExtractedOrder(payload));
  }
});

test('AI-12: always requires cashier confirmation', () => {
  const result = normalizeExtractedOrder(
    makeOrder([makeItem('MOCHI_MIX_6', 1)])
  );

  assert.equal(result.needs_review, true);
  assert.equal(result.requires_cashier_confirmation, true);
  assert.equal(result.price_verified, false);
  assert.equal(result.stock_verified, false);
});

test('AI-13: normalizes nested routed extraction', () => {
  const result = normalizeRoutedResponse({
    intent: 'pemesanan',
    confidence: 0.95,
    status: 'completed',
    action: 'extract_order',
    data: makeOrder([
      makeItem('MOCHI_MIX_6', 1),
      makeItem('DIMSUM_MENTAI_6', 2),
    ]),
  });

  assert.equal(result.data.total, 100000);
  assert.equal(result.data.items.length, 2);
  assert.equal(result.data.requires_cashier_confirmation, true);
});

test('AI-14: rejects mismatched intent and action', () => {
  assert.throws(() => normalizeRoutedResponse({
    intent: 'pemesanan',
    confidence: 0.95,
    status: 'completed',
    action: 'ask_menu',
    data: {},
  }));
});

test('AI-15: preserves bundle clarification response', () => {
  const payload = {
    intent: 'rekomendasi_paket',
    confidence: 0.95,
    status: 'needs_clarification',
    action: 'recommend_bundle',
    data: {
      message: 'Berapa anggaran paket?',
      required_fields: ['budget'],
    },
  };

  assert.deepEqual(normalizeRoutedResponse(payload), payload);
});

test('AI-16: rejects invalid confidence', () => {
  for (const confidence of [-0.1, 1.1, '0.95', NaN]) {
    assert.throws(() => normalizeRoutedResponse({
      intent: 'pemesanan',
      confidence,
      status: 'completed',
      action: 'extract_order',
      data: makeOrder(),
    }));
  }
});

test('AI-17: rejects oversized item list', () => {
  const items = Array.from(
    { length: 101 },
    () => makeItem('MOCHI_MIX_6', 1)
  );

  assert.throws(() => normalizeExtractedOrder(makeOrder(items)));
});

test('AI-18: rejects SKU containing mixed valid and invalid lines', () => {
  const result = normalizeExtractedOrder(
    makeOrder([
      makeItem('MOCHI_MIX_6', 1),
      makeItem('MOCHI_MIX_6', -1),
    ])
  );

  assert.equal(result.items.length, 0);
  assert.equal(result.total, 0);
});

test('AI-19: preserves cashier handoff for complaints', () => {
  const payload = {
    intent: 'keluhan',
    confidence: 0.95,
    status: 'requires_human',
    action: 'handoff_to_cashier',
    data: {
      message: 'Silakan hubungi kasir.',
      requires_human: true,
    },
  };

  assert.deepEqual(normalizeRoutedResponse(payload), payload);
});

test('AI-20: preserves unmatched items and customer notes', () => {
  const result = normalizeExtractedOrder(
    makeOrder(
      [makeItem('MOCHI_MIX_6', 1)],
      {
        unmatched: ['Menu perlu dikonfirmasi'],
        note: 'Ambil jam 3 sore',
      }
    )
  );

  assert.equal(result.note, 'Ambil jam 3 sore');
  assert.ok(result.unmatched.includes('Menu perlu dikonfirmasi'));
  assert.equal(result.needs_review, true);
});
