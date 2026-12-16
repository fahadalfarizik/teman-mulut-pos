
import {
  cloneElement,
  isValidElement,
  useCallback,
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
import AiAssistantPage from '../../pages/AiAssistantPage'
import SettingsPage from '../../pages/SettingsPage'

export default function AppShell({ children }) {
  const [activePage, setActivePage] = useState('pos')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Transaksi demo disimpan selama sesi React aktif.
  const [sessionTransactions, setSessionTransactions] =
    useState([])

  // Penghubung impor hasil Teman AI ke keranjang POS.
  const [aiImporter, setAiImporter] = useState(null)

  const registerAiImporter = useCallback((importer) => {
    setAiImporter(() => importer)

    return () => {
      setAiImporter((current) =>
        current === importer ? null : current
      )
    }
  }, [])

  const currentPage = getNavigationItem(activePage)

  function navigate(pageId) {
    setActivePage(pageId)
    setMobileMenuOpen(false)
  }

  function handleAiImport(items) {
    if (typeof aiImporter !== 'function') {
      return false
    }

    const imported = aiImporter(items)

    if (!imported) {
      return false
    }

    navigate('pos')
    return true
  }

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

    window.addEventListener('keydown', handleEscape)

    return () => {
      window.removeEventListener(
        'keydown',
        handleEscape
      )
    }
  }, [mobileMenuOpen])

  const isPosPage = activePage === 'pos'
  const isDashboardPage = activePage === 'dashboard'
  const isProductPage = activePage === 'products'
  const isTransactionPage = activePage === 'transactions'
  const isAnalyticsPage = activePage === 'analytics'
  const isAiPage = activePage === 'ai'
  const isSettingsPage = activePage === 'settings'

  const isPlaceholderPage =
    !isPosPage &&
    !isDashboardPage &&
    !isProductPage &&
    !isTransactionPage &&
    !isAnalyticsPage &&
    !isAiPage &&
    !isSettingsPage

  // POS tetap mounted agar cart tidak hilang
  // ketika berpindah ke halaman lain.
  const posContent = isValidElement(children)
    ? cloneElement(children, {
        onTransactionComplete: recordTransaction,
        onRegisterAiImporter: registerAiImporter,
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
          {/* KASIR POS */}
          <div className={isPosPage ? '' : 'hidden'}>
            {posContent}
          </div>

          {/* DASHBOARD */}
          {isDashboardPage && (
            <DashboardPage />
          )}

          {/* PRODUK */}
          {isProductPage && (
            <ProductManagementPage />
          )}

          {/* RIWAYAT TRANSAKSI */}
          {isTransactionPage && (
            <TransactionHistoryPage
              transactions={sessionTransactions}
            />
          )}

          {/* ANALITIK */}
          {isAnalyticsPage && (
            <AnalyticsPage
              transactions={sessionTransactions}
            />
          )}

          {/* TEMAN AI */}
          {isAiPage && (
            <AiAssistantPage
              onImport={handleAiImport}
              onGoToPos={() => navigate('pos')}
            />
          )}

          {/* PENGATURAN */}
          {isSettingsPage && (
            <SettingsPage
              transactions={sessionTransactions}
              onNavigate={navigate}
            />
          )}

          {/* HALAMAN YANG BELUM TERSEDIA */}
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
