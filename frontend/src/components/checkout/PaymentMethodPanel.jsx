
import { useState } from 'react'
import {
  Banknote,
  QrCode,
  CheckCircle2,
  AlertCircle,
  LockKeyhole,
  ArrowLeft,
} from 'lucide-react'

import { formatRupiah } from '../../utils/formatRupiah'

export default function PaymentMethodPanel({
  total,
  onComplete,
}) {
  const [method, setMethod] = useState('cash')
  const [cashInput, setCashInput] = useState('')
  const [qrisVerified, setQrisVerified] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const cashReceived = Number(cashInput || 0)
  const cashValid =
    total > 0 &&
    cashInput !== '' &&
    Number.isSafeInteger(cashReceived) &&
    cashReceived >= total

  const qrisValid = total > 0 && qrisVerified
  const isValid = method === 'cash' ? cashValid : qrisValid

  const changeAmount = cashValid
    ? cashReceived - total
    : 0

  function handleCashChange(event) {
    const digits = event.target.value
      .replace(/\D/g, '')
      .slice(0, 12)

    setCashInput(digits)
    setConfirming(false)
  }

  function selectMethod(nextMethod) {
    setMethod(nextMethod)
    setConfirming(false)
  }

  function handleQrisVerification(event) {
    setQrisVerified(event.target.checked)
    setConfirming(false)
  }

  function handleComplete() {
    if (!confirming || !isValid || total <= 0) {
      return
    }

    onComplete({
      method,
      total,
      cashReceived: method === 'cash'
        ? cashReceived
        : null,
      change: method === 'cash'
        ? changeAmount
        : null,
      qrisVerified: method === 'qris'
        ? qrisVerified
        : false,
    })
  }

  return (
    <section
      aria-labelledby="payment-method-title"
      className="mt-6 border-t border-[#DCE1E5] pt-5"
    >
      <h4
        id="payment-method-title"
        className="text-sm font-bold text-[#25282B]"
      >
        Metode pembayaran
      </h4>

      <p className="mt-1 text-xs leading-relaxed text-[#60666D]">
        Pilih metode dan lengkapi validasi pembayaran.
      </p>

      <div
        role="group"
        aria-label="Pilihan metode pembayaran"
        className="mt-4 grid grid-cols-2 gap-2"
      >
        <button
          type="button"
          aria-pressed={method === 'cash'}
          onClick={() => selectMethod('cash')}
          className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-lg border p-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#754536] ${
            method === 'cash'
              ? 'border-[#754536] bg-[#F5E5E8] text-[#754536]'
              : 'border-[#DCE1E5] bg-white text-[#60666D] hover:border-[#754536]'
          }`}
        >
          <Banknote size={24} aria-hidden="true" />
          Tunai
        </button>

        <button
          type="button"
          aria-pressed={method === 'qris'}
          onClick={() => selectMethod('qris')}
          className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-lg border p-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#754536] ${
            method === 'qris'
              ? 'border-[#754536] bg-[#F5E5E8] text-[#754536]'
              : 'border-[#DCE1E5] bg-white text-[#60666D] hover:border-[#754536]'
          }`}
        >
          <QrCode size={24} aria-hidden="true" />
          QRIS Manual
        </button>
      </div>

      {method === 'cash' ? (
        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="cash-received"
              className="block text-sm font-semibold text-[#25282B]"
            >
              Uang diterima
            </label>

            <div className="relative mt-2">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#60666D]">
                Rp
              </span>

              <input
                id="cash-received"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={cashInput}
                onChange={handleCashChange}
                placeholder="Contoh: 100000"
                aria-invalid={cashInput !== '' && !cashValid}
                aria-describedby="cash-help cash-validation"
                className="min-h-12 w-full rounded-lg border border-[#DCE1E5] bg-white py-3 pl-10 pr-3 text-sm text-[#25282B] outline-none focus:border-[#754536] focus:ring-2 focus:ring-[#F5E5E8]"
              />
            </div>

            <p
              id="cash-help"
              className="mt-2 text-xs text-[#60666D]"
            >
              Masukkan nominal rupiah tanpa titik.
            </p>
          </div>

          <div className="flex flex-wrap justify-between gap-2 rounded-lg bg-[#F7F7F5] p-3">
            <span className="text-sm text-[#60666D]">
              Kembalian
            </span>

            <span className="text-base font-bold tabular-nums text-[#754536]">
              {formatRupiah(changeAmount)}
            </span>
          </div>

          <div id="cash-validation" aria-live="polite">
            {cashInput === '' ? (
              <p className="flex items-start gap-2 text-xs text-[#60666D]">
                <AlertCircle
                  size={16}
                  className="shrink-0"
                  aria-hidden="true"
                />
                Masukkan uang yang diterima.
              </p>
            ) : cashValid ? (
              <p className="flex items-start gap-2 text-xs font-medium text-[#216E46]">
                <CheckCircle2
                  size={16}
                  className="shrink-0"
                  aria-hidden="true"
                />
                Nominal tunai mencukupi.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs font-medium text-[#B42318]">
                <AlertCircle
                  size={16}
                  className="shrink-0"
                  aria-hidden="true"
                />
                Uang diterima kurang dari tagihan.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="rounded-lg border border-[#DCE1E5] bg-[#F7F7F5] p-4">
            <div className="flex items-start gap-3">
              <QrCode
                size={23}
                className="shrink-0 text-[#754536]"
                aria-hidden="true"
              />

              <div className="space-y-2">
                <p className="text-sm font-semibold text-[#25282B]">
                  Pembayaran QRIS manual
                </p>

                <p className="text-xs leading-relaxed text-[#60666D]">
                  Pelanggan membayar menggunakan QRIS
                  resmi milik usaha. Kasir wajib
                  memeriksa bukti atau notifikasi
                  pembayaran dari sumber resmi usaha.
                </p>

                <p className="text-xs font-medium text-[#754536]">
                  Aplikasi ini tidak melakukan verifikasi
                  pembayaran secara otomatis.
                </p>
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#DCE1E5] p-3">
            <input
              type="checkbox"
              checked={qrisVerified}
              onChange={handleQrisVerification}
              className="mt-1 size-4 shrink-0 accent-[#754536]"
            />

            <span className="text-sm leading-relaxed text-[#25282B]">
              Saya sudah memeriksa pembayaran QRIS
              sebesar {formatRupiah(total)} melalui
              sumber resmi usaha.
            </span>
          </label>

          <p
            aria-live="polite"
            className={`flex items-start gap-2 text-xs ${
              qrisVerified
                ? 'font-medium text-[#216E46]'
                : 'text-[#60666D]'
            }`}
          >
            {qrisVerified ? (
              <CheckCircle2
                size={16}
                className="shrink-0"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                size={16}
                className="shrink-0"
                aria-hidden="true"
              />
            )}

            {qrisVerified
              ? 'Kasir telah memberi konfirmasi manual.'
              : 'Menunggu pemeriksaan pembayaran oleh kasir.'}
          </p>
        </div>
      )}

      <div
        className="mt-5 rounded-lg bg-[#F5E5E8] p-4"
        aria-live="polite"
      >
        <p className="flex items-start gap-2 text-xs leading-relaxed text-[#754536]">
          {isValid ? (
            <CheckCircle2
              size={18}
              className="shrink-0"
              aria-hidden="true"
            />
          ) : (
            <LockKeyhole
              size={18}
              className="shrink-0"
              aria-hidden="true"
            />
          )}

          <span>
            {isValid
              ? 'Validasi awal terpenuhi. Lanjutkan ke konfirmasi akhir untuk menyelesaikan simulasi transaksi.'
              : 'Lengkapi validasi metode pembayaran terlebih dahulu.'}
          </span>
        </p>
      </div>

      {!confirming ? (
        <button
          type="button"
          disabled={!isValid}
          onClick={() => setConfirming(true)}
          className="mt-4 flex min-h-12 w-full items-center justify-center rounded-lg bg-[#754536] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#5A2F21] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Tinjau Konfirmasi
        </button>
      ) : (
        <div className="mt-4 space-y-3 rounded-lg border border-[#754536] p-4">
          <h5 className="text-sm font-bold text-[#25282B]">
            Konfirmasi transaksi simulasi
          </h5>

          <p className="text-xs leading-relaxed text-[#60666D]">
            Pastikan pembayaran telah diperiksa.
            Setelah dikonfirmasi, keranjang akan
            dikosongkan dan ringkasan transaksi
            ditampilkan. Data tidak dikirim ke server.
          </p>

          <div className="flex justify-between gap-3 text-sm">
            <span className="text-[#60666D]">
              Metode
            </span>
            <span className="font-semibold text-[#25282B]">
              {method === 'cash'
                ? 'Tunai'
                : 'QRIS Manual'}
            </span>
          </div>

          <div className="flex justify-between gap-3 text-sm">
            <span className="text-[#60666D]">
              Total
            </span>
            <span className="font-bold text-[#754536]">
              {formatRupiah(total)}
            </span>
          </div>

          <button
            type="button"
            disabled={!isValid}
            onClick={handleComplete}
            className="min-h-12 w-full rounded-lg bg-[#754536] px-4 py-3 text-sm font-semibold text-white hover:bg-[#5A2F21] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Konfirmasi Transaksi Simulasi
          </button>

          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#DCE1E5] bg-white px-4 py-2 text-sm font-semibold text-[#754536] hover:bg-[#F5E5E8]"
          >
            <ArrowLeft size={17} aria-hidden="true" />
            Batalkan Konfirmasi
          </button>
        </div>
      )}

      <p className="mt-3 text-center text-xs text-[#60666D]">
        Mode demo: tidak memproses pembayaran nyata.
      </p>
    </section>
  )
}
