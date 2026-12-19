import { lazy, Suspense, useEffect, useState } from 'react'
import { LogOut } from 'lucide-react'
import AppShell from './components/layout/AppShell'
import PosLayout from './components/PosLayout'
import LoginPage from './pages/LoginPage'
import { logoutDemo } from './services/api'

const DesignSystemPreview = import.meta.env.DEV
  ? lazy(() => import('./pages/DesignSystemPreview'))
  : null

const requireLogin =
  import.meta.env.PROD ||
  import.meta.env.VITE_DEMO_AUTH_ENABLED === 'true'

export default function App() {
  const [authenticated, setAuthenticated] = useState(!requireLogin)

  useEffect(() => {
    function handleUnauthorized() {
      logoutDemo()
      setAuthenticated(false)
    }

    window.addEventListener('demo:unauthorized', handleUnauthorized)

    return () => {
      window.removeEventListener('demo:unauthorized', handleUnauthorized)
    }
  }, [])

  const showDesignSystem =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search)
      .get('preview') === 'design-system'

  if (showDesignSystem && DesignSystemPreview) {
    return (
      <Suspense
        fallback={
          <p className="p-6 text-text-secondary">
            Memuat design system...
          </p>
        }
      >
        <DesignSystemPreview />
      </Suspense>
    )
  }

  if (requireLogin && !authenticated) {
    return (
      <LoginPage
        onSuccess={() => setAuthenticated(true)}
      />
    )
  }

  function handleLogout() {
    logoutDemo()
    setAuthenticated(false)
  }

  return (
    <>
      {requireLogin && (
        <div className="flex items-center justify-between gap-3 border-b border-border bg-primary-soft px-4 py-2">
          <span className="text-caption font-semibold text-primary">
            Sesi demo Capstone
          </span>

          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-9 items-center gap-2 rounded-control px-3 text-label font-semibold text-primary hover:bg-surface"
          >
            <LogOut size={16} aria-hidden="true" />
            Keluar
          </button>
        </div>
      )}

      <AppShell>
        <PosLayout />
      </AppShell>
    </>
  )
}
