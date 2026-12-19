
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import {
  AlertCircle,
  ArrowRight,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  SearchX,
  ShoppingCart,
  Sparkles,
} from 'lucide-react'

import CartSidebar from './CartSidebar'
import ProductSearch from './ProductSearch'
import ProductCard from './ProductCard'
import AiOrderModal from './AiOrderModal'

import CheckoutPage from '../pages/CheckoutPage'
import TransactionSuccessPage from '../pages/TransactionSuccessPage'

import {
  createTransaction,
  fetchProducts,
  getApiErrorMessage,
} from '../services/api'
import { formatRupiah } from '../utils/formatRupiah'
import {
  getProductCategories,
  resolveProductCategory,
  filterCatalogProducts,
} from '../utils/productCatalog'

function getCartIssues(cart, products) {
  const issues = []

  for (const item of cart) {
    const current = products.find(
      (product) => product.id === item.id
    )

    if (!current) {
      issues.push(
        `${item.name} (${item.variant}) tidak tersedia pada katalog terbaru.`
      )
      continue
    }

    if (item.price !== current.price) {
      issues.push(
        `Harga ${item.name} (${item.variant}) berubah dari ${formatRupiah(item.price)} menjadi ${formatRupiah(current.price)}.`
      )
    }

    if (item.qty > current.stock) {
      issues.push(
        `Stok ${item.name} (${item.variant}) hanya ${current.stock}, tetapi keranjang berisi ${item.qty}.`
      )
    }
  }

  return issues
}

