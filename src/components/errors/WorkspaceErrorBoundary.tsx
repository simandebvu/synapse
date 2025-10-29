/* eslint-disable react-refresh/only-export-components */
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { reportError } from '@/lib/errors/report-error'
import { ErrorStateWithRetry } from './ErrorStateWithRetry'

export type WorkspaceErrorBoundaryProps = {
  children: ReactNode
  onRetry?: () => void
  onReset?: () => void
  fallback?: ReactNode
}

type WorkspaceErrorBoundaryState = {
  error: Error | null
  errorInfo: ErrorInfo | null
  hasError: boolean
}

/**
 * Error boundary for the workspace page
 * Catches errors during content processing and provides retry functionality
 */
export class WorkspaceErrorBoundary extends Component<
  WorkspaceErrorBoundaryProps,
  WorkspaceErrorBoundaryState
> {
  state: WorkspaceErrorBoundaryState = {
    error: null,
    errorInfo: null,
    hasError: false,
  }

  static getDerivedStateFromError(error: Error): Partial<WorkspaceErrorBoundaryState> {
    return {
      error,
      hasError: true,
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo })

    reportError({
      error,
      context: {
        componentStack: errorInfo.componentStack,
        location: 'workspace',
      },
      severity: 'error',
      source: 'workspace-error-boundary',
    })
  }

  handleRetry = () => {
    // Reset error state
    this.setState({
      error: null,
      errorInfo: null,
      hasError: false,
    })

    // Call provided retry handler if available
    this.props.onRetry?.()
  }

  handleReset = () => {
    // Reset error state
    this.setState({
      error: null,
      errorInfo: null,
      hasError: false,
    })

    // Call provided reset handler if available
    this.props.onReset?.()
  }

  render() {
    if (this.state.hasError && this.state.error) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback
      }

      // Otherwise use ErrorStateWithRetry component
      return (
        <div className="flex min-h-[400px] items-center justify-center p-8">
          <div className="max-w-md space-y-4 text-center">
            <ErrorStateWithRetry
              error={this.state.error}
              onRetry={this.handleRetry}
              title="Workspace Error"
              showErrorDetails={true}
            />
            <p className="text-sm text-gray-600">
              An error occurred while processing your content. You can try again or reset the
              workspace.
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReset}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-soft transition hover:bg-gray-50"
              >
                Reset Workspace
              </button>
              <button
                type="button"
                onClick={() => (window.location.href = '/')}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-soft transition hover:bg-gray-50"
              >
                Go to Home
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
