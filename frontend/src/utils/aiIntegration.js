// The current PostgreSQL catalog, not the AI's price or stock, is authoritative.
export function createReviewRows(draft, catalog) {
  if (!Array.isArray(draft?.items)) throw new Error('Respons pesanan AI tidak valid.')
  const ids = new Set(catalog.map(p => p.sku ?? p.id))
  const rows = draft.items.map((item, i) => {
    const sku = item?.sku ?? item?.menu_id
    const valid = typeof sku === 'string' && ids.has(sku) && item?.matched !== false
    return {
      id: 'item-' + i,
      source: typeof item?.name === 'string' ? item.name : String(sku ?? 'Produk belum dikenali'),
      productId: valid ? sku : '',
      qty: Number.isSafeInteger(item?.qty) && item.qty > 0 ? item.qty : 0,
      ignored: false,
    }
  })
  if (Array.isArray(draft.unmatched)) {
    draft.unmatched.forEach((item, i) => rows.push({
      id: 'unmatched-' + i,
      source: typeof item === 'string' ? item : String(item?.message ?? 'Produk belum dikenali'),
      productId: '',
      qty: 0,
      ignored: false,
    }))
  }
  return rows
}

export function reviewOrder(rows, catalog, budget) {
  const active = rows.filter(row => !row.ignored)
  const products = new Map(catalog.map(p => [p.sku ?? p.id, p]))
  const qtyById = new Map()
  let total = 0
  const issues = []
  for (const row of active) {
    const p = products.get(row.productId)
    if (!p || !Number.isSafeInteger(row.qty) || row.qty < 1 || row.qty > 99) {
      issues.push('Periksa produk dan jumlah pada setiap baris aktif.')
      continue
    }
    if (!Number.isSafeInteger(p.price) || p.price < 0) {
      issues.push('Harga katalog tidak valid.')
      continue
    }
    qtyById.set(row.productId, (qtyById.get(row.productId) ?? 0) + row.qty)
    total += p.price * row.qty
  }
  for (const [sku, qty] of qtyById) {
    const p = products.get(sku)
    if (!Number.isSafeInteger(p.stock) || p.stock < qty) issues.push('Stok tidak mencukupi: ' + p.name)
    if (qty > 99) issues.push('Jumlah maksimal per produk adalah 99.')
  }
  if (budget != null && total > budget) issues.push('Total paket melebihi anggaran.')
  return { total, valid: active.length > 0 && issues.length === 0, issues: [...new Set(issues)],
    items: [...qtyById].map(([productId, qty]) => ({ productId, qty })) }
}

export function normalizeBundles(data, catalog, budget) {
  if (!Array.isArray(data?.bundles)) throw new Error('Respons rekomendasi AI tidak valid.')
  return data.bundles.map((bundle, index) => {
    const rows = createReviewRows(bundle, catalog)
    return {
      id: index, title: typeof bundle.title === 'string' ? bundle.title : 'Paket ' + (index + 1),
      reason: typeof bundle.reason === 'string' ? bundle.reason : '',
      rows, ...reviewOrder(rows, catalog, budget),
    }
  })
}

export function resolveAiResponse(mode, data) {
  if (mode !== 'auto') return { kind: mode, data, route: null }
  const route = data
  if (route?.status === 'needs_clarification' || route?.status === 'requires_human') {
    return { kind: 'message', data: route.data, route }
  }
  const kind = { extract_order: 'extract', recommend_bundle: 'recommend', ask_menu: 'ask' }[route?.action]
  if (route?.status !== 'completed' || !kind || !route.data) throw new Error('Respons routing intent tidak valid.')
  return { kind, data: route.data, route }
}
