import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

function readSource(path) {
  return fs.readFileSync(
    new URL(path, import.meta.url),
    'utf8',
  ).replace(/\r\n/g, '\n')
}

const management = readSource(
  '../src/pages/ProductManagementPage.jsx',
)

const thumbnail = readSource(
  '../src/components/ProductImage.jsx',
)

const card = readSource(
  '../src/components/ProductCard.jsx',
)

function extract(source, pattern) {
  const match = source.match(pattern)

  assert.ok(match, 'Expected source pattern not found')

  return match[1]
}

const badgeMapping = extract(
  management,
  /const CATEGORY_STYLES = (\{[\s\S]*?\n\})/,
)

const badgeResolver = extract(
  management,
  /const categoryStyle = ([\s\S]*?)\n\n/,
)

const iconMapping = extract(
  thumbnail,
  /const categoryIcons = (\{[\s\S]*?\n\})/,
)

const iconResolver = extract(
  thumbnail,
  /const ProductIcon = ([\s\S]*?)\n\n/,
)

const variantMapping = extract(
  thumbnail,
  /const IMAGE_VARIANTS = (\{[\s\S]*?\n\})/,
)

const variantResolver = extract(
  thumbnail,
  /const imageVariant = ([\s\S]*?)\n\n/,
)

const imageResolver = extract(
  thumbnail,
  /const hasImage = ([\s\S]*?)\n\n/,
)

const expectedBadges = {
  Dimsum: 'bg-primary-soft text-primary',
  'Pangsit Ayam': 'bg-info-soft text-info',
  Mochi: 'bg-success-soft text-success',
  'Mochi Mix Varian': 'bg-success-soft text-success',
  'Mochi Birthday': 'bg-primary-soft text-primary',
  'Daifuku Mochi': 'bg-success-soft text-success',
  'Dubai Chewy Mochi': 'bg-warning-soft text-warning',
  'Soft Cookies': 'bg-warning-soft text-warning',
  Tiramisu: 'bg-warning-soft text-warning',
}

