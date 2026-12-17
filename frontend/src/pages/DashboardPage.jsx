
import {
  useEffect,
  useMemo,
  useState,
} from 'react'

import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  Database,
  LoaderCircle,
  Package,
  ReceiptText,
  RotateCcw,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react'

import {
  fetchProducts,
  getApiErrorMessage,
} from '../services/api'

import { formatRupiah } from '../utils/formatRupiah'

function getDateKey(value) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'unknown'
  }

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)

  const getPart = (type) =>
    parts.find((part) => part.type === type)?.value ?? ''

  return [
    getPart('year'),
    getPart('month'),
    getPart('day'),
  ].join('-')
}

function formatDateKey(key) {
  if (key === 'unknown') {
    return 'Tanggal tidak tersedia'
  }

  const [year, month, day] = key.split('-').map(Number)

  const date = new Date(
    Date.UTC(year, month - 1, day)
  )

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

function calculateSales(transactions) {
  const source = Array.isArray(transactions)
    ? transactions
    : []

  const dailyMap = new Map()
  const productMap = new Map()

  let totalSales = 0
  let totalUnits = 0

  source.forEach((transaction) => {
    const amount = Number(transaction.total) || 0

    totalSales += amount

    const dateKey = getDateKey(transaction.createdAt)

    const day = dailyMap.get(dateKey) ?? {
      dateKey,
      total: 0,
      count: 0,
    }

    day.total += amount
    day.count += 1

    dailyMap.set(dateKey, day)

    const items = Array.isArray(transaction.items)
      ? transaction.items
      : []

    items.forEach((item) => {
      const sku = item.sku || item.id
      const qty = Number(item.qty) || 0

      if (!sku || qty <= 0) {
        return
      }

      totalUnits += qty

      const current = productMap.get(sku) ?? {
        sku,
        name: item.name,
        variant: item.variant,
        qty: 0,
        total: 0,
      }

      current.qty += qty
      current.total +=
        Number(
          item.subtotal ??
          (Number(item.price) || 0) * qty
        ) || 0

      productMap.set(sku, current)
    })
  })

  return {
    totalSales,
    transactionCount: source.length,
    totalUnits,
    averageSale: source.length
      ? totalSales / source.length
      : 0,
    daily: [...dailyMap.values()].sort(
      (a, b) => a.dateKey.localeCompare(b.dateKey)
    ),
    topProducts: [...productMap.values()]
      .sort(
        (a, b) =>
          b.qty - a.qty ||
          b.total - a.total ||
          String(a.name).localeCompare(
            String(b.name),
            'id'
          )
      )
      .slice(0, 5),
  }
}

function calculateCatalog(products) {
  const source = Array.isArray(products)
    ? products
    : []

  const categoryMap = new Map()

  source.forEach((product) => {
    const category = product.category || 'Lainnya'

    categoryMap.set(
      category,
      (categoryMap.get(category) || 0) + 1
    )
  })

  const prices = source
    .map((product) => Number(product.price))
    .filter((price) => Number.isFinite(price))

  return {
    skuCount: source.length,
    categoryCount: categoryMap.size,
    categories: [...categoryMap.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) =>
        b.count - a.count ||
        a.name.localeCompare(b.name, 'id')
      ),
    lowestPrice: prices.length
      ? Math.min(...prices)
      : null,
    highestPrice: prices.length
      ? Math.max(...prices)
      : null,
  }
}

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
}) {
  return (
    <article className="rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-text-secondary">
          {title}
        </p>

        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Icon size={20} aria-hidden="true" />
        </span>
      </div>

      <p className="mt-4 break-words text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
        {value}
      </p>

      <p className="mt-2 text-xs leading-relaxed text-text-secondary">
        {description}
      </p>
    </article>
  )
}

function SectionCard({
  title,
  description,
  icon: Icon,
  children,
}) {
  return (
    <section className="min-w-0 rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Icon size={20} aria-hidden="true" />
        </span>

        <div className="min-w-0">
          <h2 className="text-base font-bold text-text-primary">
            {title}
          </h2>

          <p className="mt-1 text-xs leading-relaxed text-text-secondary">
            {description}
          </p>
        </div>
      </div>

      {children}
    </section>
  )
}

