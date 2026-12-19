
import { useState } from 'react'

import {
  Plus,
  Utensils,
  Cake,
  CakeSlice,
  Cookie,
  Package,
} from 'lucide-react'

import { formatRupiah } from '../utils/formatRupiah'

const categoryIcons = {
  Dimsum: Utensils,
  'Pangsit Ayam': Utensils,
  Mochi: Cookie,
  'Mochi Mix Varian': Cookie,
  'Mochi Birthday': Cake,
  'Daifuku Mochi': Cookie,
  'Dubai Chewy Mochi': Cookie,
  'Soft Cookies': Cookie,
  Tiramisu: CakeSlice,
}

export default function ProductCard({
  product,
  onAdd,
}) {
  const ProductIcon = Object.hasOwn(
    categoryIcons,
    product.category,
  )
    ? categoryIcons[product.category]
    : Package

  const [failedImage, setFailedImage] = useState(null)

  const hasImage = Boolean(
    product.image &&
    failedImage !== product.image
  )

  const stock = Number.isInteger(product.stock)
    ? product.stock
    : 0

  const outOfStock = stock <= 0

  return (
    <button
      type="button"
      onClick={() => onAdd(product)}
      disabled={outOfStock}
      aria-label={
        outOfStock
          ? `${product.name} ${product.variant}, stok habis`
          : `Tambahkan ${product.name} ${product.variant} ke keranjang, stok ${stock}`
      }
      className={`group flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-surface text-left shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        outOfStock
          ? 'cursor-not-allowed opacity-65'
          : 'hover:border-primary hover:shadow-md'
      }`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-primary-soft">
        {hasImage ? (
          <img
            key={product.image}
            src={product.image}
            onError={() => setFailedImage(product.image)}
            alt={`${product.name} ${product.variant}`}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-primary">
            <ProductIcon
              size={36}
              strokeWidth={1.5}
              aria-hidden="true"
            />

            <span className="px-2 text-center text-xs font-medium">
              {product.category}
            </span>

            <span className="px-2 text-center text-xs text-text-secondary">
              Foto tidak tersedia
            </span>
          </div>
        )}

        {outOfStock && (
          <span className="absolute right-2 top-2 rounded-md bg-danger-soft px-2 py-1 text-xs font-bold text-danger">
            Stok Habis
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <h3 className="text-sm font-bold leading-snug text-text-primary">
          {product.name}
        </h3>

        <p className="mt-1 text-xs text-text-secondary">
          {product.variant}
        </p>

        <p
          className={`mt-2 text-xs font-semibold ${
            outOfStock
              ? 'text-danger'
              : 'text-text-secondary'
          }`}
        >
          {outOfStock
            ? 'Tidak tersedia'
            : `Stok tersedia: ${stock}`}
        </p>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
          <span className="text-sm font-bold text-primary sm:text-base">
            {formatRupiah(product.price)}
          </span>

          <span
            aria-hidden="true"
            className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
              outOfStock
                ? 'bg-border text-text-secondary'
                : 'bg-primary text-on-primary transition group-hover:bg-primary-hover'
            }`}
          >
            <Plus size={19} />
          </span>
        </div>
      </div>
    </button>
  )
}
