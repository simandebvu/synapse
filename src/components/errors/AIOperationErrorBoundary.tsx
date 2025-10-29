/* eslint-disable react-refresh/only-export-components */
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { reportError } from '@/lib/errors/report-error'
import { ErrorStateWithRetry } from './ErrorStateWithRetry'
import { isRewriterError } from '@/lib/chrome-ai/errors/errorGuards'
import type { RewriterError } from '@/lib/chrome-ai/errors'

export type AIOperationErrorBoundaryProps = {
  children: ReactNode
  operation?: 'rewrite' | 'translate' | 'prompt' | 'transform' | 'extract'
  onRetry?: () => void
  onCancel?: () => void
  fallback?: ReactNode
  maxRetries?: number
}

type AIOperationErrorBoundaryState = {
  error: Error | null
  errorInfo: ErrorInfo | null
  hasError: boolean
  retryCount: number
}

/**
 * Specialized error boundary for AI operations
 * Provides detailed error information and retry logic for Chrome AI errors
 */
export class AIOperationErrorBoundary extends Component<
  AIOperationErrorBoundaryProps,
  AIOperationErrorBoundaryState
> {
  state: AIOperationErrorBoundaryState = {
    error: null,
    errorInfo: null,
    hasError: false,
    retryCount: 0,
  }

  static getDerivedStateFromError(error: Error): Partial<AIOperationErrorBoundaryState> {
    return {
      error,
      hasError: true,
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo })

    // Determine error type for better categorization
    let errorType = 'unknown'
    let severity: 'warning' | 'error' | 'fatal' = 'error'

    if (isRewriterError(error)) {
      errorType = 'rewriter'
      // Check if it's a retryable error
      severity = error.code === 'ABORTED' ? 'warning' : 'error'
    }

    reportError({
      error,
      context: {
        componentStack: errorInfo.componentStack,
        operation: this.props.operation || 'unknown',
        errorType,
        retryCount: this.state.retryCount,
      },
      severity,
      source: 'ai-operation-error-boundary',
    })
  }

  handleRetry = () => {
    const maxRetries = this.props.maxRetries ?? 3

    if (this.state.retryCount >= maxRetries) {
      // Max retries reached, don't reset error
      return
    }

    // Increment retry count and reset error state
    this.setState((prev) => ({
      error: null,
      errorInfo: null,
      hasError: false,
      retryCount: prev.retryCount + 1,
    }))

    // Call provided retry handler
    this.props.onRetry?.()
  }

  handleCancel = () => {
    // Reset error state and retry count
    this.setState({
      error: null,
      errorInfo: null,
      hasError: false,
      retryCount: 0,
    })

    // Call provided cancel handler
    this.props.onCancel?.()
  }

  getOperationName = (): string => {
    switch (this.props.operation) {
      case 'rewrite':
        return 'Rewriting'
      case 'translate':
        return 'Translation'
      case 'prompt':
        return 'AI Prompt'
      case 'transform':
        return 'Format Transformation'
      case 'extract':
        return 'Content Extraction'
      default:
        return 'AI Operation'
    }
  }

  getHelpfulMessage = (error: Error): string => {
    // Provide context-specific help based on error type
    if (isRewriterError(error)) {
      const rewriterErr = error as RewriterError
      if (rewriterErr.code === 'INITIALIZATION_FAILED') {
        return 'Failed to initialize the AI service. Check your Chrome AI settings and try again.'
      }
      if (rewriterErr.code === 'ABORTED') {
        return 'The operation was cancelled. You can try again.'
      }
    }

    // Generic helpful message
    return 'If this error persists, try refreshing the page or checking your Chrome AI configuration.'
  }

  render() {
    if (this.state.hasError && this.state.error) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback
      }

      const maxRetries = this.props.maxRetries ?? 3
      const canRetry = this.state.retryCount < maxRetries
      const operationName = this.getOperationName()
      const helpfulMessage = this.getHelpfulMessage(this.state.error)

      // Use ErrorStateWithRetry component
      return (
        <div className="flex min-h-[300px] items-center justify-center p-6">
          <div className="max-w-md space-y-4 text-center">
            <ErrorStateWithRetry
              error={this.state.error}
              onRetry={canRetry ? this.handleRetry : () => {}}
              currentAttempt={this.state.retryCount}
              maxAttempts={maxRetries}
              title={`${operationName} Error`}
              showErrorDetails={true}
            />
            {!canRetry && (
              <p className="text-sm text-gray-600">
                Maximum retry attempts reached. {helpfulMessage}
              </p>
            )}
            {this.props.onCancel && (
              <button
                type="button"
                onClick={this.handleCancel}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-soft transition hover:bg-gray-50"
              >
                Cancel Operation
              </button>
            )}
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
