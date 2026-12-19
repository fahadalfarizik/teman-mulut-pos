export const ALL_CATEGORY = 'Semua'

export function getProductCategories(products) {
  const categories = products
    .map((product) => product.category)
    .filter(
      (category) =>
        typeof category === 'string' &&
        category.trim() &&
        category !== ALL_CATEGORY
    )

  return [
    ALL_CATEGORY,
    ...new Set(categories),
  ]
}

export function resolveProductCategory(
  selectedCategory,
  categories,
) {
  return categories.includes(selectedCategory)
    ? selectedCategory
    : ALL_CATEGORY
}

export function filterCatalogProducts(
  products,
  searchQuery,
  selectedCategory,
) {
  const query = searchQuery.trim().toLowerCase()

  return products.filter((product) => {
    const text = [
      product.name,
      product.variant,
      product.category,
      product.sku,
    ]
      .join(' ')
      .toLowerCase()

    return (
      text.includes(query) &&
      (
        selectedCategory === ALL_CATEGORY ||
        product.category === selectedCategory
      )
    )
  })
}
