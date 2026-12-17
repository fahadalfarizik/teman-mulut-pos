
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Info,
  QrCode,
  ReceiptText,
  ShoppingCart,
} from 'lucide-react'

import { formatRupiah } from '../utils/formatRupiah'

export default function TransactionSuccessPage({
  transaction,
  onNewSale,
}) {
  const {
    id,
    createdAt,
    items,
    payment,
    total,
    channel,
    noteNotSaved,
    priceChanged,
  } = transaction

  const isCash = payment.method === 'cash'
  const isPaid = payment.status === 'paid'

  const totalItems = items.reduce(
    (sum, item) => sum + item.qty,
    0
  )

  const parsedDate = new Date(createdAt)

  const formattedDate = Number.isNaN(
    parsedDate.getTime()
  )
    ? 'Waktu tidak tersedia'
    : new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'long',
        timeStyle: 'short',
        timeZone: 'Asia/Jakarta',
      }).format(parsedDate)

  // Nominal ini berasal dari input kasir di browser,
  // bukan dari kolom transaksi PostgreSQL.
  const cashReceived =
    isCash &&
    Number.isSafeInteger(payment.cashReceived)
      ? payment.cashReceived
      : null

  const difference =
    cashReceived === null
      ? null
      : cashReceived - total

  const isUnderpaid =
    difference !== null && difference < 0

  return (
    <section
      aria-label="Transaksi tersimpan"
      className="min-h-full min-w-0 bg-background p-3 sm:p-5 lg:p-6"
    >
      <div className="mx-auto max-w-3xl space-y-5">
        {/* HEADER SUKSES */}
        <div className="rounded-xl border border-border bg-surface p-5 text-center sm:p-8">
          <div className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-success-soft text-success">
            <CheckCircle2
              size={42}
              strokeWidth={1.7}
              aria-hidden="true"
            />
          </div>

          <h2 className="text-2xl font-bold text-text-primary">
            Transaksi Berhasil Disimpan
          </h2>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-text-secondary">
            Transaksi telah dikonfirmasi oleh backend
            Express dan tercatat di PostgreSQL.
            Simpan ID transaksi untuk penelusuran
            riwayat pesanan.
          </p>

          <div className="mt-5 rounded-lg bg-primary-soft p-3">
            <p className="text-xs font-semibold text-primary">
              TRANSAKSI TERCATAT DI SISTEM POS
            </p>

            <p className="mt-1 text-sm font-bold text-primary">
              {id}
            </p>
          </div>
        </div>

        {/* PERINGATAN PENTING */}
        {priceChanged && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-warning bg-surface p-4"
          >
            <AlertTriangle
              size={20}
              className="shrink-0 text-warning"
              aria-hidden="true"
            />

            <div>
              <p className="text-sm font-bold text-text-primary">
                Total transaksi berubah
              </p>

              <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                Total yang disimpan backend berbeda
                dari perkiraan pada halaman checkout.
                Periksa kembali jumlah pembayaran
                pelanggan dan rincian transaksi di
                bawah ini.
              </p>
            </div>
          </div>
        )}

        {isUnderpaid && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-danger bg-surface p-4"
          >
            <AlertTriangle
              size={20}
              className="shrink-0 text-danger"
              aria-hidden="true"
            />

            <div>
              <p className="text-sm font-bold text-text-primary">
                Nominal tunai perlu diperiksa
              </p>

              <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                Nominal yang dimasukkan kasir lebih
                kecil daripada total akhir backend.
                Terdapat kekurangan sebesar{' '}
                {formatRupiah(
                  Math.abs(difference)
                )}.
                Transaksi sudah tercatat; jangan
                mengirim ulang pesanan yang sama.
              </p>
            </div>
          </div>
        )}

        {noteNotSaved && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-warning bg-surface p-4"
          >
            <AlertTriangle
              size={20}
              className="shrink-0 text-warning"
              aria-hidden="true"
            />

            <div>
              <p className="text-sm font-bold text-text-primary">
                Catatan pesanan tidak disimpan
              </p>

              <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                Backend saat ini belum mendukung
                penyimpanan catatan pesanan.
                Sampaikan catatan kepada bagian
                produksi secara terpisah.
              </p>
            </div>
          </div>
        )}

        {/* RINGKASAN TRANSAKSI */}
        <div className="rounded-xl border border-border bg-surface p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <ReceiptText
                size={22}
                aria-hidden="true"
              />
            </span>

            <div>
              <h3 className="text-lg font-bold text-text-primary">
                Ringkasan transaksi
              </h3>

              <p className="text-xs text-text-secondary">
                ID, waktu, produk, dan total berasal
                dari respons backend.
              </p>
            </div>
          </div>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-text-secondary">
                ID transaksi
              </dt>

              <dd className="break-all font-semibold text-text-primary">
                {id}
              </dd>
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-text-secondary">
                Waktu transaksi
              </dt>

              <dd className="font-medium text-text-primary">
                {formattedDate}
              </dd>
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-text-secondary">
                Metode pembayaran
              </dt>

              <dd className="flex items-center gap-2 font-medium text-text-primary">
                {isCash ? (
                  <Banknote
                    size={17}
                    aria-hidden="true"
                  />
                ) : (
                  <QrCode
                    size={17}
                    aria-hidden="true"
                  />
                )}

                {isCash
                  ? 'Tunai'
                  : 'QRIS Manual'}
              </dd>
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-text-secondary">
                Status di sistem
              </dt>

              <dd
                className={`font-semibold ${
                  isPaid
                    ? 'text-success'
                    : 'text-warning'
                }`}
              >
                {isPaid
                  ? 'Paid (tercatat)'
                  : payment.status || 'Tidak diketahui'}
              </dd>
            </div>

            {channel && (
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-text-secondary">
                  Kanal transaksi
                </dt>

                <dd className="font-medium text-text-primary">
                  {channel === 'offline'
                    ? 'Offline / Kasir'
                    : channel}
                </dd>
              </div>
            )}

            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-text-secondary">
                Jumlah item
              </dt>

              <dd className="font-medium text-text-primary">
                {totalItems}
              </dd>
            </div>
          </dl>

          {/* DETAIL PRODUK */}
          <div className="mt-5 border-t border-border pt-4">
            <h4 className="mb-3 text-sm font-bold text-text-primary">
              Detail pesanan
            </h4>

            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li
                  key={item.id || item.sku}
                  className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-text-primary">
                      {item.name}
                    </p>

                    <p className="mt-1 text-xs text-text-secondary">
                      {item.variant}
                      {' · '}
                      {item.qty}
                      {' × '}
                      {formatRupiah(item.price)}
                    </p>

                    <p className="mt-1 break-all text-xs text-text-secondary">
                      SKU: {item.sku || item.id}
                    </p>
                  </div>

                  <span className="font-semibold text-text-primary">
                    {formatRupiah(
                      item.subtotal ??
                      item.price * item.qty
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* TOTAL RESMI */}
          <div className="mt-5 space-y-3 border-t border-border pt-5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-bold text-text-primary">
                Total transaksi
              </span>

              <span className="text-xl font-bold tabular-nums text-primary">
                {formatRupiah(total)}
              </span>
            </div>

            {isCash && cashReceived !== null && (
              <div className="space-y-3 border-t border-border pt-4">
                <p className="text-xs font-bold text-text-primary">
                  Perhitungan tunai kasir
                </p>

                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-text-secondary">
                    Uang diterima
                  </span>

                  <span className="text-text-primary">
                    {formatRupiah(cashReceived)}
                  </span>
                </div>

                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-text-secondary">
                    {isUnderpaid
                      ? 'Kekurangan'
                      : 'Kembalian'}
                  </span>

                  <span
                    className={`font-semibold ${
                      isUnderpaid
                        ? 'text-danger'
                        : 'text-success'
                    }`}
                  >
                    {formatRupiah(
                      Math.abs(difference)
                    )}
                  </span>
                </div>

                <p className="flex items-start gap-2 text-xs leading-relaxed text-text-secondary">
                  <Info
                    size={15}
                    className="shrink-0"
                    aria-hidden="true"
                  />

                  Nominal uang diterima dan kembalian
                  hanya dihitung di browser.
                  Keduanya belum disimpan dalam
                  database transaksi.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* INFORMASI PEMBAYARAN */}
        <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
          <Info
            size={19}
            className="shrink-0 text-primary"
            aria-hidden="true"
          />

          <p className="text-xs leading-relaxed text-text-secondary">
            {isCash
              ? 'Status paid menunjukkan pencatatan pembayaran tunai pada sistem POS.'
              : 'Status paid berasal dari konfirmasi manual kasir. Aplikasi belum terintegrasi dengan penyedia QRIS untuk memverifikasi penerimaan dana secara otomatis.'}
            {' '}Ringkasan ini bukan bukti
            penyelesaian pembayaran dari bank atau
            penyedia layanan pembayaran.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewSale}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-on-primary transition hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ShoppingCart
            size={19}
            aria-hidden="true"
          />
          Mulai Transaksi Baru
        </button>
      </div>
    </section>
  )
}
