
import { useEffect, useState } from 'react'

import Sidebar from './Sidebar'
import Topbar from './Topbar'
import MobileNavigation from './MobileNavigation'
import { getNavigationItem } from './navigation'

import PlaceholderPage from '../../pages/PlaceholderPage'
import DashboardPage from '../../pages/DashboardPage'
import ProductManagementPage from '../../pages/ProductManagementPage'

const PRODUCT_PAGE_IDS = [
  'products',
  'product',
  'produk',
  'menu',
  'catalog',
  'catalogue',
]

export default function AppShell({ children }) {
  const [activePage, setActivePage] = useState('pos')

  const [mobileMenuOpen, setMobileMenuOpen] =
    useState(false)

  const currentPage = getNavigationItem(activePage)

  function navigate(pageId) {
    setActivePage(pageId)
    setMobileMenuOpen(false)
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

  /*
    Mengakomodasi nama ID halaman Produk yang umum.
    Judul navigasi juga diperiksa agar halaman Produk
    tetap dapat dikenali bila ID-nya berbeda.
  */
  const isProductPage =
    !isPosPage &&
    !isDashboardPage &&
    (
      PRODUCT_PAGE_IDS.includes(activePage) ||
      /produk|katalog|menu/i.test(
        currentPage?.title ?? ''
      )
    )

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
            POS tetap mounted ketika pengguna
            membuka Dashboard atau halaman Produk.
            Cart dan state checkout tetap tersimpan
            selama aplikasi belum direfresh.
          */}
          <div className={isPosPage ? '' : 'hidden'}>
            {children}
          </div>

          {isDashboardPage && (
            <DashboardPage />
          )}

          {isProductPage && (
            <ProductManagementPage />
          )}

          {!isPosPage &&
            !isDashboardPage &&
            !isProductPage && (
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
