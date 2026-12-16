
import { useMemo } from 'react'
import {
  AlertCircle,
  Banknote,
  BarChart3,
  CalendarDays,
  ChartNoAxesCombined,
  Database,
  Package,
  QrCode,
  ReceiptText,
  ShoppingBag,
  Wallet,
} from 'lucide-react'

import { formatRupiah } from '../utils/formatRupiah'

function getLocalDateKey(value) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'unknown'
  }

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

function formatDateKey(key) {
  if (key === 'unknown') {
    return 'Tanggal tidak tersedia'
  }

  const [year, month, day] = key.split('-').map(Number)

  const date = new Date(year, month - 1, day)

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function calculateAnalytics(transactions) {
  const source = Array.isArray(transactions)
    ? transactions
    : []

  const paymentMap = {
    cash: {
      method: 'cash',
      label: 'Tunai',
      count: 0,
      total: 0,
    },
    qris: {
      method: 'qris',
      label: 'QRIS Manual',
      count: 0,
      total: 0,
    },
  }

  const productMap = new Map()
  const dailyMap = new Map()

  let totalValue = 0
  let totalItems = 0

  source.forEach((transaction) => {
    const amount = Number(transaction.total) || 0
    totalValue += amount

    const method = transaction.payment?.method

    if (paymentMap[method]) {
      paymentMap[method].count += 1
      paymentMap[method].total += amount
    }

    const dateKey = getLocalDateKey(transaction.createdAt)

    const currentDay = dailyMap.get(dateKey) ?? {
      dateKey,
      count: 0,
      total: 0,
    }

    currentDay.count += 1
    currentDay.total += amount

    dailyMap.set(dateKey, currentDay)

    const items = Array.isArray(transaction.items)
      ? transaction.items
      : []

    items.forEach((item) => {
      const qty = Number(item.qty) || 0
      const price = Number(item.price) || 0

      if (qty <= 0) return

      totalItems += qty

      const existing = productMap.get(item.id) ?? {
        id: item.id,
        name: item.name,
        variant: item.variant,
        category: item.category,
        qty: 0,
        total: 0,
      }

      existing.qty += qty
      existing.total += price * qty

      productMap.set(item.id, existing)
    })
  })

  const products = [...productMap.values()].sort(
    (a, b) =>
      b.qty - a.qty ||
      b.total - a.total ||
      a.name.localeCompare(b.name, 'id')
  )

  const daily = [...dailyMap.values()].sort(
    (a, b) => a.dateKey.localeCompare(b.dateKey)
  )

  return {
    transactionCount: source.length,
    totalValue,
    totalItems,
    averageValue: source.length > 0
      ? totalValue / source.length
      : 0,
    payments: [
      paymentMap.cash,
      paymentMap.qris,
    ],
    products,
    daily,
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
    <div className="flex min-h-52 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-background p-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
        <Database size={23} aria-hidden="true" />
      </span>

      <p className="mt-4 max-w-sm text-sm leading-relaxed text-text-secondary">
        {message}
      </p>
    </div>
  )
}

function PaymentOverview({ payments, transactionCount }) {
  if (transactionCount === 0) {
    return (
      <EmptyState message="Selesaikan transaksi simulasi melalui POS untuk melihat distribusi metode pembayaran." />
    )
  }

  return (
    <div className="space-y-5">
      {payments.map((payment) => {
        const percentage =
          (payment.count / transactionCount) * 100

        const Icon = payment.method === 'cash'
          ? Banknote
          : QrCode

        return (
          <div key={payment.method} className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <Icon
                  size={18}
                  className="shrink-0 text-primary"
                  aria-hidden="true"
                />

                <span className="text-sm font-semibold text-text-primary">
                  {payment.label}
                </span>
              </div>

              <span className="text-sm font-bold text-primary">
                {percentage.toFixed(0)}%
              </span>
            </div>

            <div
              role="meter"
              aria-label={`Proporsi transaksi ${payment.label}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(percentage)}
              className="h-3 overflow-hidden rounded-full bg-background"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width]"
                style={{ width: `${percentage}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
              <span>{payment.count} transaksi</span>

              <span className="font-semibold text-text-primary">
                {formatRupiah(payment.total)}
              </span>
            </div>
          </div>
        )
      })}

      <p className="border-t border-border pt-4 text-xs leading-relaxed text-text-secondary">
        Persentase berdasarkan jumlah transaksi
        simulasi, bukan nominal uang.
        QRIS Manual belum diverifikasi
        melalui penyedia pembayaran.
      </p>
    </div>
  )
}

function TopProducts({ products }) {
  if (products.length === 0) {
    return (
      <EmptyState message="Belum ada produk terjual dalam transaksi simulasi sesi ini." />
    )
  }

  const topProducts = products.slice(0, 5)
  const highestQty = topProducts[0]?.qty || 1

  return (
    <div className="space-y-4">
      {topProducts.map((product, index) => {
        const percentage =
          (product.qty / highestQty) * 100

        return (
          <div key={product.id} className="space-y-2">
            <div className="flex items-start gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-xs font-bold text-primary">
                {index + 1}
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-text-primary">
                  {product.name}
                </p>

                <p className="mt-1 text-xs text-text-secondary">
                  {product.variant} · {product.category}
                </p>
              </div>

              <span className="shrink-0 text-sm font-bold text-primary">
                {product.qty} item
              </span>
            </div>

            <div className="ml-11 h-2 overflow-hidden rounded-full bg-background">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${percentage}%` }}
              />
            </div>

            <p className="ml-11 text-xs text-text-secondary">
              Nilai simulasi: {formatRupiah(product.total)}
            </p>
          </div>
        )
      })}

      <p className="border-t border-border pt-4 text-xs leading-relaxed text-text-secondary">
        Peringkat berdasarkan jumlah unit SKU
        pada transaksi simulasi sesi ini.
      </p>
    </div>
  )
}

function DailySales({ daily }) {
  if (daily.length === 0) {
    return (
      <EmptyState message="Belum ada transaksi simulasi untuk ditampilkan dalam ringkasan per tanggal." />
    )
  }

  const highestTotal = Math.max(
    ...daily.map((day) => day.total),
    1
  )

  return (
    <div className="space-y-4">
      {daily.map((day) => {
        const percentage =
          (day.total / highestTotal) * 100

        return (
          <div key={day.dateKey} className="space-y-2">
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
              aria-label={`Nilai transaksi simulasi ${formatDateKey(day.dateKey)}`}
              aria-valuemin={0}
              aria-valuemax={highestTotal}
              aria-valuenow={day.total}
              className="h-3 overflow-hidden rounded-full bg-background"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${percentage}%` }}
              />
            </div>

            <p className="text-xs text-text-secondary">
              {day.count} transaksi simulasi
            </p>
          </div>
        )
      })}

      <p className="border-t border-border pt-4 text-xs leading-relaxed text-text-secondary">
        Ringkasan dikelompokkan berdasarkan
        tanggal lokal browser. Data hanya
        mencakup transaksi pada sesi halaman ini.
      </p>
    </div>
  )
}

