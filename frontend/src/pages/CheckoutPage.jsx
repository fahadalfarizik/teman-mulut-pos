
import { ArrowLeft, ReceiptText } from 'lucide-react'

import PaymentMethodPanel from '../components/checkout/PaymentMethodPanel'
import { formatRupiah } from '../utils/formatRupiah'

export default function CheckoutPage({
  cart,
  note,
  onNoteChange,
  onBack,
  onComplete,
}) {
  const totalQuantity = cart.reduce(
    (sum, item) => sum + item.qty,
    0
  )

  const totalPrice = cart.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  )

  return (
    <section
      aria-label="Ringkasan checkout"
      className="min-h-full min-w-0 bg-background p-3 sm:p-5 lg:p-6"
    >
      <div className="mx-auto w-full max-w-6xl">
        {/* Back to POS */}
        <button
          type="button"
          onClick={onBack}
          className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-primary transition hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowLeft
            size={19}
            aria-hidden="true"
          />
          Kembali ke Kasir
        </button>

        {/* Page heading */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-text-primary">
            Checkout
          </h2>

          <p className="mt-2 text-sm text-text-secondary">
            Periksa kembali pesanan dan pilih metode
            pembayaran.
          </p>
        </div>

        <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Order details */}
          <section
            aria-labelledby="checkout-order-title"
            className="min-w-0 rounded-xl border border-border bg-surface p-4 sm:p-6"
          >
            {/* Order heading */}
            <div className="mb-5 flex items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <ReceiptText
                  size={22}
                  aria-hidden="true"
                />
              </span>

              <div>
                <h3
                  id="checkout-order-title"
                  className="text-lg font-bold text-text-primary"
                >
                  Ringkasan pesanan
                </h3>

                <p className="mt-1 text-sm text-text-secondary">
                  {cart.length} jenis produk · {totalQuantity} item
                </p>
              </div>
            </div>

            {/* Order items */}
            {cart.length > 0 ? (
              <ul className="divide-y divide-border">
                {cart.map((item) => (
                  <li
                    key={item.id}
                    className="flex min-w-0 flex-wrap items-start justify-between gap-3 py-4"
                  >
                    <div className="min-w-0 flex-1">
                      <h4 className="break-words text-sm font-semibold text-text-primary">
                        {item.name}
                      </h4>

                      <p className="mt-1 text-sm text-text-secondary">
                        {item.variant}
                      </p>

                      <p className="mt-2 text-xs text-text-secondary">
                        {item.qty} × {formatRupiah(item.price)}
                      </p>
                    </div>

                    <p className="shrink-0 text-sm font-bold tabular-nums text-text-primary">
                      {formatRupiah(item.price * item.qty)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-lg bg-background p-5 text-center">
                <p className="text-sm font-medium text-text-primary">
                  Belum ada produk dalam pesanan.
                </p>

                <p className="mt-2 text-xs text-text-secondary">
                  Kembali ke kasir untuk menambahkan produk.
                </p>
              </div>
            )}

            {/* Order note */}
            <div className="mt-6 border-t border-border pt-5">
              <label
                htmlFor="checkout-note"
                className="block text-sm font-semibold text-text-primary"
              >
                Catatan pesanan (opsional)
              </label>

              <textarea
                id="checkout-note"
                value={note}
                onChange={(event) =>
                  onNoteChange(event.target.value)
                }
                maxLength={500}
                rows={4}
                placeholder="Contoh: mochi tanpa topping tertentu..."
                className="mt-3 w-full resize-y rounded-lg border border-border bg-surface p-3 text-sm text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-2 focus:outline-offset-2 focus:outline-primary"
              />
              <p className="mt-2 text-xs leading-relaxed text-warning">
                Catatan ini belum didukung oleh backend dan
                tidak akan disimpan ke PostgreSQL.
                Sampaikan instruksi khusus kepada bagian
                produksi secara terpisah.
              </p>

              <p className="mt-1 text-right text-xs text-text-secondary">
                {note.length}/500 karakter
              </p>
            </div>
          </section>

          {/* Payment summary */}
          <aside
            aria-labelledby="checkout-total-title"
            className="min-w-0 rounded-xl border border-border bg-surface p-4 sm:p-6"
          >
            <h3
              id="checkout-total-title"
              className="text-lg font-bold text-text-primary"
            >
              Total pembayaran
            </h3>

            {/* Price summary */}
            <div className="mt-6 space-y-4">
              <div className="flex justify-between gap-3 text-sm text-text-secondary">
                <span>Jenis produk</span>
                <span className="tabular-nums">
                  {cart.length}
                </span>
              </div>

              <div className="flex justify-between gap-3 text-sm text-text-secondary">
                <span>Total item</span>
                <span className="tabular-nums">
                  {totalQuantity}
                </span>
              </div>

              <div className="flex justify-between gap-3 text-sm text-text-secondary">
                <span>Subtotal</span>
                <span className="tabular-nums">
                  {formatRupiah(totalPrice)}
                </span>
              </div>
            </div>

            {/* Final total */}
            <div className="mt-6 border-t border-border pt-5">
              <p className="text-sm text-text-secondary">
                Total tagihan
              </p>

              <p
                aria-live="polite"
                className="mt-2 break-words text-2xl font-bold tabular-nums text-text-primary"
              >
                {formatRupiah(totalPrice)}
              </p>
            </div>

            {/* Payment methods and validation */}
            <PaymentMethodPanel
              total={totalPrice}
              onComplete={onComplete}
            />
          </aside>
        </div>
      </div>
    </section>
  )
}
