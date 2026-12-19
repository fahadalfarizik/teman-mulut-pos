
import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CalendarDays,
  Clock3,
  Database,
  ListFilter,
  LoaderCircle,
  QrCode,
  ReceiptText,
  RotateCcw,
  Search,
  ShoppingBag,
  Wallet,
} from 'lucide-react'

import { formatRupiah } from '../utils/formatRupiah'

function formatTransactionDate(value) {
  if (!value) return 'Waktu tidak tersedia'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Waktu tidak valid'
  }

  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(date)
}

function transactionDateKey(value) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)

  const part = (type) =>
    parts.find((item) => item.type === type)?.value ?? ''

  return [
    part('year'),
    part('month'),
    part('day'),
  ].join('-')
}

function getItemCount(items) {
  if (!Array.isArray(items)) return 0

  return items.reduce(
    (sum, item) => sum + (Number(item.qty) || 0),
    0
  )
}

function PaymentBadge({ method }) {
  const isCash = method === 'cash'

  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary-soft px-2.5 py-1.5 text-xs font-semibold text-primary">
      {isCash ? (
        <Banknote size={15} aria-hidden="true" />
      ) : (
        <QrCode size={15} aria-hidden="true" />
      )}

      {isCash ? 'Tunai' : 'QRIS Manual'}
    </span>
  )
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

      <p className="mt-4 text-2xl font-bold text-text-primary sm:text-3xl">
        {value}
      </p>

      <p className="mt-2 text-xs leading-relaxed text-text-secondary">
        {description}
      </p>
    </article>
  )
}

function TransactionCard({ transaction, onView }) {
  const items = Array.isArray(transaction.items)
    ? transaction.items
    : []

  return (
    <article className="rounded-lg border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-all text-sm font-bold text-text-primary">
            {transaction.id}
          </p>

          <p className="mt-1 flex items-center gap-1.5 text-xs text-text-secondary">
            <Clock3 size={14} aria-hidden="true" />
            {formatTransactionDate(transaction.createdAt)}
          </p>
        </div>

        <PaymentBadge
          method={transaction.payment?.method}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-4">
        <div>
          <p className="text-xs text-text-secondary">
            {getItemCount(items)} item
          </p>

          <p className="mt-1 text-xs text-text-secondary">
            {items.length} jenis produk
          </p>
        </div>

        <div className="text-right">
          <p className="text-xs text-text-secondary">
            Total transaksi
          </p>

          <p className="mt-1 text-lg font-bold text-primary">
            {formatRupiah(transaction.total)}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onView}
        className="mt-4 flex min-h-11 w-full items-center justify-center rounded-lg border border-primary px-4 text-sm font-semibold text-primary transition hover:bg-primary-soft"
      >
        Lihat Detail
      </button>
    </article>
  )
}