export default function AnalyticsPage({
  transactions = [],
}) {
  const analytics = useMemo(
    () => calculateAnalytics(transactions),
    [transactions]
  )

  const hasTransactions =
    analytics.transactionCount > 0

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      {/* HEADER */}
      <header className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
          <ChartNoAxesCombined
            size={15}
            aria-hidden="true"
          />
          Analytics Overview
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Analitik Penjualan
        </h1>

        <p className="max-w-2xl text-sm leading-relaxed text-text-secondary">
          Analisis transaksi simulasi yang
          dilakukan selama aplikasi terbuka.
        </p>
      </header>

      {/* SOURCE NOTICE */}
      <div
        role="status"
        className="flex items-start gap-3 rounded-xl border border-border bg-primary-soft p-4"
      >
        <AlertCircle
          size={20}
          className="mt-0.5 shrink-0 text-primary"
          aria-hidden="true"
        />

        <div className="space-y-1">
          <p className="text-sm font-semibold text-primary">
            Analitik simulasi — bukan laporan penjualan resmi
          </p>

          <p className="text-xs leading-relaxed text-primary">
            Semua metrik dihitung dari riwayat
            sementara di React. Data tidak
            disimpan ke database dan akan hilang
            setelah browser di-refresh.
          </p>
        </div>
      </div>

      {/* SUMMARY METRICS */}
      <section
        aria-label="Metrik analitik sesi"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          title="Nilai Transaksi Simulasi"
          value={
            hasTransactions
              ? formatRupiah(analytics.totalValue)
              : '—'
          }
          description="Bukan omzet usaha aktual."
          icon={Wallet}
        />

        <MetricCard
          title="Jumlah Transaksi"
          value={String(analytics.transactionCount)}
          description="Transaksi selama sesi halaman."
          icon={ReceiptText}
        />

        <MetricCard
          title="Rata-rata Transaksi"
          value={
            hasTransactions
              ? formatRupiah(
                  Math.round(analytics.averageValue)
                )
              : '—'
          }
          description="Rata-rata nominal per transaksi simulasi."
          icon={BarChart3}
        />

        <MetricCard
          title="Total Item Terjual"
          value={
            hasTransactions
              ? String(analytics.totalItems)
              : '—'
          }
          description="Jumlah unit pada transaksi simulasi."
          icon={ShoppingBag}
        />
      </section>

      {/* PAYMENT & PRODUCT ANALYTICS */}
      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard
          title="Metode Pembayaran"
          description="Distribusi transaksi menurut metode pembayaran."
          icon={Banknote}
        >
          <PaymentOverview
            payments={analytics.payments}
            transactionCount={analytics.transactionCount}
          />
        </SectionCard>

        <SectionCard
          title="Produk Paling Banyak Terjual"
          description="Lima SKU dengan kuantitas tertinggi selama sesi."
          icon={Package}
        >
          <TopProducts products={analytics.products} />
        </SectionCard>
      </div>

      {/* DAILY ANALYTICS */}
      <SectionCard
        title="Nilai Transaksi per Tanggal"
        description="Perbandingan nilai transaksi simulasi berdasarkan tanggal konfirmasi."
        icon={CalendarDays}
      >
        <DailySales daily={analytics.daily} />
      </SectionCard>

      {/* INTEGRATION NOTICE */}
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
              Analitik ini menggunakan snapshot
              transaksi dari POS dalam memori aplikasi.
              Belum tersedia sinkronisasi backend,
              laporan lintas perangkat, perhitungan
              laba, maupun penyimpanan permanen.
            </p>

            <p className="text-xs text-text-secondary">
              Dashboard Overview Batch 06A tetap
              menggunakan data katalog lokal dan
              belum menampilkan omzet aktual.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
