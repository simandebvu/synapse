import { createBrowserRouter, createRoutesFromElements, Route } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { HomePage } from '@/pages/home/HomePage'
import { NotFoundPage } from '@/pages/not-found/NotFoundPage'
import { PreferencesPage } from '@/pages/preferences/PreferencesPage'
import { WorkspacePage } from '@/pages/workspace/WorkspacePage'
import { DemosPage } from '@/pages/DemosPage'
import { RewriterTestPage } from '@/pages/test/RewriterTestPage'
import { TranslatorTestPage } from '@/pages/test/TranslatorTestPage'
import { PromptTestPage } from '@/pages/test/PromptTestPage'
import { ContentExtractionTest } from '@/pages/test/ContentExtractionTest'
import { PrivacyPolicyPage } from '@/pages/privacy/PrivacyPolicyPage'
import { DataManagementPage } from '@/pages/data/DataManagementPage'
import { RouteErrorBoundary } from '@/routes/route-error-boundary'

export const appRouter = createBrowserRouter(
  createRoutesFromElements(
    <Route path="/" element={<AppLayout />} errorElement={<RouteErrorBoundary />}>
      <Route index element={<HomePage />} />
      <Route path="workspace" element={<WorkspacePage />} />
      <Route path="preferences" element={<PreferencesPage />} />
      {/* Privacy & Data */}
      <Route path="privacy" element={<PrivacyPolicyPage />} />
      <Route path="data" element={<DataManagementPage />} />
      {/* Demos */}
      <Route path="demos" element={<DemosPage />} />
      <Route path="demos/rewriter" element={<RewriterTestPage />} />
      <Route path="demos/translator" element={<TranslatorTestPage />} />
      <Route path="demos/prompt" element={<PromptTestPage />} />
      {/* Legacy test routes (redirect to demos) */}
      <Route path="test/rewriter" element={<RewriterTestPage />} />
      <Route path="test/content-extraction" element={<ContentExtractionTest />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>,
  ),
)