function EmptyState({ message }) {
  return (
    <div className="flex min-h-48 items-center justify-center rounded-lg border border-dashed border-border bg-background p-6 text-center">
      <p className="max-w-sm text-sm leading-relaxed text-text-secondary">
        {message}
      </p>
    </div>
  )
}

function DailySales({ daily }) {
  if (daily.length === 0) {
    return (
      <EmptyState message="Belum ada transaksi tersimpan untuk ditampilkan dalam tren penjualan." />
    )
  }

  const highestTotal = Math.max(
    ...daily.map((day) => day.total),
    1
  )

  return (
    <div className="space-y-5">
      {daily.map((day) => {
        const percentage =
          (day.total / highestTotal) * 100

        return (
          <div
            key={day.dateKey}
            className="space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays
                  size={16}
                  className="text-primary"
                  aria-hidden="true"
                />

                <span className="text-sm font-semibold text-text-primary">
                  {formatDateKey(day.dateKey)}
                </span>
              </div>

              <span className="text-sm font-bold text-primary">
                {formatRupiah(day.total)}
              </span>
            </div>

            <div
              role="meter"
              aria-label={`Nilai transaksi ${formatDateKey(day.dateKey)}`}
              aria-valuemin={0}
              aria-valuemax={highestTotal}
              aria-valuenow={day.total}
              className="h-3 overflow-hidden rounded-full bg-background"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{
                  width: `${percentage}%`,
                }}
              />
            </div>

            <p className="text-xs text-text-secondary">
              {day.count} transaksi
            </p>
          </div>
        )
      })}

      <p className="border-t border-border pt-4 text-xs leading-relaxed text-text-secondary">
        Data dikelompokkan berdasarkan tanggal WIB
        (Asia/Jakarta), dari transaksi PostgreSQL.
      </p>
    </div>
  )
}

function TopProducts({ products }) {
  if (products.length === 0) {
    return (
      <EmptyState message="Belum tersedia data produk terjual dari transaksi PostgreSQL." />
    )
  }

  const highestQty = products[0]?.qty || 1

  return (
    <div className="space-y-4">
      {products.map((product, index) => (
        <div
          key={product.sku}
          className="space-y-2"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-xs font-bold text-primary">
              {index + 1}
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text-primary">
                {product.name}
              </p>

              <p className="mt-1 text-xs text-text-secondary">
                {product.variant}
              </p>

              <p className="mt-1 break-all text-xs text-text-secondary">
                SKU: {product.sku}
              </p>
            </div>

            <span className="shrink-0 text-sm font-bold text-primary">
              {product.qty} unit
            </span>
          </div>

          <div className="ml-11 h-2 overflow-hidden rounded-full bg-background">
            <div
              className="h-full rounded-full bg-primary"
              style={{
                width: `${
                  (product.qty / highestQty) * 100
                }%`,
              }}
            />
          </div>

          <p className="ml-11 text-xs text-text-secondary">
            Nilai transaksi:{' '}
            {formatRupiah(product.total)}
          </p>
        </div>
      ))}

      <p className="border-t border-border pt-4 text-xs leading-relaxed text-text-secondary">
        Peringkat berdasarkan jumlah unit terjual
        per SKU, bukan berdasarkan stok.
      </p>
    </div>
  )
}

