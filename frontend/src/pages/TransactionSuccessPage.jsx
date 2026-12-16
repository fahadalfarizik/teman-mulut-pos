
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
      className="min-h-full min-w-0 bg-[#F7F7F5] p-3 sm:p-5 lg:p-6"
    >
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="rounded-xl border border-[#DCE1E5] bg-white p-5 text-center sm:p-8">
          <div className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-[#E8F5EC] text-[#216E46]">
            <CheckCircle2
              size={42}
              strokeWidth={1.7}
              aria-hidden="true"
            />
          </div>

          <h2 className="text-2xl font-bold text-[#25282B]">
            Simulasi Transaksi Selesai
          </h2>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#60666D]">
            Pesanan telah dikonfirmasi dalam aplikasi
            demo. Keranjang POS sudah dikosongkan.
            Transaksi ini belum tercatat di backend.
          </p>

          <div className="mt-5 rounded-lg bg-[#F5E5E8] p-3">
            <p className="text-xs font-semibold text-[#754536]">
              DEMO — BUKAN BUKTI PEMBAYARAN RESMI
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#DCE1E5] bg-white p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-lg bg-[#F5E5E8] text-[#754536]">
              <ReceiptText size={22} aria-hidden="true" />
            </span>

            <div>
              <h3 className="text-lg font-bold text-[#25282B]">
                Ringkasan transaksi
              </h3>
              <p className="text-xs text-[#60666D]">
                Data sementara selama sesi ini
              </p>
            </div>
          </div>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-[#60666D]">
                ID demo
              </dt>
              <dd className="break-all font-semibold text-[#25282B]">
                {id}
              </dd>
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-[#60666D]">
                Waktu konfirmasi
              </dt>
              <dd className="font-medium text-[#25282B]">
                {formattedDate}
              </dd>
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-[#60666D]">
                Metode
              </dt>
              <dd className="flex items-center gap-2 font-medium text-[#25282B]">
                {isCash ? (
                  <Banknote size={17} aria-hidden="true" />
                ) : (
                  <QrCode size={17} aria-hidden="true" />
                )}

                {isCash ? 'Tunai' : 'QRIS Manual'}
              </dd>
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-[#60666D]">
                Jumlah item
              </dt>
              <dd className="font-medium text-[#25282B]">
                {totalItems}
              </dd>
            </div>
          </dl>

          <div className="mt-5 border-t border-[#DCE1E5] pt-4">
            <h4 className="mb-3 text-sm font-bold text-[#25282B]">
              Detail pesanan
            </h4>

            <ul className="divide-y divide-[#DCE1E5]">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#25282B]">
                      {item.name}
                    </p>
                    <p className="mt-1 text-xs text-[#60666D]">
                      {item.variant} · {item.qty} ×{' '}
                      {formatRupiah(item.price)}
                    </p>
                  </div>

                  <span className="font-semibold text-[#754536]">
                    {formatRupiah(item.price * item.qty)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {note && (
            <div className="mt-4 border-t border-[#DCE1E5] pt-4">
              <h4 className="text-sm font-semibold text-[#25282B]">
                Catatan pesanan
              </h4>

              <p className="mt-2 whitespace-pre-wrap break-words text-sm text-[#60666D]">
                {note}
              </p>
            </div>
          )}

          <div className="mt-5 space-y-3 border-t border-[#DCE1E5] pt-5">
            <div className="flex justify-between gap-3">
              <span className="font-bold text-[#25282B]">
                Total tagihan
              </span>
              <span className="text-xl font-bold text-[#754536]">
                {formatRupiah(total)}
              </span>
            </div>

            {isCash && (
              <>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-[#60666D]">
                    Uang diterima
                  </span>
                  <span className="text-[#25282B]">
                    {formatRupiah(payment.cashReceived)}
                  </span>
                </div>

                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-[#60666D]">
                    Kembalian
                  </span>
                  <span className="font-semibold text-[#216E46]">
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
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#754536] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#5A2F21] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#754536]"
        >
          <ShoppingCart size={19} aria-hidden="true" />
          Mulai Transaksi Baru
        </button>
      </div>
    </section>
  )
}
