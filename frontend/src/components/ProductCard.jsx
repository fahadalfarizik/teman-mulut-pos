
import {
  Plus,
  Utensils,
  CakeSlice,
  Cookie,
} from 'lucide-react';

import { formatRupiah } from '../utils/formatRupiah';

const categoryIcons = {
  Dimsum: Utensils,
  Pangsit: Utensils,
  Mochi: Cookie,
  Tiramisu: CakeSlice,
};

export default function ProductCard({
  product,
  onAdd,
}) {
  const ProductIcon =
    categoryIcons[product.category] || Utensils;

  return (
    <button
      type="button"
      onClick={() => onAdd(product)}
      aria-label={`Tambahkan ${product.name} ${product.variant} ke keranjang`}
      className="group flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-surface text-left shadow-sm transition hover:border-primary hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-primary-soft">
        {product.image ? (
          <img
            src={product.image}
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

            <span className="text-xs font-medium">
              {product.category}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <h3 className="text-sm font-bold leading-snug text-text-primary">
          {product.name}
        </h3>

        <p className="mt-1 text-xs text-text-secondary">
          {product.variant}
        </p>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
          <span className="text-sm font-bold text-primary sm:text-base">
            {formatRupiah(product.price)}
          </span>

          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary transition group-hover:bg-primary-hover"
          >
            <Plus size={19} />
          </span>
        </div>
      </div>
    </button>
  );
}
