import { useEffect, useRef, useState } from 'react'
import { AlertCircle, FileText, Lightbulb, MessageCircleQuestion, ShoppingCart, Sparkles, Trash2, X } from 'lucide-react'
import { fetchProducts, getApiErrorMessage, requestAi } from '../services/api'
import { createReviewRows, normalizeBundles, resolveAiResponse, reviewOrder } from '../utils/aiIntegration'
import { formatRupiah } from '../utils/formatRupiah'

const TABS = [
  { id: 'auto', label: 'Otomatis', icon: Sparkles },
  { id: 'extract', label: 'Ekstrak Pesanan', icon: FileText },
  { id: 'recommend', label: 'Rekomendasi', icon: Lightbulb },
  { id: 'ask', label: 'Tanya Menu', icon: MessageCircleQuestion },
]
const ENDPOINTS = { auto: 'route-intent', extract: 'extract-order', recommend: 'recommend-bundle', ask: 'ask-menu' }
const INTENTS = { tanya_produk: 'Tanya produk', pemesanan: 'Pemesanan', rekomendasi_paket: 'Rekomendasi paket', keluhan: 'Keluhan', lainnya: 'Lainnya' }
const INPUT = 'min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-primary'
const BUTTON = 'flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50'
const PANEL = 'space-y-3 rounded-xl border border-border bg-background p-4'

