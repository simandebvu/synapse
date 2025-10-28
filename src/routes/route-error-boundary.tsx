import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom'
import { reportError } from '@/lib/errors/report-error'

export const RouteErrorBoundary = () => {
  const error = useRouteError()

  if (isRouteErrorResponse(error)) {
    if (error.status === 404) {
      return (
        <div className="grid gap-6 text-center">
          <h1 className="font-display text-3xl font-semibold text-neutral-900">
            {error.status} · {error.statusText}
          </h1>
          <p className="text-sm text-neutral-600">
            The route you requested is not part of the workspace yet. Try returning to the home
            screen while we finish wiring everything up.
          </p>
          <Link
            to="/"
            className="mx-auto inline-flex items-center justify-center rounded-xl bg-synapse-600 px-5 py-3 text-sm font-semibold text-white shadow-brand transition hover:bg-synapse-700"
          >
            Back to workspace
          </Link>
        </div>
      )
    }

    reportError({
      error,
      context: { status: error.status, statusText: error.statusText, data: error.data },
      source: 'route-error-boundary',
    })
  } else {
    reportError({
      error,
      source: 'route-error-boundary',
    })
  }

  return (
    <div className="grid gap-4 rounded-3xl border border-red-200 bg-red-50/80 p-8 text-left text-sm text-red-900">
      <h1 className="font-display text-2xl font-semibold text-red-600">Something went wrong</h1>
      <p>
        We encountered an unexpected error while loading this route. Try refreshing the page or
        navigating back to the workspace.
      </p>
      <pre className="overflow-auto rounded-xl bg-white/80 p-4 text-xs text-red-700">
        {error instanceof Error ? error.message : JSON.stringify(error, null, 2)}
      </pre>
      <div className="flex justify-end">
        <Link
          to="/"
          className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
        >
          Dismiss
        </Link>
      </div>
    </div>
  )
}