export default function PosLayout({
  onTransactionComplete,
  onRegisterAiImporter,
}) {
  const [products, setProducts] = useState([])
  const [productsLoading, setProductsLoading] =
    useState(true)
  const [productsError, setProductsError] =
    useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const [cart, setCart] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] =
    useState('Semua')
  const [isAiModalOpen, setIsAiModalOpen] =
    useState(false)
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [isCheckoutOpen, setIsCheckoutOpen] =
    useState(false)
  const [orderNote, setOrderNote] = useState('')
  const [completedTransaction, setCompletedTransaction] =
    useState(null)

  const [isDesktopCartVisible, setIsDesktopCartVisible] =
    useState(true)
  const [cartNotice, setCartNotice] = useState('')
  const [checkoutChecking, setCheckoutChecking] =
    useState(false)

  const cartDialogRef = useRef(null)
  const checkoutLockRef = useRef(false)
  const transactionLockRef = useRef(false)

  // KATALOG POSTGRESQL
  useEffect(() => {
    let active = true

    async function loadProducts() {
      try {
        const result = await fetchProducts()

        if (!active) return

        setProducts(result)
        setSelectedCategory((previous) =>
          resolveProductCategory(
            previous,
            getProductCategories(result),
          )
        )
        setProductsError('')
      } catch (error) {
        if (!active) return

        setProducts([])
        setProductsError(
          getApiErrorMessage(error)
        )
      } finally {
        if (active) {
          setProductsLoading(false)
        }
      }
    }

    loadProducts()

    return () => {
      active = false
    }
  }, [refreshKey])

  function refreshProducts() {
    if (productsLoading || checkoutChecking) {
      return
    }

    setProductsLoading(true)
    setProductsError('')
    setCartNotice('')
    setRefreshKey((previous) => previous + 1)
  }

  // KERANJANG
  function addToCart(product) {
    if (productsLoading || productsError) {
      return
    }

    const current = products.find(
      (item) => item.id === product.id
    )

    if (!current) {
      setCartNotice(
        'Produk tidak tersedia pada katalog backend.'
      )
      return
    }

    const existingQty =
      cart.find((item) => item.id === current.id)
        ?.qty ?? 0

    if (existingQty >= current.stock) {
      setCartNotice(
        `Stok ${current.name} (${current.variant}) tidak mencukupi.`
      )
      return
    }

    setCartNotice('')

    setCart((previous) => {
      const existing = previous.find(
        (item) => item.id === current.id
      )

      if (existing) {
        return previous.map((item) =>
          item.id === current.id
            ? {
                ...current,
                qty: item.qty + 1,
              }
            : item
        )
      }

      return [
        ...previous,
        { ...current, qty: 1 },
      ]
    })
  }

  function decreaseQty(id) {
    setCartNotice('')

    setCart((previous) =>
      previous
        .map((item) =>
          item.id === id
            ? { ...item, qty: item.qty - 1 }
            : item
        )
        .filter((item) => item.qty > 0)
    )
  }

  function removeFromCart(id) {
    setCartNotice('')

    setCart((previous) =>
      previous.filter((item) => item.id !== id)
    )
  }

  const totalItems = cart.reduce(
    (sum, item) => sum + item.qty,
    0
  )

  const totalBayar = cart.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  )

  const cartIssues =
    !productsLoading && !productsError
      ? getCartIssues(cart, products)
      : []

  function synchronizeCart() {
    if (productsLoading || productsError) {
      return
    }

    setCart((previous) =>
      previous.map((item) => {
        const current = products.find(
          (product) => product.id === item.id
        )

        return current
          ? {
              ...current,
              qty: item.qty,
            }
          : item
      })
    )

    setCartNotice(
      'Informasi harga dan stok diperbarui. Periksa kembali jumlah pesanan sebelum checkout.'
    )
  }

  const visibleCart = cart.map((item) => {
    const current = products.find(
      (product) => product.id === item.id
    )

    return {
      ...item,
      stock:
        !productsLoading && !productsError
          ? current?.stock ?? 0
          : 0,
    }
  })

  // FILTER KATALOG
  const categories = getProductCategories(products)

  const activeCategory = resolveProductCategory(
    selectedCategory,
    categories,
  )

  const filteredProducts = filterCatalogProducts(
    products,
    searchQuery,
    activeCategory,
  )

  function resetFilters() {
    setSearchQuery('')
    setSelectedCategory('Semua')
  }

  // TEMAN AI
  function openAiModal() {
    setIsCartOpen(false)
    setIsAiModalOpen(true)
  }

  const importReviewedOrder = useCallback(
    (items) => {
      if (
        productsLoading ||
        productsError ||
        !Array.isArray(items) ||
        items.length === 0
      ) {
        setCartNotice(
          'Katalog backend belum siap. Muat ulang produk terlebih dahulu.'
        )
        return false
      }

      const quantities = new Map()

      for (const entry of items) {
        if (
          typeof entry.productId !== 'string' ||
          !Number.isInteger(entry.qty) ||
          entry.qty < 1 ||
          entry.qty > 99
        ) {
          setCartNotice(
            'Produk atau jumlah hasil impor AI tidak valid.'
          )
          return false
        }

        quantities.set(
          entry.productId,
          (quantities.get(entry.productId) ?? 0) +
            entry.qty
        )
      }

      const nextCart = [...cart]

      for (const [productId, qty] of quantities) {
        const product = products.find(
          (item) => item.id === productId
        )

        if (!product) {
          setCartNotice(
            `SKU ${productId} tidak tersedia di backend.`
          )
          return false
        }

        const existingIndex = nextCart.findIndex(
          (item) => item.id === productId
        )

        const existingQty =
          existingIndex >= 0
            ? nextCart[existingIndex].qty
            : 0

        if (existingQty + qty > product.stock) {
          setCartNotice(
            `Stok ${product.name} (${product.variant}) tidak mencukupi untuk impor AI.`
          )
          return false
        }

        if (existingIndex >= 0) {
          nextCart[existingIndex] = {
            ...product,
            qty: existingQty + qty,
          }
        } else {
          nextCart.push({
            ...product,
            qty,
          })
        }
      }

      setCart(nextCart)
      setCartNotice('')
      setIsAiModalOpen(false)

      return true
    },
    [cart, products, productsLoading, productsError]
  )

  useEffect(() => {
    if (
      typeof onRegisterAiImporter !== 'function'
    ) {
      return
    }

    return onRegisterAiImporter(
      importReviewedOrder
    )
  }, [
    onRegisterAiImporter,
    importReviewedOrder,
  ])

  // PEMERIKSAAN SEBELUM MEMBUKA CHECKOUT
  async function openCheckout() {
    if (
      checkoutLockRef.current ||
      transactionLockRef.current ||
      cart.length === 0 ||
      productsLoading ||
      productsError
    ) {
      return
    }

    if (cartIssues.length > 0) {
      setCartNotice(
        'Periksa perubahan harga dan stok sebelum checkout.'
      )
      return
    }

    checkoutLockRef.current = true
    setCheckoutChecking(true)
    setCartNotice('')

    try {
      const latestProducts = await fetchProducts()
      const latestIssues = getCartIssues(
        cart,
        latestProducts
      )

      setProducts(latestProducts)
      setSelectedCategory((previous) =>
        resolveProductCategory(
          previous,
          getProductCategories(latestProducts),
        )
      )
      setProductsError('')

      if (latestIssues.length > 0) {
        setCartNotice(
          'Katalog berubah sejak terakhir dimuat. Periksa perubahan harga dan stok sebelum checkout.'
        )
        return
      }

      setIsCartOpen(false)
      setIsAiModalOpen(false)
      setIsCheckoutOpen(true)
    } catch (error) {
      setCartNotice(
        `Checkout dibatalkan: ${getApiErrorMessage(error)}`
      )
    } finally {
      checkoutLockRef.current = false
      setCheckoutChecking(false)
    }
  }

  function closeCheckout() {
    if (transactionLockRef.current) {
      return
    }

    setIsCheckoutOpen(false)
  }

  // TRANSAKSI POSTGRESQL
  async function completeTransaction(payment) {
    if (transactionLockRef.current) {
      return
    }

    if (
      cart.length === 0 ||
      totalBayar <= 0 ||
      !payment ||
      payment.total !== totalBayar
    ) {
      throw new Error(
        'Data pesanan tidak valid. Periksa keranjang sebelum melanjutkan.'
      )
    }

    const validCash =
      payment.method === 'cash' &&
      Number.isSafeInteger(payment.cashReceived) &&
      payment.cashReceived >= totalBayar &&
      payment.change ===
        payment.cashReceived - totalBayar

    const validQris =
      payment.method === 'qris' &&
      payment.qrisVerified === true

    if (!validCash && !validQris) {
      throw new Error(
        'Konfirmasi pembayaran belum valid.'
      )
    }

    transactionLockRef.current = true

    try {
      let saved

      // Hanya kegagalan request API yang ditangani
      // sebagai kegagalan atau ketidakpastian backend.
      try {
        saved = await createTransaction(
          cart,
          payment.method
        )
      } catch (error) {
        const status = error?.response?.status

        // Penolakan eksplisit dari backend.
        if (
          status >= 400 &&
          status < 500 &&
          status !== 408
        ) {
          throw new Error(
            getApiErrorMessage(error),
            { cause: error }
          )
        }

        // Timeout, koneksi putus, HTTP 5xx, atau
        // respons tidak valid: hasil belum pasti.
        const uncertainError = new Error(
          'Status penyimpanan transaksi belum dapat dipastikan. Jangan kirim ulang pesanan ini sebelum memeriksa riwayat PostgreSQL.',
          { cause: error }
        )

        uncertainError.transactionOutcomeUnknown = true
        throw uncertainError
      }

      const responseValid =
        typeof saved?.id === 'string' &&
        saved.id.trim().length > 0 &&
        typeof saved.createdAt === 'string' &&
        Number.isSafeInteger(saved.total) &&
        saved.total > 0 &&
        Array.isArray(saved.items) &&
        saved.items.length === cart.length &&
        saved.items.every(
          (item) =>
            typeof item.sku === 'string' &&
            typeof item.name === 'string' &&
            Number.isSafeInteger(item.qty) &&
            item.qty > 0 &&
            Number.isSafeInteger(item.price) &&
            item.price >= 0 &&
            Number.isSafeInteger(item.subtotal)
        ) &&
        saved.payment?.method === payment.method &&
        saved.payment?.status === 'paid'

      if (!responseValid) {
        const uncertainError = new Error(
          'Backend merespons, tetapi rincian transaksi tidak lengkap. Periksa riwayat PostgreSQL sebelum mencoba kembali.'
        )

        uncertainError.transactionOutcomeUnknown = true
        throw uncertainError
      }

      // Semua nilai resmi diambil dari respons API.
      const transaction = {
        id: saved.id,
        createdAt: saved.createdAt,
        items: saved.items.map((item) => {
          const original = cart.find(
            (entry) => entry.id === item.sku
          )

          return {
            id: item.sku,
            sku: item.sku,
            name: item.name,
            variant: item.variant,
            category: original?.category ?? '',
            price: item.price,
            qty: item.qty,
            subtotal: item.subtotal,
          }
        }),
        total: saved.total,
        payment: {
          method: saved.payment.method,
          status: saved.payment.status,

          // Informasi lokal, belum disimpan di DB.
          cashReceived:
            payment.method === 'cash'
              ? payment.cashReceived
              : null,

          change:
            payment.method === 'cash'
              ? payment.cashReceived - saved.total
              : null,

          qrisVerified:
            payment.method === 'qris'
              ? payment.qrisVerified
              : false,
        },
        channel: saved.channel,
        note: '',
        noteNotSaved: orderNote.trim().length > 0,
        priceChanged: saved.total !== totalBayar,
      }

      // Mulai dari sini transaksi SUDAH sukses
      // di backend. Jangan masukkan pembaruan UI
      // ke dalam catch request API.
      setCompletedTransaction(transaction)
      setCart([])
      setOrderNote('')
      setIsCheckoutOpen(false)
      setIsCartOpen(false)
      setCartNotice('')

      // Kegagalan pembaruan riwayat sesi tidak boleh
      // mengubah status transaksi PostgreSQL.
      if (
        typeof onTransactionComplete === 'function'
      ) {
        try {
          onTransactionComplete(transaction)
        } catch (error) {
          console.error(
            'Transaksi tersimpan, tetapi riwayat sesi gagal diperbarui:',
            error
          )
        }
      }
    } finally {
      transactionLockRef.current = false
    }
  }


  function startNewTransaction() {
    setCompletedTransaction(null)
    setCart([])
    setCartNotice('')
    setOrderNote('')
    setSearchQuery('')
    setSelectedCategory('Semua')
    setIsCheckoutOpen(false)
    setIsCartOpen(false)
    setIsAiModalOpen(false)

    refreshProducts()
  }

  // DIALOG KERANJANG MOBILE DAN TABLET
  useEffect(() => {
    const dialog = cartDialogRef.current

    if (!dialog) return

    if (isCartOpen && !dialog.open) {
      dialog.showModal()
    } else if (!isCartOpen && dialog.open) {
      dialog.close()
    }
  }, [isCartOpen])

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      '(min-width: 1280px)'
    )

    const handleResize = (event) => {
      if (event.matches) {
        setIsCartOpen(false)
      }
    }

    mediaQuery.addEventListener(
      'change',
      handleResize
    )

    return () => {
      mediaQuery.removeEventListener(
        'change',
        handleResize
      )
    }
  }, [])

  function toggleDesktopCart() {
    setIsDesktopCartVisible(
      (previous) => !previous
    )
  }

  const cartProps = {
    cart: visibleCart,
    onIncrease: addToCart,
    onDecrease: decreaseQty,
    onRemove: removeFromCart,
    onOpenAi: openAiModal,
    onCheckout: openCheckout,
  }

  if (completedTransaction) {
    return (
      <TransactionSuccessPage
        transaction={completedTransaction}
        onNewSale={startNewTransaction}
      />
    )
  }

  if (isCheckoutOpen) {
    return (
      <CheckoutPage
        cart={cart}
        note={orderNote}
        onNoteChange={setOrderNote}
        onBack={closeCheckout}
        onComplete={completeTransaction}
      />
    )
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
      <div
        className={`grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-4 p-3 sm:p-5 ${
          isDesktopCartVisible
            ? 'xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_380px]'
            : 'xl:grid-cols-1'
        }`}
      >
        <section
          aria-label="Katalog produk"
          className="flex min-h-0 min-w-0 flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-text-primary">
                Katalog Produk
              </h2>

              <p className="mt-1 text-sm text-text-secondary">
                Produk dan stok dari backend PostgreSQL.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={refreshProducts}
                disabled={
                  productsLoading ||
                  checkoutChecking
                }
                className="flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-semibold text-primary transition hover:border-primary disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  aria-hidden="true"
                />
                Muat Ulang
              </button>

              <button
                type="button"
                onClick={openAiModal}
                className="flex min-h-11 items-center gap-2 rounded-lg bg-primary-soft px-4 py-2 text-sm font-semibold text-primary transition hover:bg-background xl:hidden"
              >
                <Sparkles
                  size={18}
                  aria-hidden="true"
                />
                Teman AI
              </button>

              <button
                type="button"
                onClick={toggleDesktopCart}
                aria-pressed={isDesktopCartVisible}
                aria-controls="desktop-cart-panel"
                className="hidden min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-primary transition hover:border-primary hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary xl:inline-flex"
              >
                {isDesktopCartVisible ? (
                  <>
                    <PanelRightClose
                      size={19}
                      aria-hidden="true"
                    />
                    Sembunyikan Keranjang
                  </>
                ) : (
                  <>
                    <PanelRightOpen
                      size={19}
                      aria-hidden="true"
                    />
                    Tampilkan Keranjang

                    {totalItems > 0 && (
                      <span className="rounded-full bg-primary-soft px-2 py-0.5 text-xs font-bold text-primary">
                        {totalItems}
                      </span>
                    )}
                  </>
                )}
              </button>
            </div>
          </div>

          {cartNotice && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-warning bg-surface p-3 text-sm text-text-primary"
            >
              <AlertCircle
                size={18}
                className="shrink-0 text-warning"
                aria-hidden="true"
              />
              {cartNotice}
            </div>
          )}

          {productsError && (
            <div
              role="alert"
              className="rounded-xl border border-danger bg-surface p-4"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  size={20}
                  className="shrink-0 text-danger"
                  aria-hidden="true"
                />

                <div>
                  <h3 className="font-bold text-text-primary">
                    Gagal memuat katalog
                  </h3>

                  <p className="mt-1 text-sm text-text-secondary">
                    {productsError}
                  </p>

                  <p className="mt-2 text-xs text-text-secondary">
                    Data demo tidak digunakan sebagai pengganti backend.
                  </p>
                </div>
              </div>
            </div>
          )}

          {cartIssues.length > 0 && (
            <div
              role="alert"
              className="space-y-3 rounded-xl border border-warning bg-surface p-4"
            >
              <div className="flex items-start gap-2">
                <AlertCircle
                  size={20}
                  className="shrink-0 text-warning"
                  aria-hidden="true"
                />

                <div>
                  <h3 className="font-bold text-text-primary">
                    Keranjang perlu diperiksa
                  </h3>

                  <p className="mt-1 text-xs text-text-secondary">
                    Ada perbedaan antara keranjang dan
                    katalog PostgreSQL terbaru.
                  </p>
                </div>
              </div>

              <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-text-secondary">
                {cartIssues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>

              <button
                type="button"
                onClick={synchronizeCart}
                className="min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
              >
                Perbarui Informasi Keranjang
              </button>

              <p className="text-xs text-text-secondary">
                Jumlah pesanan tidak dikurangi
                secara otomatis. Jika stok tidak
                cukup, kurangi jumlah atau hapus
                produk dari keranjang.
              </p>
            </div>
          )}

          {checkoutChecking && (
            <p
              role="status"
              className="rounded-lg bg-primary-soft p-3 text-sm font-medium text-primary"
            >
              Memeriksa stok dan harga terbaru
              sebelum checkout...
            </p>
          )}

          <ProductSearch
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            categories={categories}
            selectedCategory={activeCategory}
            setSelectedCategory={setSelectedCategory}
          />

          <div className="flex items-center justify-between gap-2">
            <p
              aria-live="polite"
              className="text-xs font-medium text-text-secondary"
            >
              {productsLoading
                ? 'Memuat katalog dari server...'
                : productsError
                  ? 'Katalog tidak tersedia'
                  : `${filteredProducts.length} produk ditemukan`}
            </p>

            <span className="text-xs text-text-secondary">
              Katalog PostgreSQL
            </span>
          </div>

          {productsLoading ? (
            <div
              role="status"
              className="flex min-h-64 items-center justify-center rounded-xl border border-border bg-surface p-6 text-sm text-text-secondary"
            >
              Mengambil data produk dari backend...
            </div>
          ) : productsError ? (
            <div className="flex min-h-48 items-center justify-center rounded-xl border border-border bg-surface p-6">
              <button
                type="button"
                onClick={refreshProducts}
                className="min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
              >
                Coba Lagi
              </button>
            </div>
          ) : filteredProducts.length > 0 ? (
            <div
              className={`grid min-w-0 grid-cols-2 content-start gap-3 sm:grid-cols-3 lg:grid-cols-4 ${
                isDesktopCartVisible
                  ? 'xl:grid-cols-3 2xl:grid-cols-4'
                  : 'xl:grid-cols-4 2xl:grid-cols-5'
              }`}
            >
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAdd={addToCart}
                />
              ))}
            </div>
          ) : (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-border bg-surface p-6 text-center">
              <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-primary-soft text-primary">
                <SearchX
                  size={30}
                  aria-hidden="true"
                />
              </div>

              <h3 className="font-bold text-text-primary">
                Produk tidak ditemukan
              </h3>

              <p className="mt-2 text-sm text-text-secondary">
                Coba kata kunci atau kategori lainnya.
              </p>

              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:bg-primary-hover"
              >
                Reset pencarian
              </button>
            </div>
          )}
        </section>

        <aside
          id="desktop-cart-panel"
          aria-label="Panel keranjang desktop"
          className={
            isDesktopCartVisible
              ? 'hidden min-w-0 xl:block'
              : 'hidden'
          }
        >
          <div className="sticky top-0 h-[calc(100dvh-7rem)] min-h-96">
            <CartSidebar {...cartProps} />
          </div>
        </aside>

        <div className="sticky bottom-0 z-10 min-w-0 self-end rounded-xl border border-border bg-surface p-3 shadow-lg xl:hidden">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="flex min-h-12 w-full items-center justify-between gap-3 rounded-lg bg-primary px-3 py-3 text-on-primary sm:px-4"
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

                <p className="text-xs text-on-primary/80">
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

      <dialog
        ref={cartDialogRef}
        aria-label="Keranjang pesanan"
        onCancel={() => setIsCartOpen(false)}
        onClose={() => setIsCartOpen(false)}
        onClick={(event) => {
          if (
            event.target === event.currentTarget
          ) {
            setIsCartOpen(false)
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

      {isAiModalOpen && (
        <AiOrderModal
          onClose={() => setIsAiModalOpen(false)}
          onImport={importReviewedOrder}
        />
      )}
    </div>
  )
}
