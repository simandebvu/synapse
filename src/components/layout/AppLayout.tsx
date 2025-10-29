import { Outlet } from 'react-router-dom'
import { AppFooter } from '@/components/layout/AppFooter'
import { AppHeader } from '@/components/layout/AppHeader'
import { PrivacyBanner } from '@/components/privacy/PrivacyBanner'
import { HelpPanel } from '@/components/help/HelpPanel'
import { HelpPanelProvider, useHelpPanelContext } from '@/components/help/HelpPanelContext'
import { SkipLink } from '@/components/common/SkipLink'

const AppLayoutContent = () => {
  const { isOpen, topicId, closeHelp } = useHelpPanelContext()

  return (
    <div className="flex min-h-screen flex-col bg-[rgb(var(--bg-primary))] text-[rgb(var(--text-primary))] transition-colors">
      <SkipLink />
      <AppHeader />
      <PrivacyBanner />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 pb-12 pt-8 sm:px-6 lg:px-8"
      >
        <Outlet />
      </main>

      <AppFooter />

      {/* Help Panel */}
      <HelpPanel isOpen={isOpen} onClose={closeHelp} initialTopicId={topicId} />
    </div>
  )
}

export const AppLayout = () => {
  return (
    <HelpPanelProvider>
      <AppLayoutContent />
    </HelpPanelProvider>
  )
}
