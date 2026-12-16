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
      className="group flex min-w-0 flex-col overflow-hidden rounded-lg border border-[#DCE1E5] bg-white text-left shadow-sm transition hover:border-[#754536] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#754536]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5E5E8]">
        {product.image ? (
          <img
            src={product.image}
            alt={`${product.name} ${product.variant}`}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-[#754536]">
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
        <h3 className="text-sm font-bold leading-snug text-[#25282B]">
          {product.name}
        </h3>

        <p className="mt-1 text-xs text-[#60666D]">
          {product.variant}
        </p>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
          <span className="text-sm font-bold text-[#754536] sm:text-base">
            {formatRupiah(product.price)}
          </span>

          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#754536] text-white transition group-hover:bg-[#5A2F21]"
          >
            <Plus size={19} />
          </span>
        </div>
      </div>
    </button>
  );
}