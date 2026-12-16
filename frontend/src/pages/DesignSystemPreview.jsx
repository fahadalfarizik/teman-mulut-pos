
import { useState } from 'react'
import {
  Search,
  Plus,
  Minus,
  Sparkles,
  Trash2,
} from 'lucide-react'

import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import IconButton from '../components/ui/IconButton'
import { ShoppingBasket } from 'lucide-react'
import EmptyState from '../components/ui/EmptyState'
import Modal from '../components/ui/Modal'

export default function DesignSystemPreview() {
  const [quantity, setQuantity] = useState(1)
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-5xl space-y-6">

        <header>
          <Badge variant="primary">Design System v1.0</Badge>

          <h1 className="mt-3 text-display font-bold text-primary">
            Warm Cocoa
          </h1>

          <p className="mt-2 text-body text-text-secondary">
            Teman Mulut POS — UI Component Preview
          </p>
        </header>

        <Card className="space-y-4">
          <h2 className="text-heading-md font-semibold">
            Button
          </h2>

          <div className="flex flex-wrap gap-3">
            <Button>Primary</Button>

            <Button variant="secondary">
              <Sparkles className="size-4" />
              Teman AI
            </Button>

            <Button variant="outline">
              Outline
            </Button>

            <Button variant="danger">
              Hapus
            </Button>

            <Button disabled>Disabled</Button>

            <Button loading>Memproses</Button>
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="text-heading-md font-semibold">
            Input
          </h2>

          <Input
            label="Cari produk"
            icon={Search}
            placeholder="Masukkan nama produk..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

          <Input
            label="Nama produk"
            placeholder="Masukkan nama"
            error="Nama produk wajib diisi."
          />
        </Card>

        <Card className="space-y-4">
          <h2 className="text-heading-md font-semibold">
            Badge
          </h2>

          <div className="flex flex-wrap gap-2">
            <Badge variant="success">Berhasil</Badge>
            <Badge variant="warning">Perlu validasi</Badge>
            <Badge variant="danger">Gagal</Badge>
            <Badge variant="info">Diproses</Badge>
            <Badge>Draft</Badge>
          </div>
        </Card>

        <Card className="space-y-4">
          <h2 className="text-heading-md font-semibold">
            IconButton
          </h2>

          <div className="flex items-center gap-3">
            <IconButton
              icon={Minus}
              label="Kurangi kuantitas"
              variant="outline"
              disabled={quantity <= 1}
              onClick={() =>
                setQuantity((current) =>
                  Math.max(1, current - 1)
                )
              }
            />

            <span className="text-heading-lg font-bold">
              {quantity}
            </span>

            <IconButton
              icon={Plus}
              label="Tambah kuantitas"
              variant="outline"
              onClick={() =>
                setQuantity((current) => current + 1)
              }
            />

            <IconButton
              icon={Trash2}
              label="Reset kuantitas"
              variant="danger"
              onClick={() => setQuantity(1)}
            />
          </div>
        </Card>

        <Card className="space-y-4">
        <h2 className="text-heading-md font-semibold">
            EmptyState
        </h2>

        <EmptyState
            icon={ShoppingBasket}
            title="Keranjang masih kosong"
            description="Pilih produk dari katalog untuk memulai transaksi baru."
            actionLabel="Lihat produk"
            onAction={() => setModalOpen(true)}
        />
        </Card>

        <Card className="space-y-4">
        <h2 className="text-heading-md font-semibold">
            Modal
        </h2>

        <Button onClick={() => setModalOpen(true)}>
            Buka Modal
        </Button>
        </Card>

        <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Konfirmasi Transaksi"
        description="Pengujian komponen modal Warm Cocoa."
        footer={
            <>
            <Button
                variant="outline"
                onClick={() => setModalOpen(false)}
            >
                Batalkan
            </Button>

            <Button
                onClick={() => setModalOpen(false)}
            >
                Konfirmasi
            </Button>
            </>
        }
        >
        <p className="text-label text-text-secondary">
            Komponen modal berhasil ditampilkan.
            Ini hanya simulasi dan tidak menyimpan transaksi.
        </p>
        </Modal>


      </div>
    </main>
  )
}