function TransactionDetail({ transaction, onBack }) {
  const items = Array.isArray(transaction.items)
    ? transaction.items
    : []

  const isCash = transaction.payment?.method === 'cash'

  return (
    <section
      aria-label="Detail transaksi PostgreSQL"
      className="space-y-5"
    >
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-primary hover:bg-primary-soft"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        Kembali ke Riwayat
      </button>

      <div className="rounded-xl border border-border bg-surface p-4 shadow-card sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-text-primary">
              Detail Transaksi
            </h2>

            <p className="mt-2 break-all font-mono text-xs text-text-secondary">
              {transaction.id}
            </p>
          </div>

          <PaymentBadge
            method={transaction.payment?.method}
          />
        </div>

        <div className="mt-5 rounded-lg bg-primary-soft p-3">
          <p className="text-xs font-semibold text-primary">
            TRANSAKSI TERCATAT DI POSTGRESQL
          </p>

          <p className="mt-1 text-xs leading-relaxed text-primary">
            ID, waktu, rincian produk, total, dan status
            pembayaran berasal dari backend.
            Halaman ini bukan bukti penyelesaian
            pembayaran dari bank atau penyedia QRIS.
          </p>
        </div>

        <dl className="mt-5 grid gap-4 border-b border-border pb-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-text-secondary">
              Waktu transaksi
            </dt>

            <dd className="mt-1 text-sm font-semibold text-text-primary">
              {formatTransactionDate(transaction.createdAt)}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-text-secondary">
              Jumlah item
            </dt>

            <dd className="mt-1 text-sm font-semibold text-text-primary">
              {getItemCount(items)} item
            </dd>
          </div>

          <div>
            <dt className="text-xs text-text-secondary">
              Status di sistem
            </dt>

            <dd className="mt-1 text-sm font-semibold text-text-primary">
              {transaction.payment?.status || 'Tidak tersedia'}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-text-secondary">
              Kanal transaksi
            </dt>

            <dd className="mt-1 text-sm font-semibold text-text-primary">
              {transaction.channel === 'offline'
                ? 'Offline / Kasir'
                : transaction.channel || 'Tidak tersedia'}
            </dd>
          </div>
        </dl>

        <h3 className="mt-5 text-base font-bold text-text-primary">
          Rincian Pesanan
        </h3>

        <ul className="mt-2 divide-y divide-border">
          {items.map((item) => (
            <li
              key={item.sku || item.id}
              className="flex flex-wrap items-start justify-between gap-3 py-4"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-text-primary">
                  {item.name}
                </p>

                <p className="mt-1 text-xs text-text-secondary">
                  {item.variant}
                </p>

                <p className="mt-1 text-xs text-text-secondary">
                  {item.qty} × {formatRupiah(item.price)}
                </p>

                <p className="mt-1 text-xs text-text-secondary">
                  SKU: {item.sku || item.id}
                </p>
              </div>

              <span className="text-sm font-bold text-primary">
                {formatRupiah(
                  item.subtotal ?? item.price * item.qty
                )}
              </span>
            </li>
          ))}
        </ul>

        <div className="space-y-3 border-t border-border pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-semibold text-text-primary">
              Total Tagihan
            </span>

            <span className="text-xl font-bold text-primary">
              {formatRupiah(transaction.total)}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-text-secondary">
            {isCash
              ? 'Nominal uang diterima dan kembalian belum disimpan oleh backend, sehingga tidak ditampilkan dalam riwayat.'
              : 'Status QRIS tercatat berdasarkan konfirmasi manual kasir. Belum ada verifikasi otomatis dari penyedia pembayaran.'}
          </p>
        </div>
      </div>
    </section>
  )
}

