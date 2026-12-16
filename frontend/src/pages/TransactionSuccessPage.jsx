
import {
  CheckCircle2,
  ShoppingCart,
  ReceiptText,
  Banknote,
  QrCode,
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
    note,
    payment,
    total,
  } = transaction

  const totalItems = items.reduce(
    (sum, item) => sum + item.qty,
    0
  )

  const isCash = payment.method === 'cash'

  const formattedDate = new Intl.DateTimeFormat(
    'id-ID',
    {
      dateStyle: 'long',
      timeStyle: 'short',
    }
  ).format(new Date(createdAt))

  return (
    <section
      aria-label="Transaksi simulasi selesai"
      className="min-h-full min-w-0 bg-background p-3 sm:p-5 lg:p-6"
    >
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="rounded-xl border border-border bg-surface p-5 text-center sm:p-8">
          <div className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-success-soft text-success">
            <CheckCircle2
              size={42}
              strokeWidth={1.7}
              aria-hidden="true"
            />
          </div>

          <h2 className="text-2xl font-bold text-text-primary">
            Simulasi Transaksi Selesai
          </h2>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-text-secondary">
            Pesanan telah dikonfirmasi dalam aplikasi
            demo. Keranjang POS sudah dikosongkan.
            Transaksi ini belum tercatat di backend.
          </p>

          <div className="mt-5 rounded-lg bg-primary-soft p-3">
            <p className="text-xs font-semibold text-primary">
              DEMO - BUKAN BUKTI PEMBAYARAN RESMI
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <ReceiptText size={22} aria-hidden="true" />
            </span>

            <div>
              <h3 className="text-lg font-bold text-text-primary">
                Ringkasan transaksi
              </h3>

              <p className="text-xs text-text-secondary">
                Data sementara selama sesi ini
              </p>
            </div>
          </div>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-text-secondary">
                ID demo
              </dt>

              <dd className="break-all font-semibold text-text-primary">
                {id}
              </dd>
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-text-secondary">
                Waktu konfirmasi
              </dt>

              <dd className="font-medium text-text-primary">
                {formattedDate}
              </dd>
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-text-secondary">
                Metode
              </dt>

              <dd className="flex items-center gap-2 font-medium text-text-primary">
                {isCash ? (
                  <Banknote size={17} aria-hidden="true" />
                ) : (
                  <QrCode size={17} aria-hidden="true" />
                )}

                {isCash ? 'Tunai' : 'QRIS Manual'}
              </dd>
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-text-secondary">
                Jumlah item
              </dt>

              <dd className="font-medium text-text-primary">
                {totalItems}
              </dd>
            </div>
          </dl>

          <div className="mt-5 border-t border-border pt-4">
            <h4 className="mb-3 text-sm font-bold text-text-primary">
              Detail pesanan
            </h4>

            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-text-primary">
                      {item.name}
                    </p>

                    <p className="mt-1 text-xs text-text-secondary">
                      {item.variant} · {item.qty} ×{' '}
                      {formatRupiah(item.price)}
                    </p>
                  </div>

                  <span className="font-semibold text-text-primary">
                    {formatRupiah(item.price * item.qty)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {note && (
            <div className="mt-4 border-t border-border pt-4">
              <h4 className="text-sm font-semibold text-text-primary">
                Catatan pesanan
              </h4>

              <p className="mt-2 whitespace-pre-wrap break-words text-sm text-text-secondary">
                {note}
              </p>
            </div>
          )}

          <div className="mt-5 space-y-3 border-t border-border pt-5">
            <div className="flex justify-between gap-3">
              <span className="font-bold text-text-primary">
                Total tagihan
              </span>

              <span className="text-xl font-bold text-text-primary">
                {formatRupiah(total)}
              </span>
            </div>

            {isCash && (
              <>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-text-secondary">
                    Uang diterima
                  </span>

                  <span className="text-text-primary">
                    {formatRupiah(payment.cashReceived)}
                  </span>
                </div>

                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-text-secondary">
                    Kembalian
                  </span>

                  <span className="font-semibold text-success">
                    {formatRupiah(payment.change)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onNewSale}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-on-primary transition hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ShoppingCart size={19} aria-hidden="true" />
          Mulai Transaksi Baru
        </button>
      </div>
    </section>
  )
}
