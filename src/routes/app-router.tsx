import { createBrowserRouter, createRoutesFromElements, Route } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { HomePage } from '@/pages/home/HomePage'
import { NotFoundPage } from '@/pages/not-found/NotFoundPage'
import { PreferencesPage } from '@/pages/preferences/PreferencesPage'
import { RewriterTestPage } from '@/pages/test/RewriterTestPage'
import { WorkspacePage } from '@/pages/workspace/WorkspacePage'
import { RouteErrorBoundary } from '@/routes/route-error-boundary'

export const appRouter = createBrowserRouter(
  createRoutesFromElements(
    <Route path="/" element={<AppLayout />} errorElement={<RouteErrorBoundary />}>
      <Route index element={<HomePage />} />
      <Route path="workspace" element={<WorkspacePage />} />
      <Route path="preferences" element={<PreferencesPage />} />
      <Route path="test/rewriter" element={<RewriterTestPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>,
  ),
)
