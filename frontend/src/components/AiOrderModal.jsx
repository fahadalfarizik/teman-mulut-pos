
import { useEffect, useRef, useState } from 'react'
import {
  Sparkles,
  X,
  FileText,
  Lightbulb,
  MessageCircleQuestion,
  AlertCircle,
  CheckCircle2,
  ShoppingCart,
  Trash2,
} from 'lucide-react'

import { PRODUCTS } from '../data/products'
import { parseOrderText } from '../utils/parseOrderText'
import {
  recommendMenu,
  answerMenuQuestion,
} from '../utils/menuAssistant'
import { formatRupiah } from '../utils/formatRupiah'

const TABS = [
  { id: 'extract', label: 'Ekstrak Pesanan', icon: FileText },
  { id: 'recommend', label: 'Rekomendasi', icon: Lightbulb },
  { id: 'ask', label: 'Tanya Menu', icon: MessageCircleQuestion },
]

function findProduct(id) {
  return PRODUCTS.find((product) => product.id === id)
}

function ProductResultList({ items }) {
  return (
    <ul className="divide-y divide-border">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-start justify-between gap-3 py-3"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-text-primary">
              {item.name}
            </p>

            <p className="mt-1 text-xs text-text-secondary">
              {item.variant}
              {item.qty ? ` · ${item.qty} item` : ''}
            </p>

            {item.qty && (
              <p className="mt-1 text-xs text-text-secondary">
                {item.qty} × {formatRupiah(item.price)}
              </p>
            )}
          </div>

          <span className="shrink-0 text-sm font-bold text-primary">
            {formatRupiah(
              item.qty
                ? item.price * item.qty
                : item.price
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}

export default function AiOrderModal({
  onClose,
  onImport,
}) {
  const dialogRef = useRef(null)

  const [activeTab, setActiveTab] = useState('extract')
  const [textInput, setTextInput] = useState('')
  const [budgetInput, setBudgetInput] = useState('')
  const [peopleInput, setPeopleInput] = useState('')

  const [reviewRows, setReviewRows] = useState(null)
  const [extractedNotes, setExtractedNotes] = useState([])
  const [recommendResult, setRecommendResult] = useState(null)
  const [faqResult, setFaqResult] = useState(null)

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) return

    if (!dialog.open) {
      dialog.showModal()
    }

    return () => {
      if (dialog.open) {
        dialog.close()
      }
    }
  }, [])

  function resetResults() {
    setReviewRows(null)
    setExtractedNotes([])
    setRecommendResult(null)
    setFaqResult(null)
  }

  function changeTab(tabId) {
    resetResults()
    setActiveTab(tabId)
  }

  function handleSubmit(event) {
    event.preventDefault()
    resetResults()

    if (activeTab === 'extract') {
      if (!textInput.trim()) return

      const result = parseOrderText(textInput)

      setReviewRows(result.rows)
      setExtractedNotes(result.notes)
      return
    }

    if (activeTab === 'recommend') {
      setRecommendResult(
        recommendMenu(budgetInput, peopleInput)
      )
      return
    }

    if (activeTab === 'ask') {
      if (!textInput.trim()) return

      setFaqResult(
        answerMenuQuestion(textInput)
      )
    }
  }

  function updateRow(id, changes) {
    setReviewRows((previous) =>
      previous.map((row) =>
        row.id === id
          ? { ...row, ...changes }
          : row
      )
    )
  }

  const activeRows = (reviewRows ?? []).filter(
    (row) => !row.ignored
  )

  const allRowsValid =
    activeRows.length > 0 &&
    activeRows.every(
      (row) =>
        Boolean(findProduct(row.productId)) &&
        Number.isInteger(row.qty) &&
        row.qty >= 1 &&
        row.qty <= 99
    )

  const totalReview = activeRows.reduce((sum, row) => {
    const product = findProduct(row.productId)

    if (
      !product ||
      !Number.isInteger(row.qty) ||
      row.qty < 1 ||
      row.qty > 99
    ) {
      return sum
    }

    return sum + product.price * row.qty
  }, 0)

  function handleImport() {
    if (!allRowsValid || !onImport) return

    onImport(
      activeRows.map((row) => ({
        productId: row.productId,
        qty: row.qty,
      }))
    )
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="ai-modal-title"
      aria-describedby="ai-modal-description"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-xl border border-border bg-surface p-0 text-text-primary shadow-modal backdrop:bg-black/50"
    >
      {/* HEADER */}
      <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-border bg-surface p-4 sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <Sparkles size={23} aria-hidden="true" />
          </span>

          <div className="min-w-0">
            <h2
              id="ai-modal-title"
              className="text-lg font-bold"
            >
              Asisten AI Teman Mulut
            </h2>

            <p
              id="ai-modal-description"
              className="mt-1 text-xs text-text-secondary"
            >
              Asisten berbasis katalog — mode demo
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Asisten AI"
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          <X size={21} aria-hidden="true" />
        </button>
      </header>

      <div className="space-y-5 p-4 sm:p-5">
        {/* MODE DEMO */}
        <div className="rounded-lg bg-primary-soft p-3">
          <p className="flex items-start gap-2 text-xs leading-relaxed text-primary">
            <AlertCircle
              size={18}
              className="shrink-0"
              aria-hidden="true"
            />

            <span>
              <strong>Mode demo:</strong> ekstraksi
              menggunakan parser lokal. Rekomendasi
              dihitung menggunakan harga katalog,
              sedangkan Tanya Menu mencari informasi
              katalog. Belum menggunakan model AI asli.
            </span>
          </p>
        </div>

        {/* TABS */}
        <div
          role="group"
          aria-label="Fitur Asisten AI"
          className="grid grid-cols-3 gap-2"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon
            const selected = activeTab === tab.id

            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={selected}
                onClick={() => changeTab(tab.id)}
                className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-center text-xs font-semibold sm:flex-row sm:gap-2 ${
                  selected
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-border bg-surface text-text-secondary hover:border-primary hover:text-primary'
                }`}
              >
                <Icon size={17} aria-hidden="true" />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* FORM INPUT */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {activeTab === 'extract' && (
            <div className="space-y-2">
              <label
                htmlFor="ai-order-text"
                className="block text-sm font-semibold"
              >
                Pesan pelanggan
              </label>

              <textarea
                id="ai-order-text"
                required
                rows={4}
                maxLength={1000}
                value={textInput}
                onChange={(event) => {
                  setTextInput(event.target.value)
                  resetResults()
                }}
                placeholder="Contoh: Dimsum Mentai isi 6 satu, Mochi Mix isi 3 dua."
                className="w-full resize-y rounded-lg border border-border bg-surface p-3 text-sm placeholder:text-text-secondary focus:border-primary focus:outline-2 focus:outline-offset-2 focus:outline-primary"
              />

              <p className="text-right text-xs text-text-secondary">
                {textInput.length}/1000 karakter
              </p>
            </div>
          )}

          {activeTab === 'recommend' && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <label
                    htmlFor="ai-budget"
                    className="block text-sm font-semibold"
                  >
                    Anggaran (Rp)
                  </label>

                  <input
                    id="ai-budget"
                    type="number"
                    min="1"
                    max="1000000000"
                    step="1"
                    required
                    value={budgetInput}
                    onChange={(event) => {
                      setBudgetInput(event.target.value)
                      resetResults()
                    }}
                    placeholder="Contoh: 100000"
                    className="min-h-12 w-full rounded-lg border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-2 focus:outline-offset-2 focus:outline-primary"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="ai-people"
                    className="block text-sm font-semibold"
                  >
                    Jumlah orang
                  </label>

                  <input
                    id="ai-people"
                    type="number"
                    min="1"
                    max="100"
                    step="1"
                    required
                    value={peopleInput}
                    onChange={(event) => {
                      setPeopleInput(event.target.value)
                      resetResults()
                    }}
                    placeholder="Contoh: 3"
                    className="min-h-12 w-full rounded-lg border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-2 focus:outline-offset-2 focus:outline-primary"
                  />
                </div>
              </div>

              <p className="text-xs leading-relaxed text-text-secondary">
                Jumlah orang dipakai sebagai target
                jumlah item, bukan ukuran porsi pasti.
              </p>
            </div>
          )}

          {activeTab === 'ask' && (
            <div className="space-y-2">
              <label
                htmlFor="ai-question"
                className="block text-sm font-semibold"
              >
                Pertanyaan tentang menu
              </label>

              <input
                id="ai-question"
                type="text"
                required
                maxLength={300}
                value={textInput}
                onChange={(event) => {
                  setTextInput(event.target.value)
                  resetResults()
                }}
                placeholder="Contoh: Berapa harga Dimsum Original?"
                className="min-h-12 w-full rounded-lg border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-2 focus:outline-offset-2 focus:outline-primary"
              />

              <p className="text-xs text-text-secondary">
                Mendukung pertanyaan harga, varian,
                kategori, dan menu termurah atau termahal.
              </p>
            </div>
          )}

          <button
            type="submit"
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Sparkles size={18} aria-hidden="true" />

            {activeTab === 'extract'
              ? 'Periksa Pesanan'
              : activeTab === 'recommend'
                ? 'Cari Rekomendasi'
                : 'Cari Informasi Menu'}
          </button>
        </form>

        {/* REVIEW EKSTRAKSI: FITUR BATCH 05B */}
        {activeTab === 'extract' && reviewRows !== null && (
          <section
            aria-label="Tinjau hasil ekstraksi"
            className="space-y-4 rounded-xl border border-border bg-background p-3 sm:p-4"
          >
            <div>
              <h3 className="text-base font-bold">
                Tinjau hasil pesanan
              </h3>

              <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                Periksa produk, varian, dan jumlah
                sebelum menambahkan ke keranjang.
              </p>
            </div>

            {reviewRows.length === 0 && (
              <p className="rounded-lg bg-surface p-3 text-sm text-text-secondary">
                Tidak ada produk yang terdeteksi.
              </p>
            )}

            {reviewRows.map((row) => {
              const product = findProduct(row.productId)

              return (
                <div
                  key={row.id}
                  className={`space-y-3 rounded-lg border p-3 ${
                    row.ignored
                      ? 'border-border bg-background opacity-60'
                      : 'border-border bg-surface'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-text-secondary">
                        Teks pelanggan:
                      </p>

                      <p className="mt-1 break-words text-sm font-medium">
                        {row.source}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateRow(row.id, {
                          ignored: !row.ignored,
                        })
                      }
                      className="flex min-h-10 shrink-0 items-center gap-1 rounded-lg border border-border px-2 text-xs text-text-secondary hover:bg-primary-soft"
                    >
                      {row.ignored ? (
                        'Pulihkan'
                      ) : (
                        <>
                          <Trash2 size={14} aria-hidden="true" />
                          Abaikan
                        </>
                      )}
                    </button>
                  </div>

                  {!row.ignored && (
                    <>
                      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_100px]">
                        <div className="space-y-1">
                          <label
                            htmlFor={`ai-product-${row.id}`}
                            className="text-xs font-semibold"
                          >
                            Produk dan varian
                          </label>

                          <select
                            id={`ai-product-${row.id}`}
                            value={row.productId}
                            onChange={(event) =>
                              updateRow(row.id, {
                                productId: event.target.value,
                                reason: '',
                              })
                            }
                            className="min-h-11 w-full min-w-0 rounded-lg border border-border bg-surface px-2 text-sm focus:border-primary"
                          >
                            <option value="">
                              Pilih produk...
                            </option>

                            {PRODUCTS.map((item) => (
                              <option
                                key={item.id}
                                value={item.id}
                              >
                                {item.name} — {item.variant}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`ai-qty-${row.id}`}
                            className="text-xs font-semibold"
                          >
                            Jumlah
                          </label>

                          <input
                            id={`ai-qty-${row.id}`}
                            type="number"
                            min="1"
                            max="99"
                            step="1"
                            value={row.qty}
                            onChange={(event) =>
                              updateRow(row.id, {
                                qty: event.target.value === ''
                                  ? 0
                                  : Number(event.target.value),
                                qtyInferred: false,
                              })
                            }
                            className="min-h-11 w-full rounded-lg border border-border bg-surface px-2 text-sm focus:border-primary"
                          />
                        </div>
                      </div>

                      {!product && (
                        <p className="flex items-start gap-2 text-xs text-danger">
                          <AlertCircle
                            size={15}
                            className="shrink-0"
                            aria-hidden="true"
                          />

                          {row.reason || 'Pilih produk dari katalog.'}
                        </p>
                      )}

                      {row.qtyInferred && (
                        <p className="text-xs text-warning">
                          Jumlah belum disebutkan jelas.
                          Default 1 — mohon periksa.
                        </p>
                      )}

                      {product && (
                        <p className="text-right text-sm font-semibold text-primary">
                          {formatRupiah(product.price * row.qty)}
                        </p>
                      )}
                    </>
                  )}
                </div>
              )
            })}

            {extractedNotes.length > 0 && (
              <div className="rounded-lg border border-border bg-surface p-3">
                <p className="text-sm font-semibold">
                  Catatan terpisah
                </p>

                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-text-secondary">
                  {extractedNotes.join('; ')}
                </p>

                <p className="mt-2 text-xs text-text-secondary">
                  Catatan belum otomatis dikirim
                  ke halaman checkout.
                </p>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
              <span className="text-sm font-semibold">
                Total hasil review
              </span>

              <span className="text-lg font-bold text-primary">
                {formatRupiah(totalReview)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleImport}
              disabled={!allRowsValid}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingCart size={19} aria-hidden="true" />
              Setujui & Tambahkan ke Keranjang
            </button>

            <p className="text-xs text-text-secondary">
              Hanya baris aktif dan valid yang diimpor.
            </p>
          </section>
        )}

        {/* REKOMENDASI PAKET: FITUR BATCH 05C */}
        {activeTab === 'recommend' && recommendResult && (
          <section
            aria-label="Hasil rekomendasi"
            aria-live="polite"
            className="space-y-4 rounded-xl border border-border bg-background p-4"
          >
            <h3 className="text-base font-bold">
              Usulan Kombinasi Menu
            </h3>

            {recommendResult.error ? (
              <p className="flex items-start gap-2 text-sm text-danger">
                <AlertCircle
                  size={18}
                  className="shrink-0"
                  aria-hidden="true"
                />
                {recommendResult.error}
              </p>
            ) : (
              <>
                <ProductResultList
                  items={recommendResult.items}
                />

                <div className="space-y-3 border-t border-border pt-4">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-text-secondary">
                      Jumlah item
                    </span>
                    <span className="font-semibold">
                      {recommendResult.totalItems}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-text-secondary">
                      Total rekomendasi
                    </span>
                    <span className="font-bold text-primary">
                      {formatRupiah(recommendResult.total)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-text-secondary">
                      Sisa anggaran
                    </span>
                    <span className="font-semibold">
                      {formatRupiah(recommendResult.remaining)}
                    </span>
                  </div>
                </div>

                <p className="rounded-lg bg-primary-soft p-3 text-xs leading-relaxed text-primary">
                  {recommendResult.note}
                  {' '}Kombinasi ini dibuat menggunakan
                  aturan harga dan variasi kategori,
                  bukan rekomendasi AI generatif.
                </p>

                <p className="text-xs text-text-secondary">
                  Untuk saat ini, rekomendasi hanya
                  ditampilkan. Kasir dapat memilih
                  produk melalui katalog POS.
                </p>
              </>
            )}
          </section>
        )}

        {/* TANYA MENU: FITUR BATCH 05C */}
        {activeTab === 'ask' && faqResult && (
          <section
            aria-label="Jawaban informasi menu"
            aria-live="polite"
            className="space-y-4 rounded-xl border border-border bg-background p-4"
          >
            <div className="flex items-start gap-2">
              <CheckCircle2
                size={20}
                className="shrink-0 text-success"
                aria-hidden="true"
              />

              <div>
                <h3 className="text-base font-bold">
                  Informasi Katalog
                </h3>

                <p className="mt-1 text-xs text-text-secondary">
                  Jawaban berbasis data produk lokal.
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-text-primary">
              {faqResult.answer}
            </p>

            {faqResult.products.length > 0 && (
              <ProductResultList items={faqResult.products} />
            )}

            <p className="rounded-lg bg-primary-soft p-3 text-xs leading-relaxed text-primary">
              Informasi stok, komposisi, alergi,
              dan karakteristik produk lainnya
              harus dikonfirmasi kepada pengelola usaha.
            </p>
          </section>
        )}
      </div>
    </dialog>
  )
}
