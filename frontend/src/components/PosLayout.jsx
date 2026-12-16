
import { useEffect, useRef, useState } from 'react';
import {
  SearchX,
  ShoppingCart,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

import CartSidebar from './CartSidebar';
import ProductSearch from './ProductSearch';
import ProductCard from './ProductCard';
import AiOrderModal from './AiOrderModal';

import CheckoutPage from '../pages/CheckoutPage';
import TransactionSuccessPage from '../pages/TransactionSuccessPage';

import { PRODUCTS } from '../data/products';
import { formatRupiah } from '../utils/formatRupiah';

export default function PosLayout() {
  // ========================================
  // 1. STATE APLIKASI
  // ========================================

  const [cart, setCart] = useState([]);

  const [searchQuery, setSearchQuery] = useState('');

  const [selectedCategory, setSelectedCategory] =
    useState('Semua');

  const [isAiModalOpen, setIsAiModalOpen] =
    useState(false);

  const [isCartOpen, setIsCartOpen] =
    useState(false);

  const [isCheckoutOpen, setIsCheckoutOpen] =
    useState(false);

  const [orderNote, setOrderNote] =
    useState('');

  const [completedTransaction, setCompletedTransaction] =
    useState(null);

  const cartDialogRef = useRef(null);

  // ========================================
  // 2. FUNGSI KERANJANG
  // ========================================

  const addToCart = (product) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find(
        (item) => item.id === product.id
      );

      if (existingItem) {
        return prevCart.map((item) =>
          item.id === product.id
            ? { ...item, qty: item.qty + 1 }
            : item
        );
      }

      return [
        ...prevCart,
        {
          ...product,
          qty: 1,
        },
      ];
    });
  };

  const decreaseQty = (id) => {
    setCart((prevCart) =>
      prevCart
        .map((item) =>
          item.id === id
            ? { ...item, qty: item.qty - 1 }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart((prevCart) =>
      prevCart.filter((item) => item.id !== id)
    );
  };

  // ========================================
  // 3. PERHITUNGAN KERANJANG
  // ========================================

  const totalItems = cart.reduce(
    (total, item) => total + item.qty,
    0
  );

  const totalBayar = cart.reduce(
    (total, item) => total + item.price * item.qty,
    0
  );

  // ========================================
  // 4. FILTER PRODUK
  // ========================================

  const filteredProducts = PRODUCTS.filter((product) => {
    const query = searchQuery.trim().toLowerCase();

    const searchableText = [
      product.name,
      product.variant,
      product.category,
    ]
      .join(' ')
      .toLowerCase();

    const matchSearch = searchableText.includes(query);

    const matchCategory =
      selectedCategory === 'Semua' ||
      product.category === selectedCategory;

    return matchSearch && matchCategory;
  });

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('Semua');
  };

  // ========================================
  // 5. MODAL TEMAN AI
  // ========================================

  const openAiModal = () => {
    setIsCartOpen(false);
    setIsAiModalOpen(true);
  };

  const importReviewedOrder = (items) => {
    if (!Array.isArray(items) || items.length === 0) {
      return;
    }

    // Validasi ulang data sebelum mengubah keranjang.
    const reviewedItems = items.map((entry) => ({
      product: PRODUCTS.find(
        (product) => product.id === entry.productId
      ),
      qty: entry.qty,
    }));

    const valid = reviewedItems.every(
      (entry) =>
        entry.product &&
        Number.isInteger(entry.qty) &&
        entry.qty >= 1 &&
        entry.qty <= 99
    );

    if (!valid) {
      return;
    }

    setCart((previousCart) => {
      const updatedCart = [...previousCart];

      reviewedItems.forEach(({ product, qty }) => {
        const existingIndex = updatedCart.findIndex(
          (item) => item.id === product.id
        );

        if (existingIndex >= 0) {
          updatedCart[existingIndex] = {
            ...updatedCart[existingIndex],
            qty: updatedCart[existingIndex].qty + qty,
          };
        } else {
          updatedCart.push({
            ...product,
            qty,
          });
        }
      });

      return updatedCart;
    });

    setIsAiModalOpen(false);
  };


  // ========================================
  // 6. CHECKOUT
  // ========================================

  const openCheckout = () => {
    if (cart.length === 0) {
      return;
    }

    setIsCartOpen(false);
    setIsAiModalOpen(false);
    setIsCheckoutOpen(true);
  };

  const closeCheckout = () => {
    setIsCheckoutOpen(false);
  };

  // ========================================
  // 7. PENYELESAIAN TRANSAKSI SIMULASI
  // ========================================

  const completeTransaction = (payment) => {
    // Tidak boleh menyelesaikan keranjang kosong.
    if (cart.length === 0 || totalBayar <= 0) {
      return;
    }

    // Nominal pembayaran harus sesuai total POS.
    if (!payment || payment.total !== totalBayar) {
      return;
    }

    // Validasi pembayaran tunai.
    const validCash =
      payment.method === 'cash' &&
      Number.isSafeInteger(payment.cashReceived) &&
      payment.cashReceived >= totalBayar &&
      payment.change ===
        payment.cashReceived - totalBayar;

    // Validasi konfirmasi manual QRIS.
    const validQris =
      payment.method === 'qris' &&
      payment.qrisVerified === true;

    if (!validCash && !validQris) {
      return;
    }

    // Buat snapshot sebelum keranjang dikosongkan.
    const confirmedAt = new Date();

    const transaction = {
      id: `DEMO-${confirmedAt.getTime()}`,
      createdAt: confirmedAt.toISOString(),

      items: cart.map((item) => ({
        id: item.id,
        name: item.name,
        variant: item.variant,
        category: item.category,
        price: item.price,
        qty: item.qty,
      })),

      note: orderNote,
      total: totalBayar,
      payment: { ...payment },
    };

    // Simpan hasil simulasi ke state React.
    setCompletedTransaction(transaction);

    // Kosongkan keranjang setelah konfirmasi valid.
    setCart([]);
    setOrderNote('');
    setIsCheckoutOpen(false);
    setIsCartOpen(false);
  };

  // ========================================
  // 8. MULAI TRANSAKSI BARU
  // ========================================

  const startNewTransaction = () => {
    setCompletedTransaction(null);
    setCart([]);
    setOrderNote('');
    setSearchQuery('');
    setSelectedCategory('Semua');
    setIsCheckoutOpen(false);
    setIsCartOpen(false);
    setIsAiModalOpen(false);
  };

  // ========================================
  // 9. SINKRONISASI DIALOG KERANJANG
  // ========================================

  useEffect(() => {
    const dialog = cartDialogRef.current;

    if (!dialog) {
      return;
    }

    if (isCartOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isCartOpen && dialog.open) {
      dialog.close();
    }
  }, [isCartOpen]);

  // ========================================
  // 10. RESPONSIVE CART
  // ========================================

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      '(min-width: 1280px)'
    );

    const handleResize = (event) => {
      if (event.matches) {
        setIsCartOpen(false);
      }
    };

    mediaQuery.addEventListener(
      'change',
      handleResize
    );

    return () => {
      mediaQuery.removeEventListener(
        'change',
        handleResize
      );
    };
  }, []);

  // ========================================
  // 11. PROPS KERANJANG
  // ========================================

  const cartProps = {
    cart,
    onIncrease: addToCart,
    onDecrease: decreaseQty,
    onRemove: removeFromCart,
    onOpenAi: openAiModal,
    onCheckout: openCheckout,
  };

  // ========================================
  // 12. HALAMAN TRANSAKSI SELESAI
  // ========================================

  if (completedTransaction) {
    return (
      <TransactionSuccessPage
        transaction={completedTransaction}
        onNewSale={startNewTransaction}
      />
    );
  }

  // ========================================
  // 13. HALAMAN CHECKOUT
  // ========================================

  if (isCheckoutOpen) {
    return (
      <CheckoutPage
        cart={cart}
        note={orderNote}
        onNoteChange={setOrderNote}
        onBack={closeCheckout}
        onComplete={completeTransaction}
      />
    );
  }

  // ========================================
  // 14. HALAMAN POS UTAMA
  // ========================================

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#F7F7F5]">
      <div className="grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-4 p-3 sm:p-5 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_380px]">

        {/* KATALOG PRODUK */}
        <section
          aria-label="Katalog produk"
          className="flex min-h-0 min-w-0 flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#25282B]">
                Katalog Produk
              </h2>

              <p className="mt-1 text-sm text-[#60666D]">
                Pilih menu untuk membuat pesanan.
              </p>
            </div>

            <button
              type="button"
              onClick={openAiModal}
              className="flex min-h-11 items-center gap-2 rounded-lg bg-[#F5E5E8] px-4 py-2 text-sm font-semibold text-[#754536] transition hover:bg-[#EED8DD] xl:hidden"
            >
              <Sparkles
                size={18}
                aria-hidden="true"
              />
              Teman AI
            </button>
          </div>

          {/* PENCARIAN DAN FILTER */}
          <ProductSearch
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
          />

          <div className="flex items-center justify-between gap-2">
            <p
              aria-live="polite"
              className="text-xs font-medium text-[#60666D]"
            >
              {filteredProducts.length} produk ditemukan
            </p>

            <span className="text-xs text-[#60666D]">
              Katalog menu
            </span>
          </div>

          {/* GRID PRODUK */}
          {filteredProducts.length > 0 ? (
            <div className="grid min-w-0 grid-cols-2 content-start gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-3 2xl:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAdd={addToCart}
                />
              ))}
            </div>
          ) : (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-[#DCE1E5] bg-white p-6 text-center">
              <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-[#F5E5E8] text-[#754536]">
                <SearchX
                  size={30}
                  aria-hidden="true"
                />
              </div>

              <h3 className="font-bold text-[#25282B]">
                Produk tidak ditemukan
              </h3>

              <p className="mt-2 text-sm text-[#60666D]">
                Coba kata kunci atau kategori lainnya.
              </p>

              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 min-h-11 rounded-lg bg-[#754536] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#5A2F21]"
              >
                Reset pencarian
              </button>
            </div>
          )}
        </section>

        {/* KERANJANG DESKTOP */}
        <div className="hidden min-w-0 xl:block">
          <div className="sticky top-0 h-[calc(100dvh-7rem)] min-h-96">
            <CartSidebar {...cartProps} />
          </div>
        </div>

        {/* RINGKASAN KERANJANG TABLET DAN MOBILE */}
        <div className="sticky bottom-0 z-10 min-w-0 self-end rounded-xl border border-[#DCE1E5] bg-white p-3 shadow-lg xl:hidden">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="flex min-h-12 w-full items-center justify-between gap-3 rounded-lg bg-[#754536] px-3 py-3 text-white sm:px-4"
          >
            <div className="flex min-w-0 items-center gap-2">
              <ShoppingCart
                size={21}
                className="shrink-0"
                aria-hidden="true"
              />

              <div className="min-w-0 text-left">
                <p className="text-sm font-semibold">
                  Lihat keranjang
                </p>

                <p className="text-xs text-white/80">
                  {totalItems} item
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="text-sm font-bold tabular-nums">
                {formatRupiah(totalBayar)}
              </span>

              <ArrowRight
                size={17}
                aria-hidden="true"
              />
            </div>
          </button>
        </div>
      </div>

      {/* DIALOG KERANJANG TABLET DAN MOBILE */}
      <dialog
        ref={cartDialogRef}
        aria-label="Keranjang pesanan"
        onCancel={() => setIsCartOpen(false)}
        onClose={() => setIsCartOpen(false)}
        onClick={(event) => {
          if (
            event.target === event.currentTarget
          ) {
            setIsCartOpen(false);
          }
        }}
        className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-none w-full max-w-none overflow-hidden rounded-t-2xl border-0 bg-transparent p-0 backdrop:bg-black/40 sm:inset-y-0 sm:right-0 sm:left-auto sm:w-[420px] sm:rounded-none"
      >
        <div className="h-[85dvh] sm:h-dvh">
          <CartSidebar
            {...cartProps}
            onClose={() => setIsCartOpen(false)}
          />
        </div>
      </dialog>

      {/* MODAL TEMAN AI */}
      {isAiModalOpen && (
        <AiOrderModal
          onClose={() => setIsAiModalOpen(false)}
          onImport={importReviewedOrder}
        />
      )}
    </div>
  );
}
