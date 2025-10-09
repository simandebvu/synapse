/* eslint-disable react-refresh/only-export-components */
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { reportError } from '@/lib/errors/report-error'

export type AppErrorBoundaryProps = {
  children: ReactNode
  fallback?: ReactNode
}

type AppErrorBoundaryState = {
  error: Error | null
}

const DefaultFallback = () => (
  <div className="grid gap-4 rounded-3xl border border-red-200 bg-red-50/80 p-8">
    <h1 className="font-display text-2xl font-semibold text-red-700">Something went wrong</h1>
    <p className="text-sm text-red-600">
      We hit an unexpected error. Refresh the page or try returning to the main workspace.
    </p>
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="w-fit rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-soft transition hover:bg-red-700"
    >
      Reload page
    </button>
  </div>
)

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError({
      error,
      context: { componentStack: info.componentStack },
      source: 'app-error-boundary',
    })
  }

  render() {
    if (this.state.error) {
      return this.props.fallback ?? <DefaultFallback />
    }

    return this.props.children
  }
}
