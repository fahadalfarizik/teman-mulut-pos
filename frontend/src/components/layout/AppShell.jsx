
import {
  cloneElement,
  isValidElement,
  useEffect,
  useState,
} from 'react'

import Sidebar from './Sidebar'
import Topbar from './Topbar'
import MobileNavigation from './MobileNavigation'
import { getNavigationItem } from './navigation'

import PlaceholderPage from '../../pages/PlaceholderPage'
import DashboardPage from '../../pages/DashboardPage'
import ProductManagementPage from '../../pages/ProductManagementPage'
import TransactionHistoryPage from '../../pages/TransactionHistoryPage'
import AnalyticsPage from '../../pages/AnalyticsPage'

export default function AppShell({ children }) {
  const [activePage, setActivePage] = useState('pos')

  const [mobileMenuOpen, setMobileMenuOpen] =
    useState(false)

  // Riwayat transaksi sementara.
  // Tidak menggunakan database atau localStorage.
  const [sessionTransactions, setSessionTransactions] =
    useState([])

  const currentPage = getNavigationItem(activePage)

  function navigate(pageId) {
    setActivePage(pageId)
    setMobileMenuOpen(false)
  }

  // Menerima snapshot transaksi dari PosLayout.
  function recordTransaction(transaction) {
    if (
      !transaction ||
      typeof transaction.id !== 'string' ||
      !Array.isArray(transaction.items) ||
      !Number.isSafeInteger(transaction.total) ||
      transaction.total <= 0 ||
      !['cash', 'qris'].includes(
        transaction.payment?.method
      )
    ) {
      return
    }

    setSessionTransactions((previous) => {
      // Hindari pencatatan ID yang sama dua kali.
      if (
        previous.some(
          (item) => item.id === transaction.id
        )
      ) {
        return previous
      }

      return [
        {
          ...transaction,
          payment: { ...transaction.payment },
          items: transaction.items.map(
            (item) => ({ ...item })
          ),
        },
        ...previous,
      ]
    })
  }

  useEffect(() => {
    if (!mobileMenuOpen) return

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false)
      }
    }

    window.addEventListener(
      'keydown',
      handleEscape
    )

    return () => {
      window.removeEventListener(
        'keydown',
        handleEscape
      )
    }
  }, [mobileMenuOpen])

  const isPosPage = activePage === 'pos'

  const isDashboardPage =
    activePage === 'dashboard'

  const isProductPage =
    activePage === 'products'

  const isTransactionPage =
    activePage === 'transactions'

  const isAnalyticsPage =
    activePage === 'analytics'

  const isPlaceholderPage =
    !isPosPage &&
    !isDashboardPage &&
    !isProductPage &&
    !isTransactionPage &&
    !isAnalyticsPage

  // Teruskan callback transaksi ke PosLayout.
  // POS tetap mounted saat navigasi berpindah.
  const posContent = isValidElement(children)
    ? cloneElement(children, {
        onTransactionComplete: recordTransaction,
      })
    : children

  return (
    <div className="flex min-h-screen w-full bg-background text-text-primary">
      <Sidebar
        activePage={activePage}
        onNavigate={navigate}
        mobileOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Topbar
          activePage={activePage}
          onOpenMenu={() => setMobileMenuOpen(true)}
        />

        <main
          id="main-content"
          className="min-w-0 flex-1 pb-18 md:pb-0"
        >
          {/*
            Pertahankan POS, cart, checkout,
            dan Teman AI saat navigasi.
          */}
          <div className={isPosPage ? '' : 'hidden'}>
            {posContent}
          </div>

          {/* DASHBOARD */}
          {isDashboardPage && (
            <DashboardPage />
          )}

          {/* MANAJEMEN PRODUK */}
          {isProductPage && (
            <ProductManagementPage />
          )}

          {/* RIWAYAT TRANSAKSI */}
          {isTransactionPage && (
            <TransactionHistoryPage
              transactions={sessionTransactions}
            />
          )}

          {/* ANALITIK SESI */}
          {isAnalyticsPage && (
            <AnalyticsPage
              transactions={sessionTransactions}
            />
          )}

          {/* HALAMAN YANG BELUM DIBUAT */}
          {isPlaceholderPage && (
            <PlaceholderPage
              title={currentPage.title}
              description={currentPage.description}
              onBack={() => navigate('pos')}
            />
          )}
        </main>

        <MobileNavigation
          activePage={activePage}
          onNavigate={navigate}
          onOpenMenu={() => setMobileMenuOpen(true)}
        />
      </div>
    </div>
  )
}
