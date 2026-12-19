
import { lazy, Suspense } from 'react'
import AppShell from './components/layout/AppShell'
import PosLayout from './components/PosLayout'

const DesignSystemPreview = import.meta.env.DEV
  ? lazy(() => import('./pages/DesignSystemPreview'))
  : null

export default function App() {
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

  return (
    <AppShell>
      <PosLayout />
    </AppShell>
  )
}
