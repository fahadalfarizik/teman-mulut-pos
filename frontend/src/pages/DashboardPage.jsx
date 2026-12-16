
import {
  ArrowUpRight,
  BarChart3,
  Database,
  Package,
  ReceiptText,
  ShoppingBag,
  TrendingUp,
  Wallet,
  AlertCircle,
} from 'lucide-react'

import {
  PRODUCTS,
  PRODUCT_CATEGORIES,
} from '../data/products'

import { formatRupiah } from '../utils/formatRupiah'

const categoryColors = {
  Dimsum: 'bg-primary-soft text-primary',
  Pangsit: 'bg-info-soft text-info',
  Mochi: 'bg-success-soft text-success',
  Tiramisu: 'bg-warning-soft text-warning',
}

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  unavailable = false,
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

      <p className="mt-4 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
        {value}
      </p>

      <div className="mt-2 flex items-start gap-1.5">
        {unavailable && (
          <AlertCircle
            size={14}
            className="mt-0.5 shrink-0 text-warning"
            aria-hidden="true"
          />
        )}

        <p className="text-xs leading-relaxed text-text-secondary">
          {description}
        </p>
      </div>
    </article>
  )
}

function EmptyAnalytics({
  icon: Icon,
  title,
  description,
}) {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-background px-5 py-8 text-center">
      <span className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
        <Icon size={24} aria-hidden="true" />
      </span>

      <h3 className="mt-4 text-sm font-semibold text-text-primary">
        {title}
      </h3>

      <p className="mt-2 max-w-sm text-xs leading-relaxed text-text-secondary">
        {description}
      </p>
    </div>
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

export default function DashboardPage() {
  const categories = PRODUCT_CATEGORIES.filter(
    (category) => category !== 'Semua'
  )

  const prices = PRODUCTS.map((product) => product.price)

  const lowestPrice = prices.length
    ? Math.min(...prices)
    : null

  const highestPrice = prices.length
    ? Math.max(...prices)
    : null

  const categorySummary = categories.map((category) => ({
    name: category,
    count: PRODUCTS.filter(
      (product) => product.category === category
    ).length,
  }))

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      {/* PAGE HEADER */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
            <BarChart3 size={14} aria-hidden="true" />
            Dashboard Overview
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            Ringkasan Usaha
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-text-secondary">
            Pantau informasi katalog Teman Mulut dan
            lihat kesiapan integrasi laporan penjualan.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-text-secondary">
          <Database size={16} aria-hidden="true" />
          Data katalog lokal
        </div>
      </header>

      {/* DATA SOURCE NOTICE */}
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
            Dashboard belum terhubung ke database transaksi
          </p>

          <p className="text-xs leading-relaxed text-primary">
            Ringkasan produk menggunakan katalog lokal.
            Omzet, jumlah transaksi, tren penjualan, dan
            produk terlaris belum dapat ditampilkan sebagai
            data aktual. Transaksi simulasi pada POS belum
            tersimpan secara permanen.
          </p>
        </div>
      </div>

      {/* METRICS */}
      <section
        aria-label="Ringkasan metrik usaha"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          title="Total Penjualan"
          value="—"
          description="Menunggu integrasi database transaksi."
          icon={Wallet}
          unavailable
        />

        <MetricCard
          title="Jumlah Transaksi"
          value="—"
          description="Belum tersedia data transaksi tersimpan."
          icon={ReceiptText}
          unavailable
        />

        <MetricCard
          title="Produk di Katalog"
          value={String(PRODUCTS.length)}
          description="Jumlah SKU pada katalog lokal."
          icon={Package}
        />

        <MetricCard
          title="Kategori Produk"
          value={String(categories.length)}
          description="Kategori aktif dalam data katalog lokal."
          icon={ShoppingBag}
        />
      </section>

      {/* ANALYTICS SECTIONS */}
      <div className="grid gap-4 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <SectionCard
            title="Tren Penjualan"
            description="Grafik penjualan akan tersedia setelah transaksi tersinkronisasi."
            icon={TrendingUp}
          >
            <EmptyAnalytics
              icon={BarChart3}
              title="Belum ada data untuk grafik"
              description="Dashboard tidak menggunakan angka penjualan buatan. Grafik akan ditambahkan ketika data transaksi dari backend tersedia."
            />
          </SectionCard>
        </div>

        <div className="xl:col-span-2">
          <SectionCard
            title="Produk Terlaris"
            description="Peringkat berdasarkan produk yang benar-benar terjual."
            icon={ArrowUpRight}
          >
            <EmptyAnalytics
              icon={ShoppingBag}
              title="Peringkat belum tersedia"
              description="Data penjualan per produk diperlukan sebelum produk terlaris dapat dihitung."
            />
          </SectionCard>
        </div>
      </div>

      {/* CATALOG OVERVIEW */}
      <div className="grid gap-4 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <SectionCard
            title="Komposisi Katalog"
            description="Distribusi SKU berdasarkan kategori produk."
            icon={Package}
          >
            <div className="space-y-4">
              {categorySummary.map((category) => {
                const percentage = PRODUCTS.length
                  ? (category.count / PRODUCTS.length) * 100
                  : 0

                return (
                  <div key={category.name} className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ${
                        categoryColors[category.name] ??
                        'bg-background text-text-secondary'
                      }`}>
                        {category.name}
                      </span>

                      <span className="text-xs font-semibold text-text-primary">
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
            </div>

            <p className="mt-5 border-t border-border pt-4 text-xs text-text-secondary">
              Dihitung dari {PRODUCTS.length} SKU katalog,
              bukan dari volume penjualan.
            </p>
          </SectionCard>
        </div>

        <div className="xl:col-span-2">
          <SectionCard
            title="Informasi Harga"
            description="Rentang harga dari katalog produk aktif."
            icon={Wallet}
          >
            <div className="space-y-4">
              <div className="rounded-lg bg-background p-4">
                <p className="text-xs text-text-secondary">
                  Harga terendah
                </p>

                <p className="mt-2 text-xl font-bold text-text-primary">
                  {lowestPrice === null
                    ? '—'
                    : formatRupiah(lowestPrice)}
                </p>
              </div>

              <div className="rounded-lg bg-background p-4">
                <p className="text-xs text-text-secondary">
                  Harga tertinggi
                </p>

                <p className="mt-2 text-xl font-bold text-text-primary">
                  {highestPrice === null
                    ? '—'
                    : formatRupiah(highestPrice)}
                </p>
              </div>

              <p className="text-xs leading-relaxed text-text-secondary">
                Harga berasal dari file katalog lokal.
                Perubahan harga melalui manajemen produk
                belum terhubung ke database.
              </p>
            </div>
          </SectionCard>
        </div>
      </div>

      {/* NEXT INTEGRATION */}
      <section className="rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <Database size={20} aria-hidden="true" />
          </span>

          <div className="space-y-2">
            <h2 className="text-base font-bold text-text-primary">
              Integrasi data berikutnya
            </h2>

            <p className="text-sm leading-relaxed text-text-secondary">
              Setelah backend transaksi tersedia,
              Dashboard dapat menampilkan omzet,
              jumlah transaksi, tren penjualan,
              serta produk terlaris berdasarkan
              data tersimpan.
            </p>

            <p className="text-xs text-text-secondary">
              Saat ini halaman hanya membaca katalog
              lokal dan tidak mengirim permintaan API.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