export default function AiOrderModal({ onClose, onImport }) {
  const dialogRef = useRef(null)
  const requestRef = useRef(null)
  const [mode, setMode] = useState('auto')
  const [text, setText] = useState('')
  const [budget, setBudget] = useState('')
  const [people, setPeople] = useState('')
  const [preference, setPreference] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [route, setRoute] = useState(null)
  const [result, setResult] = useState(null)
  const [catalog, setCatalog] = useState([])
  const [rows, setRows] = useState(null)
  const [reviewBudget, setReviewBudget] = useState(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => {
      requestRef.current?.abort()
      requestRef.current = null
      if (dialog?.open) dialog.close()
    }
  }, [])

  function reset() {
    setError('')
    setRoute(null)
    setResult(null)
    setRows(null)
    setReviewBudget(null)
  }

  function selectMode(next) {
    reset()
    setMode(next)
  }

  async function submit(event) {
    event.preventDefault()
    if (requestRef.current) return
    reset()
    const optional = {}
    if (budget) optional.budget = Number(budget)
    if (people) optional.people = Number(people)
    if (preference.trim()) optional.preference = preference.trim()
    const payload = mode === 'recommend' ? optional : mode === 'auto'
      ? { text: text.trim(), ...optional } : mode === 'ask'
        ? { question: text.trim() } : { text: text.trim() }
    const controller = new AbortController()
    requestRef.current = controller
    setLoading(true)
    try {
      const raw = await requestAi(ENDPOINTS[mode], payload, controller.signal)
      const answer = resolveAiResponse(mode, raw)
      if (controller.signal.aborted) return
      setRoute(answer.route)
      if (answer.kind === 'extract' || answer.kind === 'recommend') {
        const products = await fetchProducts()
        if (controller.signal.aborted) return
        setCatalog(products)
        if (answer.kind === 'extract') {
          setRows(createReviewRows(answer.data, products))
          setResult({ kind: 'extract', note: typeof answer.data.note === 'string' ? answer.data.note : '' })
        } else {
          const maxBudget = optional.budget
          setReviewBudget(maxBudget ?? null)
          setResult({ kind: 'recommend', bundles: normalizeBundles(answer.data, products, maxBudget) })
        }
      } else if (answer.kind === 'ask') {
        if (typeof answer.data?.answer !== 'string') throw new Error('Jawaban menu dari AI tidak valid.')
        setResult({ kind: 'ask', answer: answer.data.answer,
          sources: Array.isArray(answer.data.sources) ? answer.data.sources.filter(x => typeof x === 'string') : [] })
      } else {
        setResult({ kind: 'message', message: typeof answer.data?.message === 'string'
          ? answer.data.message : 'Permintaan perlu dikonfirmasi kasir.' })
      }
    } catch (err) {
      if (!controller.signal.aborted) setError(getApiErrorMessage(err))
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null
        setLoading(false)
      }
    }
  }

  const review = rows ? reviewOrder(rows, catalog, reviewBudget) : null
  function editRow(id, changes) {
    setRows(previous => previous.map(row => row.id === id ? { ...row, ...changes } : row))
    setError('')
  }

  async function importOrder() {
    if (!review?.valid || loading || requestRef.current) return
    const controller = new AbortController()
    requestRef.current = controller
    setLoading(true)
    setError('')
    try {
      const fresh = await fetchProducts()
      if (controller.signal.aborted) return
      setCatalog(fresh)
      const checked = reviewOrder(rows, fresh, reviewBudget)
      if (!checked.valid) throw new Error(checked.issues.join(' ') || 'Pesanan tidak valid.')
      if (typeof onImport !== 'function' || onImport(checked.items) !== true) {
        throw new Error('Impor gagal. Periksa stok dan isi keranjang POS, kemudian coba lagi.')
      }
    } catch (err) {
      if (!controller.signal.aborted) setError(getApiErrorMessage(err))
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null
        setLoading(false)
      }
    }
  }

  return (
    <dialog ref={dialogRef} aria-labelledby="ai-modal-title"
      onCancel={event => { event.preventDefault(); onClose() }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-xl border border-border bg-surface p-0 text-text-primary shadow-modal backdrop:bg-black/50">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-surface p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary"><Sparkles size={23} aria-hidden="true" /></span>
          <div>
            <h2 id="ai-modal-title" className="text-lg font-bold">Asisten AI Teman Mulut</h2>
            <p className="mt-1 text-xs text-text-secondary">Layanan AI melalui backend · tinjau hasil sebelum checkout</p>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Tutup Asisten AI" className="flex size-11 items-center justify-center rounded-lg text-text-secondary hover:bg-primary-soft"><X size={21} /></button>
      </header>
      <div className="space-y-5 p-4 sm:p-5">
        <div role="group" aria-label="Fitur Asisten AI" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button type="button" key={id} disabled={loading} aria-pressed={mode === id} onClick={() => selectMode(id)}
              className={'flex min-h-12 items-center justify-center gap-1 rounded-lg border p-2 text-xs font-semibold disabled:opacity-50 ' +
                (mode === id ? 'border-primary bg-primary text-on-primary' : 'border-border text-text-secondary hover:border-primary hover:text-primary')}>
              <Icon size={16} aria-hidden="true" />{label}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="space-y-4">
          <fieldset disabled={loading} className="space-y-3 disabled:opacity-70">
            {mode !== 'recommend' && <div className="space-y-1">
              <label htmlFor="ai-text" className="text-sm font-semibold">{mode === 'ask' ? 'Pertanyaan tentang menu' : 'Pesan pelanggan'}</label>
              <textarea id="ai-text" rows={4} required maxLength={500} value={text} onChange={e => { setText(e.target.value); reset() }}
                placeholder={mode === 'ask' ? 'Berapa harga Dimsum Original?' : 'Contoh: Pesan 1 dimsum mentai isi 6 dan 2 mochi mix isi 3.'} className={INPUT} />
              <p className="text-right text-xs text-text-secondary">{text.length}/500 karakter</p>
            </div>}
            {(mode === 'auto' || mode === 'recommend') && <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm font-semibold">Anggaran (Rp){mode === 'auto' ? ' — opsional' : ''}
                  <input type="number" min="1" max="1000000000" step="1" required={mode === 'recommend'} value={budget}
                    onChange={e => { setBudget(e.target.value); reset() }} placeholder="100000" className={INPUT} />
                </label>
                <label className="space-y-1 text-sm font-semibold">Jumlah orang — opsional
                  <input type="number" min="1" max="100" step="1" value={people}
                    onChange={e => { setPeople(e.target.value); reset() }} placeholder="3" className={INPUT} />
                </label>
              </div>
              <label className="space-y-1 text-sm font-semibold">Preferensi — opsional
                <input type="text" maxLength={500} value={preference} onChange={e => { setPreference(e.target.value); reset() }}
                  placeholder="Contoh: tidak pedas" className={INPUT} />
              </label>
            </>}
          </fieldset>
          <button disabled={loading} type="submit" className={BUTTON + ' w-full'}>
            <Sparkles size={18} aria-hidden="true" />
            {loading ? 'Sedang memproses…' : mode === 'auto' ? 'Proses dengan Teman AI' : mode === 'extract' ? 'Ekstrak Pesanan' : mode === 'recommend' ? 'Cari Rekomendasi' : 'Tanyakan Menu'}
          </button>
        </form>
        {loading && <p role="status" className="text-sm text-text-secondary">Menunggu respons server. Pesanan belum disimpan.</p>}
        {error && <p role="alert" className="flex items-start gap-2 rounded-lg border border-border p-3 text-sm text-danger">
          <AlertCircle size={18} className="shrink-0" />{error}
        </p>}
        {route && <div className="rounded-lg bg-primary-soft p-3 text-xs text-primary" role="status">
          Intent: {INTENTS[route.intent] ?? route.intent}
          {Number.isFinite(route.confidence) ? ' · keyakinan ' + Math.round(route.confidence * 100) + '%' : ''}
        </div>}
        {result?.kind === 'message' && <section className={PANEL} aria-live="polite">
          <h3 className="font-semibold">{route?.status === 'requires_human' ? 'Perlu ditangani kasir' : 'Perlu klarifikasi'}</h3>
          <p className="text-sm">{result.message}</p>
        </section>}
        {result?.kind === 'ask' && <section className={PANEL} aria-live="polite">
          <h3 className="font-semibold">Jawaban Teman AI</h3>
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{result.answer}</p>
          {result.sources.length > 0 && <div className="text-xs text-text-secondary">
            <p className="font-semibold">Sumber katalog</p>
            <ul className="list-inside list-disc">{result.sources.map(source => <li key={source}>{source}</li>)}</ul>
          </div>}
          <p className="text-xs text-text-secondary">Konfirmasi harga dan stok di katalog POS sebelum transaksi.</p>
        </section>}
        {result?.kind === 'recommend' && <section className={PANEL} aria-live="polite">
          <h3 className="font-semibold">Rekomendasi paket AI</h3>
          {result.bundles.length === 0 && <p className="text-sm text-text-secondary">Belum ada paket sesuai permintaan. Ubah anggaran atau preferensi.</p>}
          {result.bundles.map(bundle => <article key={bundle.id} className="space-y-2 rounded-lg border border-border bg-surface p-3">
            <h4 className="font-semibold">{bundle.title}</h4>
            {bundle.reason && <p className="text-sm text-text-secondary">{bundle.reason}</p>}
            <ul className="space-y-1 text-sm">{bundle.rows.map(row => {
              const p = catalog.find(item => item.id === row.productId)
              return <li key={row.id}>{p ? p.name + ' — ' + p.variant : row.source} × {row.qty || '?'}</li>
            })}</ul>
            <p className="font-bold text-primary">{formatRupiah(bundle.total)} <span className="text-xs font-normal text-text-secondary">berdasarkan katalog POS</span></p>
            {bundle.issues.length > 0 && <p className="text-xs text-danger">{bundle.issues.join(' ')}</p>}
            <button type="button" disabled={loading || !bundle.valid} className={BUTTON + ' w-full'} onClick={() => setRows(bundle.rows.map(row => ({ ...row })))}>
              Tinjau paket ini
            </button>
          </article>)}
        </section>}
        {rows && <section className={PANEL} aria-label="Tinjau hasil AI">
          <h3 className="font-bold">Tinjau pesanan sebelum impor</h3>
          {rows.length === 0 && <p className="text-sm">Tidak ada produk yang terdeteksi.</p>}
          {rows.map(row => <div key={row.id} className="space-y-2 rounded-lg border border-border bg-surface p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="break-words text-sm">{row.source}</p>
              <button type="button" disabled={loading} onClick={() => editRow(row.id, { ignored: !row.ignored })}
                className="flex shrink-0 items-center gap-1 rounded-lg border border-border px-2 py-2 text-xs">
                <Trash2 size={14} aria-hidden="true" />{row.ignored ? 'Pulihkan' : 'Abaikan'}
              </button>
            </div>
            {!row.ignored && <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_100px]">
              <label className="text-xs font-semibold">Produk dan varian
                <select disabled={loading} className={INPUT} value={row.productId} onChange={e => editRow(row.id, { productId: e.target.value })}>
                  <option value="">Pilih produk…</option>
                  {catalog.map(p => <option key={p.id} value={p.id}>{p.name} — {p.variant} (stok {p.stock})</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold">Jumlah
                <input disabled={loading} type="number" min="1" max="99" step="1" className={INPUT} value={row.qty || ''} onChange={e => editRow(row.id, { qty: Number(e.target.value) })} />
              </label>
            </div>}
          </div>)}
          {result?.note && <p className="whitespace-pre-wrap text-sm text-text-secondary">Catatan: {result.note} (belum otomatis dikirim ke checkout).</p>}
          {review.issues.length > 0 && <p className="text-sm text-danger">{review.issues.join(' ')}</p>}
          <div className="flex items-center justify-between border-t border-border pt-3 font-semibold"><span>Total review</span><span className="text-primary">{formatRupiah(review.total)}</span></div>
          <button type="button" disabled={loading || !review.valid} className={BUTTON + ' w-full'} onClick={importOrder}><ShoppingCart size={18} aria-hidden="true" />Setujui & Tambahkan ke Keranjang</button>
          <p className="text-xs text-text-secondary">Tidak ada transaksi dibuat hingga kasir menyelesaikan checkout POS.</p>
        </section>}
      </div>
    </dialog>
  )
}
