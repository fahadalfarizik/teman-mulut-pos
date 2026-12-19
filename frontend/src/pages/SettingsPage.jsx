
import { useState } from 'react'
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Database,
  Eye,
  EyeOff,
  Info,
  Monitor,
  ReceiptText,
  Settings2,
  ShieldCheck,
  Sparkles,
  ShoppingCart,
  WifiOff,
} from 'lucide-react'

import { formatRupiah } from '../utils/formatRupiah'

function StatusRow({
  icon: Icon,
  title,
  description,
  status,
  positive = false,
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border py-4 last:border-b-0">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Icon size={20} aria-hidden="true" />
        </span>

        <div className="min-w-0">
          <p className="text-sm font-semibold text-text-primary">
            {title}
          </p>

          <p className="mt-1 text-xs leading-relaxed text-text-secondary">
            {description}
          </p>
        </div>
      </div>

      <span
        className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-semibold ${
          positive
            ? 'bg-success-soft text-success'
            : 'bg-background text-text-secondary'
        }`}
      >
        {status}
      </span>
    </div>
  )
}

export default function SettingsPage({
  transactions = [],
  onNavigate,
}) {
  const [showAmounts, setShowAmounts] = useState(true)

  const totalTransactions = transactions.length

  const totalRevenue = transactions.reduce(
    (sum, transaction) =>
      sum + (
        Number.isSafeInteger(transaction.total)
          ? transaction.total
          : 0
      ),
    0
  )

  const totalItems = transactions.reduce(
    (sum, transaction) =>
      sum + transaction.items.reduce(
        (itemSum, item) => itemSum + item.qty,
        0
      ),
    0
  )

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      {/* HEADER */}
      <header className="space-y-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
          <Settings2 size={15} aria-hidden="true" />
          Pengaturan
        </span>

        <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Pengaturan Aplikasi
        </h1>

        <p className="max-w-2xl text-sm leading-relaxed text-text-secondary">
          Lihat informasi aplikasi, status fitur,
          dan ringkasan sesi penggunaan Teman Mulut POS.
        </p>
      </header>

      {/* INFO APLIKASI */}
      <section
        aria-labelledby="settings-app-title"
        className="rounded-xl border border-border bg-surface p-5 shadow-card sm:p-6"
      >
        <div className="flex items-start gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <ShoppingCart size={27} aria-hidden="true" />
          </span>

          <div className="min-w-0">
            <h2
              id="settings-app-title"
              className="text-lg font-bold text-text-primary"
            >
              Teman Mulut POS
            </h2>

            <p className="mt-1 text-sm text-text-secondary">
              Sistem kasir dan asisten pemesanan
              untuk demonstrasi capstone.
            </p>

            <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
              <Activity size={14} aria-hidden="true" />
              POS + Backend
            </span>
          </div>
        </div>

        <div className="mt-5 grid gap-3 border-t border-border pt-5 sm:grid-cols-2">
          <div className="rounded-lg bg-background p-4">
            <p className="text-xs text-text-secondary">
              Tema aktif
            </p>

            <div className="mt-2 flex items-center gap-2">
              <span className="size-5 rounded-full bg-primary" />

              <p className="text-sm font-semibold text-text-primary">
                Deep Petrol
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-background p-4">
            <p className="text-xs text-text-secondary">
              Mode penggunaan
            </p>

            <p className="mt-2 text-sm font-semibold text-text-primary">
              Pengembangan lokal
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* PREFERENSI SESI */}
        <section
          aria-labelledby="settings-preferences-title"
          className="rounded-xl border border-border bg-surface p-5 shadow-card sm:p-6"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Monitor size={20} aria-hidden="true" />
            </span>

            <div>
              <h2
                id="settings-preferences-title"
                className="text-base font-bold text-text-primary"
              >
                Preferensi Tampilan
              </h2>

              <p className="mt-1 text-xs text-text-secondary">
                Berlaku pada halaman Pengaturan ini.
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-start justify-between gap-4 rounded-lg border border-border p-4">
            <div className="flex min-w-0 items-start gap-3">
              {showAmounts ? (
                <Eye
                  size={20}
                  className="mt-0.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
              ) : (
                <EyeOff
                  size={20}
                  className="mt-0.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
              )}

              <div>
                <label
                  htmlFor="settings-show-amounts"
                  className="cursor-pointer text-sm font-semibold text-text-primary"
                >
                  Tampilkan nominal sesi
                </label>

                <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                  Tampilkan atau sembunyikan total
                  nominal pada ringkasan di bawah.
                </p>
              </div>
            </div>

            <input
              id="settings-show-amounts"
              type="checkbox"
              checked={showAmounts}
              onChange={(event) =>
                setShowAmounts(event.target.checked)
              }
              className="mt-1 size-5 shrink-0 cursor-pointer accent-primary"
            />
          </div>

          <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-text-secondary">
            <Info
              size={16}
              className="shrink-0"
              aria-hidden="true"
            />
            Preferensi ini tidak mengubah
            nominal transaksi, checkout, atau analitik.
            Nilainya tidak disimpan secara permanen.
          </p>
        </section>

        {/* RINGKASAN SESI */}
        <section
          aria-labelledby="settings-session-title"
          className="rounded-xl border border-border bg-surface p-5 shadow-card sm:p-6"
        >
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <ReceiptText size={20} aria-hidden="true" />
            </span>

            <div>
              <h2
                id="settings-session-title"
                className="text-base font-bold text-text-primary"
              >
                Ringkasan Sesi
              </h2>

              <p className="mt-1 text-xs text-text-secondary">
                Berdasarkan transaksi pada sesi aplikasi ini.
              </p>
            </div>
          </div>

          <dl className="mt-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-sm text-text-secondary">
                Transaksi selesai
              </dt>

              <dd className="font-bold tabular-nums text-text-primary">
                {totalTransactions}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3">
              <dt className="text-sm text-text-secondary">
                Item terjual
              </dt>

              <dd className="font-bold tabular-nums text-text-primary">
                {totalItems}
              </dd>
            </div>

            <div className="border-t border-border pt-4">
              <dt className="text-sm text-text-secondary">
                Total transaksi sesi ini
              </dt>

              <dd
                aria-live="polite"
                className="mt-2 text-2xl font-bold tabular-nums text-primary"
              >
                {showAmounts
                  ? formatRupiah(totalRevenue)
                  : '••••••'}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
          >
            Lihat Riwayat Transaksi
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </section>
      </div>

      {/* STATUS INTEGRASI */}
      <section
        aria-labelledby="settings-status-title"
        className="rounded-xl border border-border bg-surface p-5 shadow-card sm:p-6"
      >
        <h2
          id="settings-status-title"
          className="text-lg font-bold text-text-primary"
        >
          Status Fitur dan Integrasi
        </h2>

        <p className="mt-2 text-xs leading-relaxed text-text-secondary">
          Status berikut menjelaskan implementasi
          frontend saat ini, bukan hasil pemeriksaan
          koneksi server secara langsung.
        </p>

        <div className="mt-3">
          <StatusRow
            icon={CheckCircle2}
            title="Kasir POS"
            description="Katalog backend, keranjang, dan checkout tersedia."
            status="Tersedia"
            positive
          />

          <StatusRow
            icon={Sparkles}
            title="Teman AI"
            description="Routing intent, ekstraksi, rekomendasi dan Tanya Menu melalui Express."
            status="API AI"
          />

          <StatusRow
            icon={Clock3}
            title="Riwayat Transaksi"
            description="Riwayat transaksi dimuat dari PostgreSQL. Ringkasan sesi dihitung secara lokal."
            status="Terintegrasi"
          />

          <StatusRow
            icon={Database}
            title="Backend Express"
            description="Frontend menggunakan API produk dan transaksi Express.js."
            status="Terintegrasi"
          />

          <StatusRow
            icon={WifiOff}
            title="FastAPI AI"
            description="Express meneruskan permintaan ke layanan FastAPI tim AI; ketersediaan bergantung pada server."
            status="Perlu cek koneksi"
          />

          <StatusRow
            icon={ShieldCheck}
            title="Pembayaran"
            description="Transaksi tunai dan QRIS dicatat ke backend. QRIS memerlukan konfirmasi manual."
            status="Konfirmasi manual"
          />
        </div>
      </section>

      {/* AKSI CEPAT */}
      <section
        aria-labelledby="settings-actions-title"
        className="rounded-xl border border-border bg-surface p-5 shadow-card sm:p-6"
      >
        <h2
          id="settings-actions-title"
          className="text-lg font-bold text-text-primary"
        >
          Akses Cepat
        </h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onNavigate('pos')}
            className="flex min-h-12 items-center justify-between gap-3 rounded-lg border border-border p-4 text-left text-sm font-semibold text-text-primary transition hover:border-primary hover:bg-primary-soft"
          >
            <span className="flex items-center gap-3">
              <ShoppingCart size={19} className="text-primary" />
              Buka Kasir POS
            </span>

            <ArrowRight size={17} className="text-primary" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('ai')}
            className="flex min-h-12 items-center justify-between gap-3 rounded-lg border border-border p-4 text-left text-sm font-semibold text-text-primary transition hover:border-primary hover:bg-primary-soft"
          >
            <span className="flex items-center gap-3">
              <Sparkles size={19} className="text-primary" />
              Buka Teman AI
            </span>

            <ArrowRight size={17} className="text-primary" />
          </button>
        </div>
      </section>

      <p className="text-center text-xs leading-relaxed text-text-secondary">
        Teman Mulut POS — Capstone Demo.
        Data sementara akan hilang ketika aplikasi
        dimuat ulang.
      </p>
    </div>
  )
}