const expectedIcons = {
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

const unknownValues = [
  'Unknown',
  '',
  null,
  undefined,
]

const prototypeKeys = [
  'constructor',
  'toString',
  '__proto__',
  'hasOwnProperty',
]

function resolveBadge(category) {
  return vm.runInNewContext(
    'const CATEGORY_STYLES = ' +
      badgeMapping +
      '; (' + badgeResolver + ')',
    { category },
    { timeout: 1000 },
  )
}

function resolveIcon(category) {
  return vm.runInNewContext(
    'const categoryIcons = ' +
      iconMapping +
      '; (' + iconResolver + ')',
    {
      Utensils: 'Utensils',
      Cake: 'Cake',
      CakeSlice: 'CakeSlice',
      Cookie: 'Cookie',
      Package: 'Package',
      product: { category },
    },
    { timeout: 1000 },
  )
}

function resolveVariant(variant) {
  return vm.runInNewContext(
    'const IMAGE_VARIANTS = ' +
      variantMapping +
      '; (' + variantResolver + ')',
    { variant },
    { timeout: 1000 },
  )
}

function hasImage(image, failedImage) {
  return vm.runInNewContext(
    imageResolver,
    {
      product: { image },
      failedImage,
    },
    { timeout: 1000 },
  )
}

test('PM-FE-01: Nine category badge mappings', () => {
  for (const [category, style] of Object.entries(expectedBadges)) {
    assert.equal(resolveBadge(category), style)
  }
})

test('PM-FE-02: Unknown category badge fallback', () => {
  for (const category of [...unknownValues, 'Pangsit']) {
    assert.equal(
      resolveBadge(category),
      'bg-background text-text-secondary',
    )
  }
})

test('PM-FE-03: Prototype property protection', () => {
  for (const category of prototypeKeys) {
    assert.equal(
      resolveBadge(category),
      'bg-background text-text-secondary',
    )

    assert.equal(resolveIcon(category), 'Package')
  }
})

test('PM-FE-04: Nine category image icons', () => {
  for (const [category, icon] of Object.entries(expectedIcons)) {
    assert.equal(resolveIcon(category), icon)
  }
})

test('PM-FE-05: Unknown category image fallback', () => {
  for (const category of unknownValues) {
    assert.equal(resolveIcon(category), 'Package')
  }
})

test('PM-FE-06: Three thumbnail dimensions', () => {
  const variants = [
    ['detail', 'size-14', 23],
    ['mobile', 'size-16', 21],
    ['table', 'size-12', 20],
  ]

  for (const [variant, sizeClass, iconSize] of variants) {
    const result = resolveVariant(variant)

    assert.equal(result.sizeClass, sizeClass)
    assert.equal(result.iconSize, iconSize)
  }
})

test('PM-FE-07: Unknown thumbnail variant', () => {
  for (const variant of [...unknownValues, ...prototypeKeys]) {
    const result = resolveVariant(variant)

    assert.equal(result.sizeClass, 'size-12')
    assert.equal(result.iconSize, 20)
  }
})

test('PM-FE-08: Missing image handling', () => {
  for (const image of [null, undefined, '']) {
    assert.equal(hasImage(image, null), false)
  }
})

test('PM-FE-09: Valid image eligibility', () => {
  assert.equal(
    hasImage('/products/a.jpg', null),
    true,
  )
})

test('PM-FE-10: Failed image handling', () => {
  assert.equal(
    hasImage('/products/a.jpg', '/products/a.jpg'),
    false,
  )
})

test('PM-FE-11: Changed image URL', () => {
  assert.equal(
    hasImage('/products/b.jpg', '/products/a.jpg'),
    true,
  )
})

test('PM-FE-12: Image error handler contract', () => {
  assert.ok(thumbnail.includes('useState(null)'))
  assert.ok(thumbnail.includes('key={product.image}'))

  assert.ok(
    thumbnail.includes(
      'onError={() => setFailedImage(product.image)}',
    ),
  )

  assert.ok(thumbnail.includes('if (hasImage)'))
})

test('PM-FE-13: Accessibility contract', () => {
  assert.ok(thumbnail.includes('role="img"'))
  assert.ok(thumbnail.includes('aria-label='))
  assert.ok(thumbnail.includes('aria-hidden="true"'))
  assert.ok(thumbnail.includes('alt={alt}'))
  assert.ok(thumbnail.includes('loading="lazy"'))

  assert.ok(
    thumbnail.includes('title="Foto tidak tersedia"'),
  )
})

test('PM-FE-14: Consistent thumbnail dimensions', () => {
  assert.ok(
    thumbnail.includes('${imageVariant.sizeClass} shrink-0 rounded-lg'),
  )

  assert.ok(
    thumbnail.includes('${frameClass} object-cover'),
  )

  assert.ok(
    thumbnail.includes('${frameClass} flex items-center'),
  )
})

test('PM-FE-15: Three-location image integration', () => {
  assert.ok(
    management.includes(
      "import ProductImage from '../components/ProductImage'",
    ),
  )

  assert.equal(
    (management.match(/<ProductImage\b/g) || []).length,
    3,
  )

  for (const variant of ['detail', 'mobile', 'table']) {
    assert.equal(
      (management.match(
        new RegExp(
          '<ProductImage\\s+product=\\{product\\}\\s+variant="' +
            variant + '"',
          'g',
        ),
      ) || []).length,
      1,
    )
  }
})

test('PM-FE-16: Legacy image blocks removed', () => {
  assert.ok(!management.includes('<img'))
  assert.ok(!management.includes('{product.image ? ('))
  assert.ok(!management.includes('src={product.image}'))
})

test('PM-FE-17: Shared catalog integration', () => {
  assert.ok(
    management.includes("from '../utils/productCatalog'"),
  )

  assert.ok(
    management.includes('getProductCategories(products)'),
  )

  assert.ok(
    management.includes('filterCatalogProducts('),
  )

  assert.ok(
    management.includes('[products, query, activeCategory, sort]'),
  )

  assert.ok(
    management.includes('value={activeCategory}'),
  )
})

test('PM-FE-18: Category reset contract', () => {
  assert.ok(
    management.includes('useState(ALL_CATEGORY)'),
  )

  assert.ok(
    management.includes('resolveProductCategory('),
  )

  assert.ok(
    management.includes('setCategory(ALL_CATEGORY)'),
  )

  assert.ok(
    management.includes('getProductCategories(data)'),
  )
})

test('PM-FE-19: Backend catalog dependency', () => {
  assert.ok(
    management.includes('const data = await fetchProducts()'),
  )

  assert.ok(management.includes('setProducts(data)'))

  assert.ok(
    !management.includes('../data/products'),
  )
})

test('PM-FE-20: POS image behavior preserved', () => {
  assert.ok(card.includes('const hasImage = Boolean('))
  assert.ok(card.includes('Foto tidak tersedia'))

  assert.ok(
    card.includes(
      'onError={() => setFailedImage(product.image)}',
    ),
  )

  assert.ok(card.includes('disabled={outOfStock}'))
  assert.ok(card.includes('onClick={() => onAdd(product)}'))
})