export default function TransactionHistoryPage({
  transactions = [],
  loading = false,
  error = '',
  onRetry,
}) {
  const [query, setQuery] = useState('')
  const [paymentFilter, setPaymentFilter] =
    useState('all')
  const [dateFilter, setDateFilter] = useState('')
  const [sort, setSort] = useState('newest')
  const [selectedTransactionId, setSelectedTransactionId] =
    useState(null)

  const validTransactions = useMemo(
    () =>
      Array.isArray(transactions)
        ? transactions
        : [],
    [transactions]
  )

  const filteredTransactions = useMemo(() => {
    const keyword = query.trim().toLowerCase()

    return validTransactions
      .filter((transaction) => {
        const matchedSearch = String(
          transaction.id ?? ''
        ).toLowerCase().includes(keyword)

        const matchedPayment =
          paymentFilter === 'all' ||
          transaction.payment?.method === paymentFilter

        const matchedDate =
          !dateFilter ||
          transactionDateKey(transaction.createdAt) ===
            dateFilter

        return (
          matchedSearch &&
          matchedPayment &&
          matchedDate
        )
      })
      .sort((a, b) => {
        const timeA =
          new Date(a.createdAt).getTime() || 0

        const timeB =
          new Date(b.createdAt).getTime() || 0

        return sort === 'oldest'
          ? timeA - timeB
          : timeB - timeA
      })
  }, [
    validTransactions,
    query,
    paymentFilter,
    dateFilter,
    sort,
  ])

  const selectedTransaction =
    validTransactions.find(
      (transaction) =>
        transaction.id === selectedTransactionId
    ) ?? null

  const hasTransactions = validTransactions.length > 0

  const hasActiveFilters =
    query.trim() !== '' ||
    paymentFilter !== 'all' ||
    dateFilter !== ''

  const totalSales = validTransactions.reduce(
    (sum, transaction) =>
      sum + (Number(transaction.total) || 0),
    0
  )

  function resetFilters() {
    setQuery('')
    setPaymentFilter('all')
    setDateFilter('')
    setSort('newest')
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <header className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
          <ReceiptText size={15} aria-hidden="true" />
          Transaction History
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Riwayat Transaksi
        </h1>

        <p className="max-w-2xl text-sm leading-relaxed text-text-secondary">
          Lihat dan telusuri transaksi yang telah
          tersimpan di database PostgreSQL.
        </p>
      </header>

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
            Sumber data: PostgreSQL
          </p>

          <p className="text-xs leading-relaxed text-primary">
            Riwayat dimuat dari backend Express.
            Transaksi tetap tercatat setelah browser
            di-refresh, selama database tersedia.
          </p>
        </div>
      </div>

      {loading ? (
        <div
          role="status"
          className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-border bg-surface p-6 text-center"
        >
          <LoaderCircle
            size={28}
            className="animate-spin text-primary"
            aria-hidden="true"
          />

          <p className="text-sm font-medium text-text-primary">
            Memuat riwayat dari PostgreSQL...
          </p>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-surface p-6 text-center"
        >
          <AlertCircle
            size={30}
            className="text-warning"
            aria-hidden="true"
          />

          <div>
            <h2 className="text-base font-bold text-text-primary">
              Riwayat tidak dapat dimuat
            </h2>

            <p className="mt-2 max-w-lg text-sm text-text-secondary">
              {error}
            </p>

            <p className="mt-2 text-xs text-text-secondary">
              Data tidak diganti dengan transaksi simulasi.
            </p>
          </div>

          <button
            type="button"
            onClick={onRetry}
            disabled={typeof onRetry !== 'function'}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50"
          >
            <RotateCcw size={16} aria-hidden="true" />
            Coba Lagi
          </button>
        </div>
      ) : (
        <>
          <section
            aria-label="Ringkasan transaksi PostgreSQL"
            className="grid gap-3 sm:grid-cols-2"
          >
            <MetricCard
              title="Total Transaksi"
              value={String(validTransactions.length)}
              description="Jumlah transaksi yang dikembalikan oleh backend."
              icon={ReceiptText}
            />

            <MetricCard
              title="Total Nilai Transaksi"
              value={
                hasTransactions
                  ? formatRupiah(totalSales)
                  : '—'
              }
              description="Akumulasi nilai transaksi dalam data API, bukan verifikasi settlement pembayaran."
              icon={Wallet}
            />
          </section>

          {selectedTransaction ? (
            <TransactionDetail
              transaction={selectedTransaction}
              onBack={() =>
                setSelectedTransactionId(null)
              }
            />
          ) : (
            <section className="min-w-0 rounded-xl border border-border bg-surface p-4 shadow-card sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-text-primary">
                    Daftar Transaksi
                  </h2>

                  <p
                    aria-live="polite"
                    className="mt-1 text-xs text-text-secondary"
                  >
                    Menampilkan {filteredTransactions.length} dari{' '}
                    {validTransactions.length} transaksi
                  </p>
                </div>

                <span className="inline-flex items-center gap-2 rounded-lg bg-background px-3 py-2 text-xs text-text-secondary">
                  <Database size={16} aria-hidden="true" />
                  Data PostgreSQL
                </span>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="history-search"
                    className="text-xs font-semibold text-text-primary"
                  >
                    Cari ID transaksi
                  </label>

                  <div className="relative">
                    <Search
                      size={17}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
                      aria-hidden="true"
                    />

                    <input
                      id="history-search"
                      type="search"
                      value={query}
                      onChange={(event) =>
                        setQuery(event.target.value)
                      }
                      placeholder="Contoh: TRX-00004"
                      className="min-h-12 w-full rounded-lg border border-border bg-surface py-2 pl-10 pr-3 text-sm focus:border-primary focus:outline-2 focus:outline-offset-2 focus:outline-primary"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="history-payment"
                    className="text-xs font-semibold text-text-primary"
                  >
                    Metode pembayaran
                  </label>

                  <select
                    id="history-payment"
                    value={paymentFilter}
                    onChange={(event) =>
                      setPaymentFilter(event.target.value)
                    }
                    className="min-h-12 w-full rounded-lg border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-2 focus:outline-offset-2 focus:outline-primary"
                  >
                    <option value="all">Semua metode</option>
                    <option value="cash">Tunai</option>
                    <option value="qris">QRIS Manual</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="history-date"
                    className="flex items-center gap-1.5 text-xs font-semibold text-text-primary"
                  >
                    <CalendarDays size={14} aria-hidden="true" />
                    Tanggal transaksi
                  </label>

                  <input
                    id="history-date"
                    type="date"
                    value={dateFilter}
                    onChange={(event) =>
                      setDateFilter(event.target.value)
                    }
                    className="min-h-12 w-full rounded-lg border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-2 focus:outline-offset-2 focus:outline-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="history-sort"
                    className="flex items-center gap-1.5 text-xs font-semibold text-text-primary"
                  >
                    <ListFilter size={14} aria-hidden="true" />
                    Urutkan
                  </label>

                  <select
                    id="history-sort"
                    value={sort}
                    onChange={(event) =>
                      setSort(event.target.value)
                    }
                    className="min-h-12 w-full rounded-lg border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-2 focus:outline-offset-2 focus:outline-primary"
                  >
                    <option value="newest">Terbaru dahulu</option>
                    <option value="oldest">Terlama dahulu</option>
                  </select>
                </div>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold text-primary hover:bg-primary-soft"
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  Reset filter
                </button>
              )}

              {filteredTransactions.length === 0 ? (
                <div className="mt-5 flex min-h-72 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background px-5 py-8 text-center">
                  <span className="flex size-16 items-center justify-center rounded-full bg-primary-soft text-primary">
                    {hasTransactions ? (
                      <Search size={29} aria-hidden="true" />
                    ) : (
                      <ShoppingBag size={29} aria-hidden="true" />
                    )}
                  </span>

                  <h3 className="mt-4 text-base font-bold text-text-primary">
                    {hasTransactions
                      ? 'Transaksi tidak ditemukan'
                      : 'Belum ada transaksi'}
                  </h3>

                  <p className="mt-2 max-w-md text-sm leading-relaxed text-text-secondary">
                    {hasTransactions
                      ? 'Tidak ada transaksi yang cocok dengan filter saat ini.'
                      : 'Backend belum mengembalikan transaksi tersimpan.'}
                  </p>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-5 min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover"
                    >
                      Reset Pencarian
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-5 grid gap-3 lg:grid-cols-2">
                  {filteredTransactions.map((transaction) => (
                    <TransactionCard
                      key={transaction.id}
                      transaction={transaction}
                      onView={() =>
                        setSelectedTransactionId(transaction.id)
                      }
                    />
                  ))}
                </div>
              )}

              <p className="mt-5 border-t border-border pt-4 text-xs leading-relaxed text-text-secondary">
                Sumber: GET /api/transactions.
                Status QRIS belum diverifikasi secara
                otomatis oleh penyedia pembayaran.
              </p>
            </section>
          )}
        </>
      )}
    </div>
  )
}
