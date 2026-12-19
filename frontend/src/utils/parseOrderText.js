
import { PRODUCTS } from '../data/products'

const MENU_ALIASES = [
  { phrase: 'dimsum goreng keju', name: 'Dimsum Goreng Keju' },
  { phrase: 'dimsum mentai', name: 'Dimsum Mentai' },
  { phrase: 'dimsum original', name: 'Dimsum Original' },
  { phrase: 'pangsit ayam kuah', name: 'Pangsit Ayam Kuah' },
  { phrase: 'pangsit ayam goreng', name: 'Pangsit Ayam Goreng' },
  { phrase: 'pangsit kuah', name: 'Pangsit Ayam Kuah' },
  { phrase: 'pangsit goreng', name: 'Pangsit Ayam Goreng' },
  { phrase: 'mochi birthday', name: 'Mochi Birthday' },
  { phrase: 'mochi mix varian', name: 'Mochi Mix Varian' },
  { phrase: 'mochi mix', name: 'Mochi Mix Varian' },
  { phrase: 'mochi tiramisu', name: 'Mochi Tiramisu' },
  { phrase: 'tiramisu classic', name: 'Tiramisu Classic' },
]

const NUMBER_WORDS = {
  satu: 1,
  dua: 2,
  tiga: 3,
  empat: 4,
  lima: 5,
  enam: 6,
  tujuh: 7,
  delapan: 8,
  sembilan: 9,
  sepuluh: 10,
}

function normalize(value) {
  return value
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function containsPhrase(text, phrase) {
  return ` ${text} `.includes(` ${phrase} `)
}

function findQuantity(segment, matchedAlias) {
  let remaining = normalize(segment)

  if (matchedAlias) {
    remaining = remaining.replace(matchedAlias, ' ')
  }

  // "Isi 6" adalah varian produk, bukan kuantitas pesanan.
  remaining = remaining
    .replace(/\bisi\s+\d+\b/g, ' ')
    .replace(/\b(reguler|regular|premium|satuan)\b/g, ' ')

  const quantityMatch = remaining.match(
    /\b(\d{1,3}|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\s*(?:x|pcs|porsi|buah|paket|box|bungkus)?\b/
  )

  if (!quantityMatch) {
    return { qty: 1, inferred: true }
  }

  const raw = quantityMatch[1]
  const qty = NUMBER_WORDS[raw] ?? Number(raw)

  return { qty, inferred: false }
}

function findProduct(segment) {
  const normalized = normalize(segment)

  const matchingAliases = MENU_ALIASES.filter((alias) =>
    containsPhrase(normalized, alias.phrase)
  )

  const names = [
    ...new Set(matchingAliases.map((alias) => alias.name)),
  ]

  // Jika ada beberapa nama produk dalam satu bagian,
  // jangan memilih salah satunya secara otomatis.
  if (names.length !== 1) {
    return {
      productId: '',
      alias: '',
      reason: names.length > 1
        ? 'Beberapa menu terdeteksi dalam satu baris.'
        : 'Nama menu belum dikenali.',
    }
  }

  const name = names[0]

  const alias = matchingAliases
    .filter((entry) => entry.name === name)
    .sort((a, b) => b.phrase.length - a.phrase.length)[0].phrase

  let candidates = PRODUCTS.filter(
    (product) => product.name === name
  )

  const variantMatch = normalized.match(/\bisi\s+(\d+)\b/)

  if (variantMatch) {
    candidates = candidates.filter(
      (product) => normalize(product.variant) ===
        `isi ${variantMatch[1]}`
    )
  } else if (/\b(reguler|regular)\b/.test(normalized)) {
    candidates = candidates.filter(
      (product) => product.variant === 'Reguler'
    )
  } else if (/\bpremium\b/.test(normalized)) {
    candidates = candidates.filter(
      (product) => product.variant === 'Premium'
    )
  }

  if (candidates.length !== 1) {
    return {
      productId: '',
      alias,
      reason: candidates.length === 0
        ? 'Varian produk tidak cocok dengan katalog.'
        : 'Pilih varian produk secara manual.',
    }
  }

  return {
    productId: candidates[0].id,
    alias,
    reason: '',
  }
}

export function parseOrderText(input) {
  const segments = input
    .split(/[,;\n]+|\s+\bdan\b\s+|\s+\bsama\b\s+/i)
    .map((part) => part.trim())
    .filter(Boolean)

  const rows = []
  const notes = []

  segments.forEach((segment, index) => {
    // Pisahkan instruksi pengambilan/pengiriman
    // dari daftar produk; jangan impor sebagai SKU.
    if (/^(ambil|catatan|note|pickup|antar|dikirim|jam)\b/i.test(segment)) {
      notes.push(segment)
      return
    }

    const match = findProduct(segment)
    const quantity = findQuantity(segment, match.alias)

    rows.push({
      id: index,
      source: segment,
      productId: match.productId,
      qty: quantity.qty,
      qtyInferred: quantity.inferred,
      reason: match.reason,
      ignored: false,
    })
  })

  return { rows, notes }
}