function CatalogOverview({ catalog }) {
  if (catalog.skuCount === 0) {
    return (
      <EmptyState message="Backend belum mengembalikan produk katalog." />
    )
  }

  return (
    <div className="space-y-4">
      {catalog.categories.map((category) => {
        const percentage =
          (category.count / catalog.skuCount) * 100

        return (
          <div
            key={category.name}
            className="space-y-2"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-text-primary">
                {category.name}
              </span>

              <span className="text-xs font-semibold text-text-secondary">
                {category.count} SKU
              </span>
            </div>

            <div
              role="meter"
              aria-label={`Proporsi kategori ${category.name}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(percentage)}
              className="h-2 overflow-hidden rounded-full bg-background"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{
                  width: `${percentage}%`,
                }}
              />
            </div>
          </div>
        )
      })}

      <p className="border-t border-border pt-4 text-xs leading-relaxed text-text-secondary">
        Komposisi dihitung dari {catalog.skuCount} SKU
        yang dikembalikan endpoint /api/products.
      </p>
    </div>
  )
}

export default function DashboardPage({
  transactions = [],
  loading = false,
  error = '',
  onRetry,
}) {
  const [products, setProducts] = useState([])
  const [productsLoading, setProductsLoading] =
    useState(true)
  const [productsError, setProductsError] = useState('')
  const [productsReload, setProductsReload] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function loadProducts() {
      setProductsLoading(true)
      setProductsError('')

      try {
        const data = await fetchProducts()

        if (!cancelled) {
          setProducts(data)
        }
      } catch (fetchError) {
        if (!cancelled) {
          setProducts([])
          setProductsError(
            fetchError?.response || fetchError?.isAxiosError
              ? getApiErrorMessage(fetchError)
              : fetchError instanceof Error
                ? fetchError.message
                : 'Gagal memuat katalog produk.'
          )
        }
      } finally {
        if (!cancelled) {
          setProductsLoading(false)
        }
      }
    }

    loadProducts()

    return () => {
      cancelled = true
    }
  }, [productsReload])

  const sales = useMemo(
    () => calculateSales(transactions),
    [transactions]
  )

  const catalog = useMemo(
    () => calculateCatalog(products),
    [products]
  )

  const isLoading = loading || productsLoading
  const displayError = error || productsError

  function retryDashboard() {
    setProductsReload((value) => value + 1)

    if (typeof onRetry === 'function') {
      onRetry()
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      {/* HEADER */}
      <header className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
          <BarChart3 size={15} aria-hidden="true" />
          Dashboard Overview
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Ringkasan Usaha
        </h1>

        <p className="max-w-2xl text-sm leading-relaxed text-text-secondary">
          Pantau transaksi penjualan dan katalog
          Teman Mulut dari backend PostgreSQL.
        </p>
      </header>

      {/* SOURCE NOTICE */}
      <div
        role="status"
        className="flex items-start gap-3 rounded-xl border border-border bg-primary-soft p-4"
      >
        <Database
          size={20}
          className="mt-0.5 shrink-0 text-primary"
          aria-hidden="true"
        />

        <div className="space-y-1">
          <p className="text-sm font-semibold text-primary">
            Sumber data: Express + PostgreSQL
          </p>

          <p className="text-xs leading-relaxed text-primary">
            Transaksi dibaca dari GET /api/transactions.
            Katalog produk dibaca dari GET /api/products.
            Dashboard tidak menggunakan angka
            penjualan buatan atau fallback lokal.
          </p>
        </div>
      </div>

      {/* LOADING AND ERROR */}
      {isLoading ? (
        <div
          role="status"
          className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface p-6 text-center"
        >
          <LoaderCircle
            size={30}
            className="animate-spin text-primary"
            aria-hidden="true"
          />

          <p className="text-sm font-semibold text-text-primary">
            Memuat Dashboard dari PostgreSQL...
          </p>
        </div>
      ) : displayError ? (
        <div
          role="alert"
          className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-surface p-6 text-center"
        >
          <AlertCircle
            size={30}
            className="text-warning"
            aria-hidden="true"
          />

          <div>
            <h2 className="text-base font-bold text-text-primary">
              Dashboard tidak dapat dimuat
            </h2>

            <p className="mt-2 max-w-lg text-sm text-text-secondary">
              {displayError}
            </p>

            <p className="mt-2 text-xs text-text-secondary">
              Data lama tidak ditampilkan saat
              permintaan backend gagal.
            </p>
          </div>

          <button
            type="button"
            onClick={retryDashboard}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary transition hover:bg-primary-hover"
          >
            <RotateCcw size={16} aria-hidden="true" />
            Coba Lagi
          </button>
        </div>
      ) : (
        <>
          {/* METRICS */}
          <section
            aria-label="Metrik Dashboard PostgreSQL"
            className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              title="Total Nilai Transaksi"
              value={formatRupiah(sales.totalSales)}
              description="Akumulasi transaksi yang dikembalikan backend."
              icon={Wallet}
            />

            <MetricCard
              title="Jumlah Transaksi"
              value={String(sales.transactionCount)}
              description="Jumlah transaksi pada database yang terhubung."
              icon={ReceiptText}
            />

            <MetricCard
              title="Produk di Katalog"
              value={String(catalog.skuCount)}
              description="Jumlah SKU dari endpoint produk."
              icon={Package}
            />

            <MetricCard
              title="Kategori Produk"
              value={String(catalog.categoryCount)}
              description="Kategori unik pada katalog PostgreSQL."
              icon={ShoppingBag}
            />
          </section>

          {/* SALES OVERVIEW */}
          <div className="grid gap-4 xl:grid-cols-5">
            <div className="xl:col-span-3">
              <SectionCard
                title="Tren Penjualan"
                description="Nilai transaksi berdasarkan tanggal WIB."
                icon={TrendingUp}
              >
                <DailySales daily={sales.daily} />
              </SectionCard>
            </div>

            <div className="xl:col-span-2">
              <SectionCard
                title="Produk Terlaris"
                description="Lima SKU dengan jumlah unit terjual tertinggi."
                icon={BarChart3}
              >
                <TopProducts
                  products={sales.topProducts}
                />
              </SectionCard>
            </div>
          </div>

          {/* CATALOG OVERVIEW */}
          <div className="grid gap-4 xl:grid-cols-5">
            <div className="xl:col-span-3">
              <SectionCard
                title="Komposisi Katalog"
                description="Distribusi SKU berdasarkan kategori."
                icon={Package}
              >
                <CatalogOverview catalog={catalog} />
              </SectionCard>
            </div>

            <div className="xl:col-span-2">
              <SectionCard
                title="Informasi Harga"
                description="Rentang harga produk pada PostgreSQL."
                icon={Wallet}
              >
                <div className="space-y-4">
                  <div className="rounded-lg bg-background p-4">
                    <p className="text-xs text-text-secondary">
                      Harga terendah
                    </p>

                    <p className="mt-2 text-xl font-bold text-text-primary">
                      {catalog.lowestPrice === null
                        ? '—'
                        : formatRupiah(catalog.lowestPrice)}
                    </p>
                  </div>

                  <div className="rounded-lg bg-background p-4">
                    <p className="text-xs text-text-secondary">
                      Harga tertinggi
                    </p>

                    <p className="mt-2 text-xl font-bold text-text-primary">
                      {catalog.highestPrice === null
                        ? '—'
                        : formatRupiah(catalog.highestPrice)}
                    </p>
                  </div>

                  <p className="text-xs leading-relaxed text-text-secondary">
                    Harga berasal dari respons backend.
                    Perubahan harga produk melalui
                    Dashboard belum didukung.
                  </p>
                </div>
              </SectionCard>
            </div>
          </div>

          {/* DATA LIMITATIONS */}
          <section className="rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <Database size={20} aria-hidden="true" />
              </span>

              <div className="space-y-2">
                <h2 className="text-base font-bold text-text-primary">
                  Sumber data dan batasan
                </h2>

                <p className="text-sm leading-relaxed text-text-secondary">
                  Dashboard dihitung dari transaksi
                  dan produk yang dibaca melalui
                  backend Express. Data tidak
                  digantikan dengan katalog atau
                  transaksi lokal ketika API gagal.
                </p>

                <p className="text-xs leading-relaxed text-text-secondary">
                  Jika backend menggunakan database
                  teman_mulut_pos_test, nilai
                  penjualan mencakup transaksi
                  pengujian dan bukan omzet
                  operasional usaha.
                </p>

                <p className="text-xs leading-relaxed text-text-secondary">
                  Perhitungan laba, retur,
                  dan verifikasi pembayaran QRIS
                  otomatis belum tersedia.
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
