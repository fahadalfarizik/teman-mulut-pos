
import { useEffect, useState } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import MobileNavigation from './MobileNavigation'
import { getNavigationItem } from './navigation'
import PlaceholderPage from '../../pages/PlaceholderPage'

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
        handleEscape,
      )
    }
  }, [mobileMenuOpen])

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
            Keep POS mounted when navigating to a
            placeholder so the existing local cart
            state is preserved.
          */}
          <div
            className={activePage === 'pos' ? '' : 'hidden'}
          >
            {children}
          </div>

          {activePage !== 'pos' && (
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
