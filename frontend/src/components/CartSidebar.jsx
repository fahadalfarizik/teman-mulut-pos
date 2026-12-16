
import {
  ShoppingCart,
  Sparkles,
  Minus,
  Plus,
  Trash2,
  X,
  ArrowRight,
} from 'lucide-react';

import { formatRupiah } from '../utils/formatRupiah';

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
  );

  const totalBayar = cart.reduce(
    (total, item) => total + item.price * item.qty,
    0
  );

  return (
    <aside
      aria-label="Keranjang belanja"
      className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-[#DCE1E5] bg-white"
    >
      {/* Cart header */}
      <div className="shrink-0 border-b border-[#DCE1E5] p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#25282B]">
              Keranjang
            </h2>

            <p className="mt-1 text-xs text-[#60666D]">
              {totalItems} item pesanan
            </p>
          </div>

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup keranjang"
              className="flex size-11 items-center justify-center rounded-lg text-[#60666D] hover:bg-[#F5E5E8]"
            >
              <X size={21} />
            </button>
          ) : (
            <div className="flex size-11 items-center justify-center rounded-lg bg-[#F5E5E8] text-[#754536]">
              <ShoppingCart size={21} />
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenAi}
          className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#F5E5E8] px-3 py-3 text-sm font-semibold text-[#754536] transition hover:bg-[#EED8DD]"
        >
          <Sparkles size={18} />
          Impor dengan Teman AI
        </button>
      </div>

      {/* Cart items */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {cart.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center px-3 py-8 text-center">
            <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-[#F5E5E8] text-[#754536]">
              <ShoppingCart size={30} strokeWidth={1.5} />
            </div>

            <h3 className="text-sm font-bold text-[#25282B]">
              Keranjang masih kosong
            </h3>

            <p className="mt-2 max-w-56 text-xs leading-relaxed text-[#60666D]">
              Pilih produk dari katalog atau impor pesanan
              pelanggan menggunakan Teman AI.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {cart.map((item) => (
              <li
                key={item.id}
                className="rounded-lg border border-[#DCE1E5] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold leading-snug text-[#25282B]">
                      {item.name}
                    </h3>

                    <p className="mt-1 text-xs text-[#60666D]">
                      {item.variant}
                    </p>

                    <p className="mt-1 text-xs font-medium text-[#754536]">
                      {formatRupiah(item.price)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label={`Hapus ${item.name} ${item.variant}`}
                    className="flex size-11 shrink-0 items-center justify-center rounded-lg text-[#B42318] hover:bg-[#FDECEC]"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center rounded-lg border border-[#DCE1E5]">
                    <button
                      type="button"
                      onClick={() => onDecrease(item.id)}
                      aria-label={`Kurangi ${item.name} ${item.variant}`}
                      className="flex size-11 items-center justify-center rounded-l-lg text-[#754536] hover:bg-[#F5E5E8]"
                    >
                      <Minus size={16} />
                    </button>

                    <span className="min-w-8 px-1 text-center text-sm font-semibold tabular-nums">
                      {item.qty}
                    </span>

                    <button
                      type="button"
                      onClick={() => onIncrease(item)}
                      aria-label={`Tambah ${item.name} ${item.variant}`}
                      className="flex size-11 items-center justify-center rounded-r-lg text-[#754536] hover:bg-[#F5E5E8]"
                    >
                      <Plus size={16} />
                    </button>
                  </div>

                  <span className="text-sm font-bold text-[#754536]">
                    {formatRupiah(item.price * item.qty)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Order summary */}
      <div className="shrink-0 space-y-3 border-t border-[#DCE1E5] bg-white p-4">
        <div className="flex justify-between gap-3 text-sm text-[#60666D]">
          <span>Subtotal</span>
          <span>{formatRupiah(totalBayar)}</span>
        </div>

        <div
          aria-live="polite"
          className="flex items-center justify-between gap-3"
        >
          <span className="font-bold text-[#25282B]">
            Total pembayaran
          </span>

          <span className="text-xl font-bold tabular-nums text-[#754536]">
            {formatRupiah(totalBayar)}
          </span>
        </div>

        <button
          type="button"
          onClick={onCheckout}
          disabled={cart.length === 0}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#754536] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#5A2F21] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#754536] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Bayar Sekarang
          <ArrowRight size={18} aria-hidden="true" />
        </button>

        <p className="text-center text-xs text-[#60666D]">
          {cart.length === 0
            ? 'Tambahkan produk untuk melanjutkan.'
            : 'Periksa ringkasan pesanan sebelum pembayaran.'}
        </p>

      </div>
    </aside>
  );
}
