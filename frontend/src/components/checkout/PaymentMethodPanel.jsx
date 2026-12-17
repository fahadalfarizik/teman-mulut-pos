
import { useRef, useState } from 'react'
import {
  Banknote,
  QrCode,
  CheckCircle2,
  AlertCircle,
  LockKeyhole,
  ArrowLeft,
  LoaderCircle,
} from 'lucide-react'

import { formatRupiah } from '../../utils/formatRupiah'

export default function PaymentMethodPanel({
  total,
  onComplete,
}) {
  const [method, setMethod] = useState('cash')
  const [cashInput, setCashInput] = useState('')
  const [qrisVerified, setQrisVerified] =
    useState(false)
  const [confirming, setConfirming] =
    useState(false)
  const [submitting, setSubmitting] =
    useState(false)
  const [submitError, setSubmitError] =
    useState('')
  const [outcomeUnknown, setOutcomeUnknown] =
    useState(false)

  // Mengunci klik ganda secara langsung,
  // tanpa menunggu React memperbarui state.
  const submitLockRef = useRef(false)

  const cashReceived = Number(cashInput || 0)

  const cashValid =
    total > 0 &&
    cashInput !== '' &&
    Number.isSafeInteger(cashReceived) &&
    cashReceived >= total

  const qrisValid =
    total > 0 && qrisVerified

  const isValid =
    method === 'cash'
      ? cashValid
      : qrisValid

  const changeAmount = cashValid
    ? cashReceived - total
    : 0

  function handleCashChange(event) {
    if (submitting) return

    const digits = event.target.value
      .replace(/\D/g, '')
      .slice(0, 12)

    setCashInput(digits)
    setConfirming(false)
    setSubmitError('')
  }

  function selectMethod(nextMethod) {
    if (submitting) return

    setMethod(nextMethod)
    setConfirming(false)
    setSubmitError('')
  }

  function handleQrisVerification(event) {
    if (submitting) return

    setQrisVerified(event.target.checked)
    setConfirming(false)
    setSubmitError('')
  }

  async function handleComplete() {
    if (
      submitLockRef.current ||
      outcomeUnknown ||
      !confirming ||
      !isValid ||
      total <= 0 ||
      typeof onComplete !== 'function'
    ) {
      return
    }

    submitLockRef.current = true
    setSubmitting(true)
    setSubmitError('')

    const payment = {
      method,
      total,
      cashReceived:
        method === 'cash'
          ? cashReceived
          : null,
      change:
        method === 'cash'
          ? changeAmount
          : null,
      qrisVerified:
        method === 'qris'
          ? qrisVerified
          : false,
    }

    try {
      await onComplete(payment)
    } catch (error) {
      if (error?.transactionOutcomeUnknown) {
        setOutcomeUnknown(true)
      }
      setSubmitError(
        error instanceof Error &&
        error.message.trim()
          ? error.message
          : 'Transaksi tidak dapat dikonfirmasi. Periksa statusnya sebelum mencoba kembali.'
      )
    } finally {
      submitLockRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <section
      aria-labelledby="payment-method-title"
      className="mt-6 border-t border-border pt-5"
    >
      <h4
        id="payment-method-title"
        className="text-sm font-bold text-text-primary"
      >
        Metode pembayaran
      </h4>

      <p className="mt-1 text-xs leading-relaxed text-text-secondary">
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
          disabled={submitting}
          onClick={() => selectMethod('cash')}
          className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-lg border p-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 ${
            method === 'cash'
              ? 'border-primary bg-primary-soft text-primary'
              : 'border-border bg-surface text-text-secondary hover:border-primary'
          }`}
        >
          <Banknote
            size={24}
            aria-hidden="true"
          />
          Tunai
        </button>

        <button
          type="button"
          aria-pressed={method === 'qris'}
          disabled={submitting}
          onClick={() => selectMethod('qris')}
          className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-lg border p-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 ${
            method === 'qris'
              ? 'border-primary bg-primary-soft text-primary'
              : 'border-border bg-surface text-text-secondary hover:border-primary'
          }`}
        >
          <QrCode
            size={24}
            aria-hidden="true"
          />
          QRIS Manual
        </button>
      </div>

      {method === 'cash' ? (
        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="cash-received"
              className="block text-sm font-semibold text-text-primary"
            >
              Uang diterima
            </label>

            <div className="relative mt-2">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-text-secondary">
                Rp
              </span>

              <input
                id="cash-received"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={cashInput}
                onChange={handleCashChange}
                disabled={submitting}
                placeholder="Contoh: 100000"
                aria-invalid={
                  cashInput !== '' &&
                  !cashValid
                }
                aria-describedby="cash-help cash-validation"
                className="min-h-12 w-full rounded-lg border border-border bg-surface py-3 pl-10 pr-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft disabled:opacity-60"
              />
            </div>

            <p
              id="cash-help"
              className="mt-2 text-xs text-text-secondary"
            >
              Masukkan nominal rupiah tanpa titik.
            </p>
          </div>

          <div className="flex flex-wrap justify-between gap-2 rounded-lg bg-background p-3">
            <span className="text-sm text-text-secondary">
              Kembalian
            </span>

            <span className="text-base font-bold tabular-nums text-text-primary">
              {formatRupiah(changeAmount)}
            </span>
          </div>

          <div
            id="cash-validation"
            aria-live="polite"
          >
            {cashInput === '' ? (
              <p className="flex items-start gap-2 text-xs text-text-secondary">
                <AlertCircle
                  size={16}
                  className="shrink-0"
                  aria-hidden="true"
                />
                Masukkan uang yang diterima.
              </p>
            ) : cashValid ? (
              <p className="flex items-start gap-2 text-xs font-medium text-success">
                <CheckCircle2
                  size={16}
                  className="shrink-0"
                  aria-hidden="true"
                />
                Nominal tunai mencukupi.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-xs font-medium text-danger">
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
          <div className="rounded-lg border border-border bg-background p-4">
            <div className="flex items-start gap-3">
              <QrCode
                size={23}
                className="shrink-0 text-primary"
                aria-hidden="true"
              />

              <div className="space-y-2">
                <p className="text-sm font-semibold text-text-primary">
                  Pembayaran QRIS manual
                </p>

                <p className="text-xs leading-relaxed text-text-secondary">
                  Pelanggan membayar menggunakan QRIS
                  resmi milik usaha. Kasir wajib
                  memeriksa bukti atau notifikasi
                  pembayaran dari sumber resmi usaha.
                </p>

                <p className="text-xs font-medium text-primary">
                  Aplikasi ini tidak melakukan
                  verifikasi pembayaran otomatis.
                </p>
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3">
            <input
              type="checkbox"
              checked={qrisVerified}
              onChange={handleQrisVerification}
              disabled={submitting}
              className="mt-1 size-4 shrink-0 accent-primary disabled:opacity-50"
            />

            <span className="text-sm leading-relaxed text-text-primary">
              Saya sudah memeriksa pembayaran QRIS
              sebesar {formatRupiah(total)} melalui
              sumber resmi usaha.
            </span>
          </label>

          <p
            aria-live="polite"
            className={`flex items-start gap-2 text-xs ${
              qrisVerified
                ? 'font-medium text-success'
                : 'text-text-secondary'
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
        className="mt-5 rounded-lg bg-primary-soft p-4"
        aria-live="polite"
      >
        <p className="flex items-start gap-2 text-xs leading-relaxed text-primary">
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
              ? 'Validasi awal terpenuhi. Lanjutkan ke konfirmasi akhir.'
              : 'Lengkapi validasi metode pembayaran terlebih dahulu.'}
          </span>
        </p>
      </div>

      {submitError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-danger bg-surface p-4"
        >
          <p className="flex items-start gap-2 text-sm text-danger">
            <AlertCircle
              size={18}
              className="shrink-0"
              aria-hidden="true"
            />
            <span>{submitError}</span>
          </p>

          <p className="mt-2 text-xs text-text-secondary">
            Jika koneksi terputus setelah konfirmasi,
            periksa riwayat transaksi sebelum
            mengirim ulang pesanan.
          </p>
        </div>
      )}

      {!confirming ? (
        <button
          type="button"
          disabled={!isValid || submitting}
          onClick={() => {
            setConfirming(true)
            setSubmitError('')
          }}
          className="mt-4 flex min-h-12 w-full items-center justify-center rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-on-primary transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          Tinjau Konfirmasi
        </button>
      ) : (
        <div className="mt-4 space-y-3 rounded-lg border border-primary p-4">
          <h5 className="text-sm font-bold text-text-primary">
            Konfirmasi transaksi
          </h5>

          <p className="text-xs leading-relaxed text-text-secondary">
            Periksa kembali metode dan nominal pembayaran.
            Setelah dikonfirmasi, transaksi akan dikirim ke
            backend Express dan stok akan diperbarui di PostgreSQL.
          </p>

          <div className="flex justify-between gap-3 text-sm">
            <span className="text-text-secondary">
              Metode
            </span>

            <span className="font-semibold text-text-primary">
              {method === 'cash'
                ? 'Tunai'
                : 'QRIS Manual'}
            </span>
          </div>

          <div className="flex justify-between gap-3 text-sm">
            <span className="text-text-secondary">
              Total
            </span>

            <span className="font-bold text-text-primary">
              {formatRupiah(total)}
            </span>
          </div>

          <button
            type="button"
            disabled={
              !isValid ||
              submitting ||
              outcomeUnknown
            }
            onClick={handleComplete}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-on-primary transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <>
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                  aria-hidden="true"
                />
                Memproses transaksi...
              </>
            ) : (
              'Simpan Transaksi ke PostgreSQL'
            )}
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              setConfirming(false)
              setSubmitError('')
            }}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ArrowLeft
              size={17}
              aria-hidden="true"
            />
            Batalkan Konfirmasi
          </button>
        </div>
      )}

      <p className="mt-3 text-center text-xs text-text-secondary">
        Transaksi akan dicatat di PostgreSQL. Verifikasi QRIS masih dilakukan secara manual.
      </p>
    </section>
  )
}
