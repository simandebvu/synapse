import { Suspense, lazy } from 'react'
import { createBrowserRouter, createRoutesFromElements, Route } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { HomePage } from '@/pages/home/HomePage'
import { NotFoundPage } from '@/pages/not-found/NotFoundPage'
<<<<<<< HEAD
import { PreferencesPage } from '@/pages/preferences/PreferencesPage'
import { WorkspacePage } from '@/pages/workspace/WorkspacePage'
import { DemosPage } from '@/pages/DemosPage'
import { RewriterTestPage } from '@/pages/test/RewriterTestPage'
import { TranslatorTestPage } from '@/pages/test/TranslatorTestPage'
import { PromptTestPage } from '@/pages/test/PromptTestPage'
import { ContentExtractionTest } from '@/pages/test/ContentExtractionTest'
import { UnsupportedBrowserPage } from '@/pages/unsupported-browser/UnsupportedBrowserPage'
import { OriginTrialSetupPage } from '@/pages/setup/OriginTrialSetupPage'
=======
>>>>>>> main
import { RouteErrorBoundary } from '@/routes/route-error-boundary'

const WorkspacePage = lazy(() =>
  import('@/pages/workspace/WorkspacePage').then((mod) => ({ default: mod.WorkspacePage }))
)
const PreferencesPage = lazy(() =>
  import('@/pages/preferences/PreferencesPage').then((mod) => ({ default: mod.PreferencesPage }))
)
const DemosPage = lazy(() =>
  import('@/pages/DemosPage').then((mod) => ({ default: mod.DemosPage }))
)
const RewriterTestPage = lazy(() =>
  import('@/pages/test/RewriterTestPage').then((mod) => ({ default: mod.RewriterTestPage }))
)
const TranslatorTestPage = lazy(() =>
  import('@/pages/test/TranslatorTestPage').then((mod) => ({ default: mod.TranslatorTestPage }))
)
const PromptTestPage = lazy(() =>
  import('@/pages/test/PromptTestPage').then((mod) => ({ default: mod.PromptTestPage }))
)
const ContentExtractionTest = lazy(() =>
  import('@/pages/test/ContentExtractionTest').then((mod) => ({
    default: mod.ContentExtractionTest,
  }))
)
const PrivacyPolicyPage = lazy(() =>
  import('@/pages/privacy/PrivacyPolicyPage').then((mod) => ({
    default: mod.PrivacyPolicyPage,
  }))
)
const DataManagementPage = lazy(() =>
  import('@/pages/data/DataManagementPage').then((mod) => ({
    default: mod.DataManagementPage,
  }))
)

const RouteFallback = (
  <div className="flex min-h-[50vh] items-center justify-center text-sm text-neutral-500">
    Loading experience...
  </div>
)

export const appRouter = createBrowserRouter(
  createRoutesFromElements(
    <Route path="/" element={<AppLayout />} errorElement={<RouteErrorBoundary />}>
      <Route index element={<HomePage />} />
<<<<<<< HEAD
      <Route path="workspace" element={<WorkspacePage />} />
      <Route path="preferences" element={<PreferencesPage />} />
      {/* Browser Compatibility */}
      <Route path="unsupported-browser" element={<UnsupportedBrowserPage />} />
      <Route path="setup/origin-trial" element={<OriginTrialSetupPage />} />
=======
      <Route
        path="workspace"
        element={
          <Suspense fallback={RouteFallback}>
            <WorkspacePage />
          </Suspense>
        }
      />
      <Route
        path="preferences"
        element={
          <Suspense fallback={RouteFallback}>
            <PreferencesPage />
          </Suspense>
        }
      />
      {/* Privacy & Data */}
      <Route
        path="privacy"
        element={
          <Suspense fallback={RouteFallback}>
            <PrivacyPolicyPage />
          </Suspense>
        }
      />
      <Route
        path="data"
        element={
          <Suspense fallback={RouteFallback}>
            <DataManagementPage />
          </Suspense>
        }
      />
>>>>>>> main
      {/* Demos */}
      <Route
        path="demos"
        element={
          <Suspense fallback={RouteFallback}>
            <DemosPage />
          </Suspense>
        }
      />
      <Route
        path="demos/rewriter"
        element={
          <Suspense fallback={RouteFallback}>
            <RewriterTestPage />
          </Suspense>
        }
      />
      <Route
        path="demos/translator"
        element={
          <Suspense fallback={RouteFallback}>
            <TranslatorTestPage />
          </Suspense>
        }
      />
      <Route
        path="demos/prompt"
        element={
          <Suspense fallback={RouteFallback}>
            <PromptTestPage />
          </Suspense>
        }
      />
      {/* Legacy test routes (redirect to demos) */}
      <Route
        path="test/rewriter"
        element={
          <Suspense fallback={RouteFallback}>
            <RewriterTestPage />
          </Suspense>
        }
      />
      <Route
        path="test/content-extraction"
        element={
          <Suspense fallback={RouteFallback}>
            <ContentExtractionTest />
          </Suspense>
        }
      />
      <Route path="*" element={<NotFoundPage />} />
    </Route>,
  ),
)
