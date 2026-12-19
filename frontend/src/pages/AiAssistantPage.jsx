
import { useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  FileText,
  Lightbulb,
  MessageCircleQuestion,
  ShoppingCart,
  Sparkles,
} from 'lucide-react'

import AiOrderModal from '../components/AiOrderModal'

const FEATURES = [
  {
    title: 'Ekstrak Pesanan',
    description:
      'Ubah pesan pelanggan menjadi daftar produk dan jumlah yang dapat ditinjau sebelum masuk ke keranjang.',
    icon: FileText,
  },
  {
    title: 'Rekomendasi Menu',
    description:
      'Temukan kombinasi menu berdasarkan anggaran dan jumlah orang melalui rekomendasi paket dari layanan AI.',
    icon: Lightbulb,
  },
  {
    title: 'Tanya Menu',
    description:
      'Cari informasi harga, varian, dan kategori menu yang tersedia di katalog.',
    icon: MessageCircleQuestion,
  },
]

export default function AiAssistantPage({
  onImport,
  onGoToPos,
}) {
  const [isModalOpen, setIsModalOpen] = useState(false)

  function handleImport(items) {
    if (!Array.isArray(items) || items.length === 0) {
      return false
    }

    if (typeof onImport !== 'function') {
      return false
    }

    const imported = onImport(items)

    if (imported) {
      setIsModalOpen(false)
    }
    return Boolean(imported)
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <header className="space-y-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
          <Sparkles size={15} aria-hidden="true" />
          Teman AI
        </span>

        <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          Asisten Teman Mulut
        </h1>

        <p className="max-w-2xl text-sm leading-relaxed text-text-secondary">
          Bantu kasir memahami pesan pelanggan,
          menemukan kombinasi menu, dan mencari
          informasi katalog melalui layanan AI.
        </p>
      </header>

      <section className="rounded-xl border border-border bg-surface p-5 shadow-card sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <Sparkles size={30} aria-hidden="true" />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold text-text-primary">
              Asisten pemrosesan pesanan
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-secondary">
              Gunakan asisten untuk membantu
              memproses pesan pelanggan. Hasil
              ekstraksi harus ditinjau terlebih
              dahulu sebelum ditambahkan ke keranjang.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-on-primary transition hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Sparkles size={18} aria-hidden="true" />
                Buka Asisten Teman AI
              </button>

              <button
                type="button"
                onClick={onGoToPos}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-5 py-3 text-sm font-semibold text-primary transition hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <ShoppingCart size={18} aria-hidden="true" />
                Ke Kasir POS
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="ai-features-title">
        <h2
          id="ai-features-title"
          className="mb-4 text-lg font-bold text-text-primary"
        >
          Fitur yang tersedia
        </h2>

        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon

            return (
              <article
                key={feature.title}
                className="rounded-xl border border-border bg-surface p-5 shadow-card"
              >
                <span className="flex size-11 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <Icon size={22} aria-hidden="true" />
                </span>

                <h3 className="mt-4 text-base font-bold text-text-primary">
                  {feature.title}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                  {feature.description}
                </p>
              </article>
            )
          })}
        </div>
      </section>

      <div
        role="status"
        className="flex items-start gap-3 rounded-xl border border-border bg-primary-soft p-4"
      >
        <AlertCircle
          size={20}
          className="mt-0.5 shrink-0 text-primary"
          aria-hidden="true"
        />

        <div className="space-y-1">
          <p className="text-sm font-semibold text-primary">
            Teman AI menggunakan layanan AI tim
          </p>

          <p className="text-xs leading-relaxed text-primary">
            Permintaan diteruskan oleh Express ke FastAPI.
            Gunakan mode otomatis untuk klasifikasi intent, atau
            pilih fitur tertentu. Hasil pesanan dan paket tetap
            harus diperiksa oleh kasir sebelum masuk keranjang.
          </p>
        </div>
      </div>

      {isModalOpen && (
        <AiOrderModal
          onClose={() => setIsModalOpen(false)}
          onImport={handleImport}
        />
      )}
    </div>
  )
}
