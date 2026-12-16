import { Search, X } from 'lucide-react';
import { PRODUCT_CATEGORIES } from '../data/products';

export default function ProductSearch({
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
}) {
  return (
    <section
      className="space-y-4"
      aria-label="Pencarian dan kategori produk"
    >
      <div className="relative">
        <Search
          size={20}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#60666D]"
        />

        <input
          type="search"
          aria-label="Cari produk"
          placeholder="Cari nama produk..."
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          className="h-12 w-full rounded-lg border border-[#DCE1E5] bg-white pl-12 pr-12 text-sm text-[#25282B] outline-none transition focus:border-[#754536] focus:ring-2 focus:ring-[#F5E5E8] [&::-webkit-search-cancel-button]:hidden"
        />

        {searchQuery && (
          <button
            type="button"
            aria-label="Hapus pencarian"
            onClick={() => setSearchQuery('')}
            className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#60666D] hover:bg-[#F5E5E8]"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Filter kategori"
      >
        {PRODUCT_CATEGORIES.map((category) => {
          const isActive = selectedCategory === category;

          return (
            <button
              key={category}
              type="button"
              aria-pressed={isActive}
              onClick={() => setSelectedCategory(category)}
              className={`min-h-11 shrink-0 rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                isActive
                  ? 'border-[#754536] bg-[#754536] text-white'
                  : 'border-[#DCE1E5] bg-white text-[#60666D] hover:border-[#754536] hover:text-[#754536]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>
    </section>
  );
}