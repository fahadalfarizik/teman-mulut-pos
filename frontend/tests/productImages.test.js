import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { Buffer } from 'node:buffer'

const mappingSource = fs.readFileSync(
  new URL('../src/data/productImages.js', import.meta.url),
  'utf8',
)

const cardSource = fs.readFileSync(
  new URL('../src/components/ProductCard.jsx', import.meta.url),
  'utf8',
).replace(/\r\n/g, '\n')

async function loadMapping(baseUrl = '/') {
  assert.ok(
    mappingSource.includes('import.meta.env.BASE_URL')
  )

  const source = mappingSource.replaceAll(
    'import.meta.env.BASE_URL',
    JSON.stringify(baseUrl),
  )

  const url =
    'data:text/javascript;base64,' +
    Buffer.from(source).toString('base64')

  return import(url)
}

const { getProductImage } = await loadMapping()

const existingSku = [
  'DAIFUKU_MOCHI_BLUEBERRY_WHIPCREAM',
  'DAIFUKU_MOCHI_DURIAN_WHIPCREAM',
  'DAIFUKU_MOCHI_MANGGA_WHIPCREAM',
  'DAIFUKU_MOCHI_STRAWBERRY_CHOCOCREAM',
  'DAIFUKU_MOCHI_STRAWBERRY_COKLAT',
  'DAIFUKU_MOCHI_STRAWBERRY_GREENTEA',
  'DAIFUKU_MOCHI_STRAWBERRY_NUTELLA',
  'DAIFUKU_MOCHI_STRAWBERRY_WHIPCREAM',
  'DIMSUM_GORENG_KEJU_2',
  'DIMSUM_MENTAI_6',
  'DIMSUM_ORIGINAL_4',
  'DIMSUM_ORIGINAL_6',
  'DUBAI_CHEWY_MOCHI_ORIGINAL',
  'DUBAI_CHEWY_MOCHI_STRAWBERRY',
  'DUBAI_CHEWY_MOCHI_STRAWBERRY_NUTELLA',
  'MOCHI_BIRTHDAY_PREMIUM',
  'MOCHI_BIRTHDAY_REGULER',
  'MOCHI_COKLAT_CRUNCHY',
  'MOCHI_GREENTEA_CRUNCHY',
  'MOCHI_MIX_3',
  'MOCHI_MIX_6',
  'MOCHI_NUTELLA',
  'MOCHI_NUTELLA_CREAM',
  'MOCHI_OREO_CHEESE',
  'MOCHI_OREO_CREAM',
  'MOCHI_TIRAMISU',
  'PANGSIT_AYAM_GORENG_7',
  'PANGSIT_AYAM_KUAH_7',
  'SOFT_COOKIES_COKLAT',
  'SOFT_COOKIES_COKLAT_CHEESE',
  'SOFT_COOKIES_MATCHA',
  'SOFT_COOKIES_MATCHA_CHEESE',
  'SOFT_COOKIES_NUTELLA',
  'SOFT_COOKIES_ORIGINAL',
  'TIRAMISU_CLASSIC',
]

const iconMapping = cardSource.match(
  /const categoryIcons = (\{[\s\S]*?\n\})/
)

const iconSelection = cardSource.match(
  /const ProductIcon = ([\s\S]*?)\n\n/
)

const imageCondition = cardSource.match(
  /const hasImage = ([\s\S]*?)\n\n/
)

assert.ok(iconMapping, 'Icon mapping not found')
assert.ok(iconSelection, 'Icon selection not found')
assert.ok(imageCondition, 'Image condition not found')

function resolveIcon(category) {
  const context = {
    Utensils: 'Utensils',
    Cookie: 'Cookie',
    Cake: 'Cake',
    CakeSlice: 'CakeSlice',
    Package: 'Package',
    product: { category },
  }

  return vm.runInNewContext(
    'const categoryIcons = ' +
      iconMapping[1] +
      '; (' + iconSelection[1] + ')',
    context,
    { timeout: 1000 },
  )
}

function hasImage(image, failedImage = null) {
  return vm.runInNewContext(
    imageCondition[1],
    {
      product: { image },
      failedImage,
    },
    { timeout: 1000 },
  )
}

