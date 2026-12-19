
import {
  ShoppingCart,
  Sparkles,
  Minus,
  Plus,
  Trash2,
  X,
  ArrowRight,
} from 'lucide-react'

import { formatRupiah } from '../utils/formatRupiah'

export default function CartSidebar({
  cart,
  onIncrease,
  onDecrease,
  onRemove,
  onOpenAi,
  onCheckout,
  onClose,
}) {
  const totalItems = cart.reduce(
    (total, item) => total + item.qty,
    0
  )

  const totalBayar = cart.reduce(
    (total, item) => total + item.price * item.qty,
    0
  )

  return (
    <aside
      aria-label="Keranjang belanja"
      className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-surface"
    >
      <div className="shrink-0 border-b border-border p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-text-primary">
              Keranjang
            </h2>

            <p className="mt-1 text-xs text-text-secondary">
              {totalItems} item pesanan
            </p>
          </div>

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup keranjang"
              className="flex size-11 items-center justify-center rounded-lg text-text-secondary hover:bg-primary-soft"
            >
              <X size={21} aria-hidden="true" />
            </button>
          ) : (
            <div className="flex size-11 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <ShoppingCart size={21} aria-hidden="true" />
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenAi}
          className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary-soft px-3 py-3 text-sm font-semibold text-primary transition hover:bg-background"
        >
          <Sparkles size={18} />
          Impor dengan Teman AI
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {cart.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center px-3 py-8 text-center">
            <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-primary-soft text-primary">
              <ShoppingCart
                size={30}
                strokeWidth={1.5}
              />
            </div>

            <h3 className="text-sm font-bold text-text-primary">
              Keranjang masih kosong
            </h3>

            <p className="mt-2 max-w-56 text-xs leading-relaxed text-text-secondary">
              Pilih produk dari katalog atau impor
              pesanan pelanggan menggunakan Teman AI.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {cart.map((item) => {
              const stock = Number.isInteger(item.stock)
                ? item.stock
                : 0

              const atStockLimit =
                stock <= 0 || item.qty >= stock

              return (
                <li
                  key={item.id}
                  className="rounded-lg border border-border p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold leading-snug text-text-primary">
                        {item.name}
                      </h3>

                      <p className="mt-1 text-xs text-text-secondary">
                        {item.variant}
                      </p>

                      <p className="mt-1 text-xs font-medium text-primary">
                        {formatRupiah(item.price)}
                      </p>

                      <p
                        className={`mt-2 text-xs ${
                          atStockLimit
                            ? 'font-semibold text-warning'
                            : 'text-text-secondary'
                        }`}
                      >
                        {atStockLimit
                          ? `Batas stok tercapai (${stock})`
                          : `Stok katalog: ${stock}`}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      aria-label={`Hapus ${item.name} ${item.variant}`}
                      className="flex size-11 shrink-0 items-center justify-center rounded-lg text-danger hover:bg-danger-soft"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center rounded-lg border border-border">
                      <button
                        type="button"
                        onClick={() => onDecrease(item.id)}
                        aria-label={`Kurangi ${item.name} ${item.variant}`}
                        className="flex size-11 items-center justify-center rounded-l-lg text-primary hover:bg-primary-soft"
                      >
                        <Minus size={16} />
                      </button>

                      <span className="min-w-8 px-1 text-center text-sm font-semibold tabular-nums text-text-primary">
                        {item.qty}
                      </span>

                      <button
                        type="button"
                        onClick={() => onIncrease(item)}
                        disabled={atStockLimit}
                        aria-label={
                          atStockLimit
                            ? `Tidak dapat menambah ${item.name}, batas stok tercapai`
                            : `Tambah ${item.name} ${item.variant}`
                        }
                        className="flex size-11 items-center justify-center rounded-r-lg text-primary hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    <span className="text-sm font-bold text-primary">
                      {formatRupiah(
                        item.price * item.qty
                      )}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="shrink-0 space-y-3 border-t border-border bg-surface p-4">
        <div className="flex justify-between gap-3 text-sm text-text-secondary">
          <span>Subtotal</span>
          <span>{formatRupiah(totalBayar)}</span>
        </div>

        <div
          aria-live="polite"
          className="flex items-center justify-between gap-3"
        >
          <span className="font-bold text-text-primary">
            Total pembayaran
          </span>

          <span className="text-xl font-bold tabular-nums text-primary">
            {formatRupiah(totalBayar)}
          </span>
        </div>

        <button
          type="button"
          onClick={onCheckout}
          disabled={cart.length === 0}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-on-primary transition hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          Bayar Sekarang
          <ArrowRight
            size={18}
            aria-hidden="true"
          />
        </button>

        <p className="text-center text-xs text-text-secondary">
          {cart.length === 0
            ? 'Tambahkan produk untuk melanjutkan.'
            : 'Stok akan diperiksa kembali sebelum checkout.'}
        </p>
      </div>
    </aside>
  )
}
