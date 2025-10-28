import { Outlet } from 'react-router-dom'
import { AppFooter } from '@/components/layout/AppFooter'
import { AppHeader } from '@/components/layout/AppHeader'
import { PrivacyBanner } from '@/components/privacy/PrivacyBanner'

<<<<<<< HEAD
export const AppLayout = () => (
  <div className="min-h-screen bg-neutral-50 text-neutral-900">
    <AppHeader />
    <PrivacyBanner />
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6 lg:px-8">
      <Outlet />
    </main>
    <AppFooter />
  </div>
)
=======
export const AppLayout = () => {
  return (
    <div className="flex min-h-screen flex-col bg-[rgb(var(--bg-primary))] text-[rgb(var(--text-primary))] transition-colors">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 pb-12 pt-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      <AppFooter />
    </div>
  )
}
>>>>>>> main