test('IMG-FE-01: All 35 SKU have image mappings', () => {
  assert.equal(existingSku.length, 35)

  for (const sku of existingSku) {
    assert.equal(
      getProductImage(sku),
      '/products/' + sku + '.jpg',
    )
  }
})

test('IMG-FE-02: All mapped image files exist', () => {
  for (const sku of existingSku) {
    const file = new URL(
      '../public' + getProductImage(sku),
      import.meta.url,
    )

    assert.ok(fs.statSync(file).isFile())
    assert.ok(fs.statSync(file).size > 0)
  }
})

test('IMG-FE-03: Unknown SKU returns null', () => {
  assert.equal(getProductImage('UNKNOWN_SKU'), null)
  assert.equal(getProductImage(''), null)
  assert.equal(getProductImage(null), null)
  assert.equal(getProductImage(undefined), null)
})

test('IMG-FE-04: Prototype keys return null', () => {
  for (const sku of [
    'toString',
    '__proto__',
    'constructor',
    'hasOwnProperty',
  ]) {
    assert.equal(getProductImage(sku), null)
  }
})

test('IMG-FE-05: All 35 SKU have unique mappings', () => {
  assert.equal(new Set(existingSku).size, 35)

  const images = existingSku.map(getProductImage)
  assert.equal(new Set(images).size, 35)
  assert.ok(images.every(Boolean))
})

test('IMG-FE-06: Mapping supports deployment base URL', async () => {
  const mapping = await loadMapping('/teman-mulut/')

  assert.equal(
    mapping.getProductImage('DIMSUM_ORIGINAL_4'),
    '/teman-mulut/products/DIMSUM_ORIGINAL_4.jpg',
  )
})

test('IMG-FE-07: All 9 categories resolve expected icons', () => {
  const expected = {
    Dimsum: 'Utensils',
    'Pangsit Ayam': 'Utensils',
    Mochi: 'Cookie',
    'Mochi Mix Varian': 'Cookie',
    'Mochi Birthday': 'Cake',
    'Daifuku Mochi': 'Cookie',
    'Dubai Chewy Mochi': 'Cookie',
    'Soft Cookies': 'Cookie',
    Tiramisu: 'CakeSlice',
  }

  for (const [category, icon] of Object.entries(expected)) {
    assert.equal(resolveIcon(category), icon)
  }
})

test('IMG-FE-08: Unknown categories resolve Package', () => {
  for (const category of [
    'Unknown',
    'toString',
    '__proto__',
    'constructor',
    '',
    null,
    undefined,
  ]) {
    assert.equal(resolveIcon(category), 'Package')
  }
})

test('IMG-FE-09: Missing image uses fallback', () => {
  assert.equal(hasImage(null), false)
  assert.equal(hasImage(undefined), false)
  assert.equal(hasImage(''), false)
})

test('IMG-FE-10: Failed image URL uses fallback', () => {
  assert.equal(
    hasImage('/products/broken.jpg', '/products/broken.jpg'),
    false,
  )
})

test('IMG-FE-11: Valid image URL is eligible for rendering', () => {
  assert.equal(
    hasImage('/products/DIMSUM_ORIGINAL_4.jpg'),
    true,
  )
})

test('IMG-FE-12: New image URL can be attempted', () => {
  assert.equal(
    hasImage('/products/new.jpg', '/products/broken.jpg'),
    true,
  )
})

test('IMG-FE-13: Image error handler contract exists', () => {
  assert.ok(cardSource.includes('useState(null)'))
  assert.ok(cardSource.includes('{hasImage ? ('))
  assert.ok(cardSource.includes('key={product.image}'))
  assert.ok(cardSource.includes(
    'onError={() => setFailedImage(product.image)}'
  ))
})

test('IMG-FE-14: Explicit fallback label exists', () => {
  assert.ok(cardSource.includes('Foto tidak tersedia'))
  assert.ok(cardSource.includes('aria-hidden="true"'))
})

test('IMG-FE-15: Stock and cart contracts are preserved', () => {
  assert.ok(cardSource.includes('disabled={outOfStock}'))
  assert.ok(cardSource.includes('onClick={() => onAdd(product)}'))
  assert.ok(cardSource.includes('Number.isInteger(product.stock)'))
  assert.ok(cardSource.includes('formatRupiah(product.price)'))
  assert.ok(cardSource.includes('Stok Habis'))
})
