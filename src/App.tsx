import { RouterProvider } from 'react-router-dom'
import { AppErrorBoundary } from '@/components/errors/AppErrorBoundary'
import { appRouter } from '@/routes/app-router'

const App = () => {
  return (
    <AppErrorBoundary>
      <RouterProvider router={appRouter} />
    </AppErrorBoundary>
  )
}

export default App
