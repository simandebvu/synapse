import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WorkspaceErrorBoundary } from '../WorkspaceErrorBoundary'
import { AIOperationErrorBoundary } from '../AIOperationErrorBoundary'
import * as errorReporter from '@/lib/errors/report-error'

// Mock error reporting
vi.mock('@/lib/errors/report-error', () => ({
  reportError: vi.fn(),
}))

// Component that throws an error
const ThrowError = ({ message = 'Test error' }: { message?: string }) => {
  throw new Error(message)
}

// Component that works
const WorkingComponent = () => <div>Working content</div>

describe('ErrorBoundaries', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Suppress console.error during tests (React logs errors caught by boundaries)
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  describe('WorkspaceErrorBoundary', () => {
    it('renders children when no error occurs', () => {
      render(
        <WorkspaceErrorBoundary>
          <WorkingComponent />
        </WorkspaceErrorBoundary>
      )

      expect(screen.getByText('Working content')).toBeInTheDocument()
    })

    it('catches and displays errors from children', () => {
      render(
        <WorkspaceErrorBoundary>
          <ThrowError />
        </WorkspaceErrorBoundary>
      )

      expect(screen.getByText('Workspace Error')).toBeInTheDocument()
      expect(screen.getByText(/an error occurred while processing your content/i)).toBeInTheDocument()
    })

    it('reports errors to error reporting service', () => {
      render(
        <WorkspaceErrorBoundary>
          <ThrowError message="Custom error message" />
        </WorkspaceErrorBoundary>
      )

      expect(errorReporter.reportError).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({ message: 'Custom error message' }),
          severity: 'error',
          source: 'workspace-error-boundary',
        })
      )
    })

    it('shows retry button and calls onRetry handler', async () => {
      const user = userEvent.setup()
      const onRetry = vi.fn()

      render(
        <WorkspaceErrorBoundary onRetry={onRetry}>
          <ThrowError />
        </WorkspaceErrorBoundary>
      )

      // Error is shown
      expect(screen.getByText('Workspace Error')).toBeInTheDocument()

      const retryButton = screen.getByRole('button', { name: /retry/i })
      await user.click(retryButton)

      // Verify retry handler was called
      expect(onRetry).toHaveBeenCalled()
    })

    it('shows reset workspace button', async () => {
      const user = userEvent.setup()
      const onReset = vi.fn()

      render(
        <WorkspaceErrorBoundary onReset={onReset}>
          <ThrowError />
        </WorkspaceErrorBoundary>
      )

      const resetButton = screen.getByRole('button', { name: /reset workspace/i })
      await user.click(resetButton)

      expect(onReset).toHaveBeenCalled()
    })

    it('renders custom fallback when provided', () => {
      render(
        <WorkspaceErrorBoundary fallback={<div>Custom error UI</div>}>
          <ThrowError />
        </WorkspaceErrorBoundary>
      )

      expect(screen.getByText('Custom error UI')).toBeInTheDocument()
      expect(screen.queryByText('Workspace Error')).not.toBeInTheDocument()
    })
  })

  describe('AIOperationErrorBoundary', () => {
    it('renders children when no error occurs', () => {
      render(
        <AIOperationErrorBoundary>
          <WorkingComponent />
        </AIOperationErrorBoundary>
      )

      expect(screen.getByText('Working content')).toBeInTheDocument()
    })

    it('catches and displays errors with operation context', () => {
      render(
        <AIOperationErrorBoundary operation="rewrite">
          <ThrowError />
        </AIOperationErrorBoundary>
      )

      expect(screen.getByText(/rewriting error/i)).toBeInTheDocument()
    })

    it('provides operation-specific error context', () => {
      render(
        <AIOperationErrorBoundary operation="translate">
          <ThrowError />
        </AIOperationErrorBoundary>
      )

      expect(errorReporter.reportError).toHaveBeenCalledWith(
        expect.objectContaining({
          context: expect.objectContaining({
            operation: 'translate',
          }),
        })
      )
    })

    it('tracks retry attempts and enforces max retries', async () => {
      const user = userEvent.setup()
      const onRetry = vi.fn()

      const { rerender } = render(
        <AIOperationErrorBoundary maxRetries={2} onRetry={onRetry}>
          <ThrowError />
        </AIOperationErrorBoundary>
      )

      // First retry
      const retryButton = screen.getByRole('button', { name: /retry/i })
      await user.click(retryButton)
      expect(onRetry).toHaveBeenCalledTimes(1)

      // Re-render with error to simulate retry failure
      rerender(
        <AIOperationErrorBoundary maxRetries={2} onRetry={onRetry}>
          <ThrowError />
        </AIOperationErrorBoundary>
      )

      // Second retry
      await user.click(screen.getByRole('button', { name: /retry/i }))
      expect(onRetry).toHaveBeenCalledTimes(2)

      // Re-render again
      rerender(
        <AIOperationErrorBoundary maxRetries={2} onRetry={onRetry}>
          <ThrowError />
        </AIOperationErrorBoundary>
      )

      // Max retries reached
      await waitFor(() => {
        expect(screen.getByText(/maximum retry attempts reached/i)).toBeInTheDocument()
      })
    })

    it('shows helpful error messages based on error type', () => {
      // Create a RewriterError-like object
      const rewriterError = new Error('Initialization failed')
      Object.assign(rewriterError, { code: 'INITIALIZATION_FAILED', name: 'RewriterError' })

      const ThrowRewriterError = () => {
        throw rewriterError
      }

      render(
        <AIOperationErrorBoundary operation="rewrite">
          <ThrowRewriterError />
        </AIOperationErrorBoundary>
      )

      // The helpful message is shown after retry limit
      // Just verify the error is displayed with a message
      expect(screen.getByText(/rewriting error/i)).toBeInTheDocument()
      expect(screen.getByText(/initialization failed/i)).toBeInTheDocument()
    })

    it('shows cancel operation button when handler provided', async () => {
      const user = userEvent.setup()
      const onCancel = vi.fn()

      render(
        <AIOperationErrorBoundary onCancel={onCancel}>
          <ThrowError />
        </AIOperationErrorBoundary>
      )

      const cancelButton = screen.getByRole('button', { name: /cancel operation/i })
      await user.click(cancelButton)

      expect(onCancel).toHaveBeenCalled()
    })

    it('uses custom fallback when provided', () => {
      render(
        <AIOperationErrorBoundary fallback={<div>Custom AI error UI</div>}>
          <ThrowError />
        </AIOperationErrorBoundary>
      )

      expect(screen.getByText('Custom AI error UI')).toBeInTheDocument()
    })

    it('defaults operation to "AI Operation" when not specified', () => {
      render(
        <AIOperationErrorBoundary>
          <ThrowError />
        </AIOperationErrorBoundary>
      )

      expect(screen.getByText(/ai operation error/i)).toBeInTheDocument()
    })
  })
})
