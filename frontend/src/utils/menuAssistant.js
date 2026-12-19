
import { PRODUCTS } from '../data/products'

// Mengubah teks menjadi huruf kecil dan spasi konsisten.
function normalize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function hasPhrase(text, phrase) {
  return ` ${text} `.includes(` ${normalize(phrase)} `)
}

// REKOMENDASI BERBASIS ANGGARAN
// Maksimal 3 jenis SKU dan target 6 item.
// "Jumlah orang" hanya dipakai sebagai target jumlah item,
// bukan sebagai klaim bahwa 1 item cukup untuk 1 orang.
export function recommendMenu(budgetInput, peopleInput) {
  const budget = Number(budgetInput)
  const people = Number(peopleInput)

  if (
    !Number.isSafeInteger(budget) ||
    budget <= 0 ||
    !Number.isInteger(people) ||
    people < 1 ||
    people > 100
  ) {
    return {
      error: 'Masukkan anggaran dan jumlah orang yang valid.',
      items: [],
    }
  }

  const products = [...PRODUCTS]
    .filter((item) => item.price > 0 && item.price <= budget)
    .sort((a, b) => a.price - b.price)

  if (products.length === 0) {
    return {
      error: 'Belum ada produk yang sesuai anggaran tersebut.',
      items: [],
    }
  }

  const targetItems = Math.min(people, 6)
  let best = null

  function consider(items, total, quantity) {
    if (items.length === 0) return

    const categories = new Set(
      items.map((item) => item.product.category)
    ).size

    const candidate = {
      items: items.map((entry) => ({ ...entry })),
      total,
      quantity,
      categories,
    }

    // Prioritaskan jumlah item, lalu variasi kategori,
    // kemudian penggunaan anggaran.
    if (
      !best ||
      quantity > best.quantity ||
      (
        quantity === best.quantity &&
        categories > best.categories
      ) ||
      (
        quantity === best.quantity &&
        categories === best.categories &&
        total > best.total
      )
    ) {
      best = candidate
    }
  }

  function search(start, items, total, quantity) {
    consider(items, total, quantity)

    if (
      items.length >= 3 ||
      quantity >= targetItems
    ) {
      return
    }

    for (let i = start; i < products.length; i += 1) {
      const product = products[i]

      const maxQty = Math.min(
        targetItems - quantity,
        Math.floor((budget - total) / product.price)
      )

      for (let qty = 1; qty <= maxQty; qty += 1) {
        const nextItems = [
          ...items,
          { product, qty },
        ]

        search(
          i + 1,
          nextItems,
          total + product.price * qty,
          quantity + qty
        )
      }
    }
  }

  search(0, [], 0, 0)

  if (!best) {
    return {
      error: 'Kombinasi produk belum ditemukan.',
      items: [],
    }
  }

  return {
    error: null,
    items: best.items.map(({ product, qty }) => ({
      ...product,
      qty,
    })),
    total: best.total,
    remaining: budget - best.total,
    totalItems: best.quantity,
    targetItems,
    note:
      people > 6
        ? 'Rekomendasi dibatasi hingga 6 item per perhitungan. Jumlah porsi perlu diperiksa langsung.'
        : 'Jumlah item hanya dipakai sebagai pendekatan. Kebutuhan porsi setiap orang perlu diperiksa langsung.',
  }
}

// TANYA MENU BERBASIS FAKTA KATALOG
export function answerMenuQuestion(question) {
  const text = normalize(question)

  if (!text) {
    return {
      answer: 'Masukkan pertanyaan mengenai menu Teman Mulut.',
      products: [],
    }
  }

  // Informasi ini belum tersedia pada data katalog.
  if (
    /\b(stok|tersedia sekarang|habis|ready|stock|restock|bahan|komposisi|alergi|alergen|halal|pedas|kalori|gizi|topping|rasa)\b/.test(text)
  ) {
    return {
      answer:
        'Informasi tersebut belum tersedia dalam katalog lokal. Silakan konfirmasi langsung kepada pengelola Teman Mulut.',
      products: [],
    }
  }

  const cheapest = [...PRODUCTS].sort(
    (a, b) => a.price - b.price
  )[0]

  const mostExpensive = [...PRODUCTS].sort(
    (a, b) => b.price - a.price
  )[0]

  if (
    hasPhrase(text, 'paling murah') ||
    hasPhrase(text, 'termurah')
  ) {
    return {
      answer: 'Produk dengan harga paling rendah di katalog:',
      products: [cheapest],
    }
  }

  if (
    hasPhrase(text, 'paling mahal') ||
    hasPhrase(text, 'termahal')
  ) {
    return {
      answer: 'Produk dengan harga paling tinggi di katalog:',
      products: [mostExpensive],
    }
  }

  const aliases = [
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

  const matchedNames = [
    ...new Set(
      aliases
        .filter((alias) => hasPhrase(text, alias.phrase))
        .map((alias) => alias.name)
    ),
  ]

  if (matchedNames.length > 0) {
    let matched = PRODUCTS.filter((product) =>
      matchedNames.includes(product.name)
    )

    const variantMatch = text.match(/\bisi\s+(\d+)\b/)

    // Filter varian hanya untuk satu nama produk.
    if (matchedNames.length === 1 && variantMatch) {
      matched = matched.filter(
        (product) =>
          normalize(product.variant) ===
          `isi ${variantMatch[1]}`
      )
    } else if (
      matchedNames.length === 1 &&
      /\b(reguler|regular)\b/.test(text)
    ) {
      matched = matched.filter(
        (product) => product.variant === 'Reguler'
      )
    } else if (
      matchedNames.length === 1 &&
      /\bpremium\b/.test(text)
    ) {
      matched = matched.filter(
        (product) => product.variant === 'Premium'
      )
    }

    return matched.length > 0
      ? {
          answer: 'Berikut informasi produk dari katalog Teman Mulut:',
          products: matched,
        }
      : {
          answer:
            'Varian tersebut tidak ditemukan dalam katalog. Periksa kembali nama atau variannya.',
          products: [],
        }
  }

  const category = ['Dimsum', 'Pangsit', 'Mochi', 'Tiramisu']
    .find((value) => hasPhrase(text, value))

  if (category) {
    return {
      answer: `Berikut produk dalam kategori ${category}:`,
      products: PRODUCTS.filter(
        (product) => product.category === category
      ),
    }
  }

  if (
    /\b(menu|katalog|daftar|kategori)\b/.test(text)
  ) {
    return {
      answer:
        'Katalog Teman Mulut berisi kategori Dimsum, Pangsit, Mochi, dan Tiramisu. Pilih kategori atau sebutkan nama produk untuk melihat harga dan varian.',
      products: [],
    }
  }

  return {
    answer:
      'Saya hanya dapat menjawab informasi yang tersedia di katalog lokal, seperti nama, kategori, varian, dan harga produk. Coba tanyakan "Berapa harga Dimsum Mentai?" atau "Apa menu paling murah?"',
    products: [],
  }
}
