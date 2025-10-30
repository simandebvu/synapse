import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { AppErrorBoundary } from '@/components/errors/AppErrorBoundary'
import { ToastContainer } from '@/components/ui/ToastContainer'
import { ErrorToastIntegration } from '@/components/feedback/ErrorToastIntegration'
import { appRouter } from '@/routes/app-router'
import { loadPreferences } from '@/lib/storage/preferences'

const App = () => {
  // Apply theme on mount
  useEffect(() => {
    const prefs = loadPreferences()
    const theme = prefs.theme
    const root = document.documentElement

    if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      root.setAttribute('data-theme', prefersDark ? 'dark' : 'light')
    } else {
      root.setAttribute('data-theme', theme)
    }
  }, [])

  return (
    <AppErrorBoundary>
      <RouterProvider router={appRouter} />
      <ToastContainer />
      <ErrorToastIntegration />
    </AppErrorBoundary>
  )
}

export default App
