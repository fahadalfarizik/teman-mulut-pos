import test from 'node:test'
import assert from 'node:assert/strict'

import {
  getProductCategories,
  resolveProductCategory,
  filterCatalogProducts,
} from '../src/utils/productCatalog.js'

const products = [
  {
    sku: 'DIMSUM_ORIGINAL_4',
    name: 'Dimsum Original',
    variant: 'Isi 4',
    category: 'Dimsum',
    price: 15000,
    stock: 95,
  },
  {
    sku: 'DIMSUM_MENTAI_6',
    name: 'Dimsum Mentai',
    variant: 'Isi 6',
    category: 'Dimsum',
    price: 30000,
    stock: 95,
  },
  {
    sku: 'SOFT_COOKIES_MATCHA',
    name: 'Soft Cookies Matcha',
    variant: 'Satuan',
    category: 'Soft Cookies',
    price: 7000,
    stock: 100,
  },
  {
    sku: 'PANGSIT_AYAM_KUAH_7',
    name: 'Pangsit Ayam Kuah',
    variant: 'Isi 7',
    category: 'Pangsit Ayam',
    price: 15000,
    stock: 100,
  },
]

test('CAT-FE-01: Empty catalog returns Semua only', () => {
  assert.deepEqual(getProductCategories([]), ['Semua'])
})

test('CAT-FE-02: Categories are derived from products', () => {
  assert.deepEqual(getProductCategories(products), [
    'Semua',
    'Dimsum',
    'Soft Cookies',
    'Pangsit Ayam',
  ])
})

test('CAT-FE-03: Duplicate categories are removed', () => {
  const categories = getProductCategories(products)
  assert.equal(categories.length, new Set(categories).size)
})

test('CAT-FE-04: Invalid category values are excluded', () => {
  assert.deepEqual(getProductCategories([
    { category: null },
    { category: '' },
    { category: '   ' },
    { category: 123 },
    { category: 'Semua' },
  ]), ['Semua'])
})

test('CAT-FE-05: Valid category is preserved', () => {
  assert.equal(
    resolveProductCategory(
      'Dimsum',
      getProductCategories(products),
    ),
    'Dimsum',
  )
})

test('CAT-FE-06: Removed category resolves to Semua', () => {
  assert.equal(
    resolveProductCategory(
      'Pangsit',
      getProductCategories(products),
    ),
    'Semua',
  )
})

test('CAT-FE-07: Semua returns all products', () => {
  assert.deepEqual(
    filterCatalogProducts(products, '', 'Semua'),
    products,
  )
})

test('CAT-FE-08: Category filter returns exact matches', () => {
  assert.equal(
    filterCatalogProducts(products, '', 'Dimsum').length,
    2,
  )
})

test('CAT-FE-09: Search supports product names', () => {
  assert.equal(
    filterCatalogProducts(products, 'mentai', 'Semua')[0].sku,
    'DIMSUM_MENTAI_6',
  )
})

test('CAT-FE-10: Search supports SKU', () => {
  assert.equal(
    filterCatalogProducts(
      products,
      'SOFT_COOKIES_MATCHA',
      'Semua',
    )[0].sku,
    'SOFT_COOKIES_MATCHA',
  )
})

test('CAT-FE-11: Search is case insensitive', () => {
  assert.equal(
    filterCatalogProducts(products, 'DiMsUm', 'Semua').length,
    2,
  )
})

test('CAT-FE-12: Search trims whitespace', () => {
  assert.equal(
    filterCatalogProducts(products, '  matcha  ', 'Semua').length,
    1,
  )
})

test('CAT-FE-13: Search and category work together', () => {
  assert.equal(
    filterCatalogProducts(products, 'matcha', 'Dimsum').length,
    0,
  )
  assert.equal(
    filterCatalogProducts(products, 'matcha', 'Soft Cookies').length,
    1,
  )
})

test('CAT-FE-14: Unknown search returns empty results', () => {
  assert.deepEqual(
    filterCatalogProducts(products, 'unknown-product', 'Semua'),
    [],
  )
})

test('CAT-FE-15: Catalog operations preserve source data', () => {
  const before = JSON.stringify(products)

  getProductCategories(products)
  filterCatalogProducts(products, 'dimsum', 'Semua')

  assert.equal(JSON.stringify(products), before)
})
