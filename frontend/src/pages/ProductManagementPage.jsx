
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowUpDown,
  Eye,
  Info,
  Layers3,
  Package,
  Search,
  SlidersHorizontal,
  Tag,
  Wallet,
  X,
} from 'lucide-react'

import {
  fetchProducts,
  getApiErrorMessage,
} from '../services/api'

import { formatRupiah } from '../utils/formatRupiah'

const SORT_OPTIONS = [
  { value: 'name-asc', label: 'Nama A–Z' },
  { value: 'name-desc', label: 'Nama Z–A' },
  { value: 'price-asc', label: 'Harga termurah' },
  { value: 'price-desc', label: 'Harga termahal' },
]

const CATEGORY_STYLES = {
  Dimsum: 'bg-primary-soft text-primary',
  Pangsit: 'bg-info-soft text-info',
  Mochi: 'bg-success-soft text-success',
  Tiramisu: 'bg-warning-soft text-warning',
}

function CategoryBadge({ category }) {
  return (
    <span
      className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${
        CATEGORY_STYLES[category] ??
        'bg-background text-text-secondary'
      }`}
    >
      {category}
    </span>
  )
}

function StatCard({ title, value, icon: Icon, description }) {
  return (
    <article className="rounded-xl border border-border bg-surface p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-text-secondary">
          {title}
        </p>

        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Icon size={18} aria-hidden="true" />
        </span>
      </div>

      <p className="mt-3 text-2xl font-bold text-text-primary">
        {value}
      </p>

      <p className="mt-1 text-xs text-text-secondary">
        {description}
      </p>
    </article>
  )
}

function ProductDetail({ product, onClose }) {
  return (
    <section
      aria-label="Detail produk terpilih"
      className="rounded-xl border border-primary/30 bg-surface p-4 shadow-card sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {product.image ? (
            <img
              src={product.image}
              alt={`Foto ${product.name}`}
              loading="lazy"
              className="size-14 shrink-0 rounded-lg object-cover"
            />
          ) : (
            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Package size={23} aria-hidden="true" />
            </span>
          )}

          <div className="min-w-0">
            <p className="text-xs font-semibold text-primary">
              Detail SKU
            </p>

            <h2 className="mt-1 text-lg font-bold text-text-primary">
              {product.name}
            </h2>

            <p className="mt-1 text-sm text-text-secondary">
              {product.variant}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail produk"
          className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border text-text-secondary transition hover:bg-background hover:text-primary"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg bg-background p-3">
          <p className="text-xs text-text-secondary">
            Kode SKU
          </p>

          <p className="mt-1 break-all font-mono text-sm font-semibold text-text-primary">
            {product.id}
          </p>
        </div>

        <div className="rounded-lg bg-background p-3">
          <p className="text-xs text-text-secondary">
            Kategori
          </p>

          <div className="mt-2">
            <CategoryBadge category={product.category} />
          </div>
        </div>

        <div className="rounded-lg bg-background p-3">
          <p className="text-xs text-text-secondary">
            Varian
          </p>

          <p className="mt-1 text-sm font-semibold text-text-primary">
            {product.variant}
          </p>
        </div>

        <div className="rounded-lg bg-primary-soft p-3">
          <p className="text-xs text-primary">
            Harga katalog
          </p>

          <p className="mt-1 text-xl font-bold text-primary">
            {formatRupiah(product.price)}
          </p>
        </div>

        <div className="rounded-lg bg-background p-3">
          <p className="text-xs text-text-secondary">
            Stok saat dimuat
          </p>
          <p className="mt-1 text-lg font-bold text-text-primary">
            {product.stock > 0
              ? `${product.stock} unit`
              : 'Habis'}
          </p>
        </div>
      </div>

      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-text-secondary">
        <Info
          size={16}
          className="shrink-0"
          aria-hidden="true"
        />

        Informasi ini dibaca dari PostgreSQL melalui API Express.
        Pengeditan produk dan stok belum tersedia
        dari halaman ini.
      </p>
    </section>
  )
}

export default function ProductManagementPage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Semua')
  const [sort, setSort] = useState('name-asc')
  const [selectedProductId, setSelectedProductId] =
    useState(null)

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    async function loadProducts() {
      setLoading(true)
      setError('')

      try {
        const data = await fetchProducts()
        if (!active) return

        setProducts(data)
        setCategory((current) =>
          current === 'Semua' ||
          data.some((item) => item.category === current)
            ? current
            : 'Semua'
        )
        setSelectedProductId((current) =>
          data.some((item) => item.id === current)
            ? current
            : null
        )
      } catch (fetchError) {
        if (!active) return

        setProducts([])
        setSelectedProductId(null)
        setError(getApiErrorMessage(fetchError))
      } finally {
        if (active) setLoading(false)
      }
    }

    loadProducts()

    return () => {
      active = false
    }
  }, [reloadKey])

  const categories = [
    ...new Set(
      products.map((product) => product.category).filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b, 'id'))

  const productCategories = ['Semua', ...categories]
  const prices = products.map((product) => product.price)

  const minPrice = prices.length
    ? Math.min(...prices)
    : null

  const maxPrice = prices.length
    ? Math.max(...prices)
    : null

  const filteredProducts = useMemo(() => {
    const search = query.trim().toLowerCase()

    const result = products.filter((product) => {
      const matchesCategory =
        category === 'Semua' ||
        product.category === category

      const searchableText = [
        product.id,
        product.name,
        product.variant,
        product.category,
      ]
        .join(' ')
        .toLowerCase()

      return (
        matchesCategory &&
        searchableText.includes(search)
      )
    })

    return result.sort((a, b) => {
      if (sort === 'price-asc') {
        return (
          a.price - b.price ||
          a.name.localeCompare(b.name, 'id')
        )
      }

      if (sort === 'price-desc') {
        return (
          b.price - a.price ||
          a.name.localeCompare(b.name, 'id')
        )
      }

      const compare = a.name.localeCompare(b.name, 'id')

      return sort === 'name-desc'
        ? -compare || b.variant.localeCompare(a.variant, 'id')
        : compare || a.variant.localeCompare(b.variant, 'id')
    })
  }, [products, query, category, sort])

  const selectedProduct =
    products.find(
      (product) => product.id === selectedProductId
    ) ?? null

  const filtersActive =
    query.trim() !== '' || category !== 'Semua'

  function resetFilters() {
    setQuery('')
    setCategory('Semua')
    setSort('name-asc')
  }

  function selectProduct(id) {
    setSelectedProductId((current) =>
      current === id ? null : id
    )
  }

  if (loading) {
    return (
      <div
        role="status"
        className="mx-auto w-full max-w-7xl p-6 text-sm text-text-secondary"
      >
        Memuat katalog produk dari PostgreSQL...
      </div>
    )
  }

  if (error) {
    return (
      <section className="mx-auto w-full max-w-7xl space-y-4 p-6">
        <h1 className="text-2xl font-bold text-text-primary">
          Gagal memuat katalog produk
        </h1>
        <p role="alert" className="text-sm text-text-secondary">
          {error}
        </p>
        <button
          type="button"
          onClick={() => setReloadKey((value) => value + 1)}
          className="min-h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-primary-hover"
        >
          Coba Lagi
        </button>
      </section>
    )
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      {/* HEADER */}
      <header className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
          <Package size={14} aria-hidden="true" />
          Manajemen Produk
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Katalog Produk
        </h1>

        <p className="max-w-2xl text-sm leading-relaxed text-text-secondary">
          Telusuri, filter, dan periksa detail SKU
          Teman Mulut. Informasi produk dimuat
          langsung dari backend PostgreSQL.
        </p>
      </header>

      {/* SOURCE NOTICE */}
      <div
        role="status"
        className="flex items-start gap-3 rounded-xl border border-border bg-primary-soft p-4"
      >
        <Info
          size={20}
          className="mt-0.5 shrink-0 text-primary"
          aria-hidden="true"
        />

        <div>
          <p className="text-sm font-semibold text-primary">
            Katalog PostgreSQL (baca saja)
          </p>

          <p className="mt-1 text-xs leading-relaxed text-primary">
            Produk dan harga diambil dari API Express.
            Pencarian, filter, dan detail sudah tersedia.
            Fitur tambah, ubah, dan hapus belum tersedia.
            Halaman ini tidak mengubah database.
          </p>
        </div>
      </div>

      {/* SUMMARY */}
      <section
        aria-label="Ringkasan katalog"
        className="grid grid-cols-2 gap-3 xl:grid-cols-4"
      >
        <StatCard
          title="Total SKU"
          value={String(products.length)}
          icon={Package}
          description="Produk dari PostgreSQL"
        />

        <StatCard
          title="Kategori"
          value={String(categories.length)}
          icon={Layers3}
          description="Kategori menu"
        />

        <StatCard
          title="Harga terendah"
          value={
            minPrice === null
              ? '—'
              : formatRupiah(minPrice)
          }
          icon={Tag}
          description="Harga per SKU"
        />

        <StatCard
          title="Harga tertinggi"
          value={
            maxPrice === null
              ? '—'
              : formatRupiah(maxPrice)
          }
          icon={Wallet}
          description="Harga per SKU"
        />
      </section>

      {/* PRODUCT LIST */}
      <section className="min-w-0 rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-text-primary">
              Daftar Produk
            </h2>

            <p className="mt-1 text-xs text-text-secondary">
              Menampilkan {filteredProducts.length} dari{' '}
              {products.length} SKU
            </p>
          </div>

          <span className="inline-flex items-center gap-2 self-start rounded-lg bg-background px-3 py-2 text-xs text-text-secondary">
            <SlidersHorizontal size={15} aria-hidden="true" />
            Pencarian & filter lokal
          </span>
        </div>

        {/* FILTER CONTROLS */}
        <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_180px_190px]">
          <div className="relative">
            <label
              htmlFor="product-search"
              className="mb-1.5 block text-xs font-semibold text-text-primary"
            >
              Cari produk
            </label>

            <Search
              size={18}
              className="pointer-events-none absolute bottom-3.5 left-3 text-text-secondary"
              aria-hidden="true"
            />

            <input
              id="product-search"
              type="search"
              value={query}
              onChange={(event) =>
                setQuery(event.target.value)
              }
              placeholder="Nama, varian, kategori, atau SKU..."
              className="min-h-12 w-full rounded-lg border border-border bg-surface py-2 pl-10 pr-3 text-sm text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-2 focus:outline-offset-2 focus:outline-primary"
            />
          </div>

          <div>
            <label
              htmlFor="product-category"
              className="mb-1.5 block text-xs font-semibold text-text-primary"
            >
              Kategori
            </label>

            <select
              id="product-category"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value)
              }
              className="min-h-12 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text-primary focus:border-primary focus:outline-2 focus:outline-offset-2 focus:outline-primary"
            >
              {productCategories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="product-sort"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-text-primary"
            >
              <ArrowUpDown size={14} aria-hidden="true" />
              Urutkan
            </label>

            <select
              id="product-sort"
              value={sort}
              onChange={(event) =>
                setSort(event.target.value)
              }
              className="min-h-12 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text-primary focus:border-primary focus:outline-2 focus:outline-offset-2 focus:outline-primary"
            >
              {SORT_OPTIONS.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* FILTER RESET */}
        {filtersActive && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-text-secondary">
              Filter aktif
            </span>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-primary hover:bg-primary-soft"
            >
              <X size={14} aria-hidden="true" />
              Reset filter
            </button>
          </div>
        )}

        {/* SELECTED PRODUCT DETAILS */}
        {selectedProduct && (
          <div className="mt-5">
            <ProductDetail
              product={selectedProduct}
              onClose={() => setSelectedProductId(null)}
            />
          </div>
        )}

        {/* EMPTY SEARCH RESULT */}
        {filteredProducts.length === 0 ? (
          <div className="mt-5 flex min-h-56 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-background p-6 text-center">
            <Search
              size={28}
              className="text-text-secondary"
              aria-hidden="true"
            />

            <p className="mt-3 text-sm font-semibold text-text-primary">
              Produk tidak ditemukan
            </p>

            <p className="mt-2 max-w-sm text-xs leading-relaxed text-text-secondary">
              Coba gunakan kata kunci lain atau
              pilih kategori Semua.
            </p>

            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 min-h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover"
            >
              Tampilkan Semua Produk
            </button>
          </div>
        ) : (
          <>
            {/* MOBILE CARDS */}
            <div className="mt-5 grid gap-3 md:hidden">
              {filteredProducts.map((product) => (
                <article
                  key={product.id}
                  className="min-w-0 rounded-lg border border-border bg-background p-4"
                >
                  <div className="flex items-start gap-3">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt=""
                        loading="lazy"
                        className="size-16 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                        <Package size={21} aria-hidden="true" />
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-text-primary">
                        {product.name}
                      </h3>

                      <p className="mt-1 text-xs text-text-secondary">
                        {product.variant}
                      </p>

                      <p className="mt-1 break-all font-mono text-xs text-text-secondary">
                        {product.id}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <CategoryBadge
                      category={product.category}
                    />

                    <span className="text-base font-bold text-primary">
                      {formatRupiah(product.price)}
                    </span>
                  </div>

                  <p className="mt-3 text-xs font-semibold text-text-secondary">
                    Stok: {product.stock > 0
                      ? `${product.stock} unit`
                      : 'Habis'}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      selectProduct(product.id)
                    }
                    aria-expanded={
                      selectedProductId === product.id
                    }
                    className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-primary hover:bg-primary-soft"
                  >
                    <Eye size={17} aria-hidden="true" />

                    {selectedProductId === product.id
                      ? 'Tutup Detail'
                      : 'Lihat Detail'}
                  </button>
                </article>
              ))}
            </div>

            {/* DESKTOP TABLE */}
            <div className="mt-5 hidden overflow-x-auto rounded-lg border border-border md:block">
              <table className="w-full min-w-[680px] text-left">
                <thead className="bg-background">
                  <tr className="text-xs font-semibold text-text-secondary">
                    <th scope="col" className="px-4 py-3">
                      Produk
                    </th>

                    <th scope="col" className="px-4 py-3">
                      SKU
                    </th>

                    <th scope="col" className="px-4 py-3">
                      Kategori
                    </th>

                    <th scope="col" className="px-4 py-3 text-right">
                      Harga
                    </th>

                    <th scope="col" className="px-4 py-3 text-right">
                      Stok
                    </th>

                    <th scope="col" className="px-4 py-3 text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-border">
                  {filteredProducts.map((product) => (
                    <tr
                      key={product.id}
                      className="align-middle hover:bg-background"
                    >
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt=""
                              loading="lazy"
                              className="size-12 shrink-0 rounded-lg object-cover"
                            />
                          ) : (
                            <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                              <Package size={20} aria-hidden="true" />
                            </span>
                          )}

                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-text-primary">
                              {product.name}
                            </p>
                            <p className="mt-1 text-xs text-text-secondary">
                              {product.variant}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span className="break-all font-mono text-xs text-text-secondary">
                          {product.id}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <CategoryBadge
                          category={product.category}
                        />
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-bold text-primary">
                        {formatRupiah(product.price)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-semibold text-text-primary">
                        {product.stock > 0
                          ? `${product.stock} unit`
                          : 'Habis'}
                      </td>

                      <td className="px-4 py-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            selectProduct(product.id)
                          }
                          aria-expanded={
                            selectedProductId === product.id
                          }
                          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold text-primary hover:bg-primary-soft"
                        >
                          <Eye
                            size={15}
                            aria-hidden="true"
                          />

                          {selectedProductId === product.id
                            ? 'Tutup'
                            : 'Detail'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <p className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-text-secondary">
          Seluruh informasi bersumber dari{' '}
          <code className="font-mono">
            GET /api/products
          </code>.
          Tidak ada operasi tambah, ubah, atau hapus
          yang dijalankan oleh halaman ini.
        </p>
      </section>
    </div>
  )
}
