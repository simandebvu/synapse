import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useRetryableOperation } from '../useRetryableOperation'
import { useToast } from '../useToast'
import { useHelpPanel } from '../useHelpPanel'
import * as toastManager from '@/lib/feedback/toastManager'

// Mock toast manager
vi.mock('@/lib/feedback/toastManager', () => ({
  showToast: vi.fn(() => 'toast-1'),
  showSuccessToast: vi.fn(() => 'toast-2'),
  showErrorToast: vi.fn(() => 'toast-3'),
  showWarningToast: vi.fn(() => 'toast-4'),
  showInfoToast: vi.fn(() => 'toast-5'),
  dismissToast: vi.fn(),
  dismissAllToasts: vi.fn(),
  subscribeToToasts: vi.fn((callback) => {
    // Immediately call with empty array
    callback([])
    // Return unsubscribe function
    return vi.fn()
  }),
}))

// Mock retry handler
vi.mock('@/lib/chrome-ai/utils/retryHandler', () => ({
  withRetry: vi.fn(async (operation, options) => {
    // Simulate retry attempts
    if (options?.onRetry) {
      options.onRetry(0)
    }
    return await operation()
  }),
}))

describe('Hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.clearAllTimers()
  })

  describe('useRetryableOperation', () => {
    it('initializes with idle state', () => {
      const operation = vi.fn().mockResolvedValue('result')

      const { result } = renderHook(() =>
        useRetryableOperation({ operation })
      )

      expect(result.current.state).toBe('idle')
      expect(result.current.data).toBeNull()
      expect(result.current.error).toBeNull()
      expect(result.current.currentAttempt).toBe(0)
      expect(result.current.isLoading).toBe(false)
      expect(result.current.isSuccess).toBe(false)
      expect(result.current.isError).toBe(false)
    })

    it('executes operation successfully', async () => {
      const operation = vi.fn().mockResolvedValue('result')
      const onSuccess = vi.fn()

      const { result } = renderHook(() =>
        useRetryableOperation({
          operation,
          onSuccess,
          showToasts: false,
        })
      )

      await act(async () => {
        await result.current.execute()
      })

      expect(result.current.state).toBe('success')
      expect(result.current.data).toBe('result')
      expect(result.current.error).toBeNull()
      expect(result.current.isSuccess).toBe(true)
      expect(result.current.isLoading).toBe(false)
      expect(onSuccess).toHaveBeenCalledWith('result')
    })

    it('handles operation failure', async () => {
      const error = new Error('Operation failed')
      const operation = vi.fn().mockRejectedValue(error)
      const onError = vi.fn()

      const { result } = renderHook(() =>
        useRetryableOperation({
          operation,
          onError,
          showToasts: false,
        })
      )

      await act(async () => {
        await result.current.execute()
      })

      expect(result.current.state).toBe('error')
      expect(result.current.data).toBeNull()
      expect(result.current.error).toEqual(error)
      expect(result.current.isError).toBe(true)
      expect(result.current.isLoading).toBe(false)
      expect(onError).toHaveBeenCalledWith(error)
    })

    it('shows loading state during execution', async () => {
      let resolveOperation: (value: string) => void
      const operation = vi.fn().mockImplementation(
        () =>
          new Promise<string>((resolve) => {
            resolveOperation = resolve
          })
      )

      const { result } = renderHook(() =>
        useRetryableOperation({
          operation,
          showToasts: false,
        })
      )

      // Start execution
      act(() => {
        result.current.execute()
      })

      // Check loading state
      expect(result.current.state).toBe('loading')
      expect(result.current.isLoading).toBe(true)

      // Resolve operation
      await act(async () => {
        resolveOperation!('result')
        await Promise.resolve()
      })

      expect(result.current.isLoading).toBe(false)
    })

    it('retries operation when in error state', async () => {
      const error = new Error('First attempt failed')
      let callCount = 0
      const operation = vi.fn().mockImplementation(() => {
        callCount++
        if (callCount === 1) {
          return Promise.reject(error)
        }
        return Promise.resolve('success on retry')
      })

      const { result } = renderHook(() =>
        useRetryableOperation({
          operation,
          showToasts: false,
        })
      )

      // First execution fails
      await act(async () => {
        await result.current.execute()
      })

      expect(result.current.isError).toBe(true)
      expect(result.current.error).toEqual(error)

      // Retry succeeds
      await act(async () => {
        await result.current.retry()
      })

      expect(result.current.isSuccess).toBe(true)
      expect(result.current.data).toBe('success on retry')
      expect(result.current.error).toBeNull()
    })

    it('does not retry when not in error state', async () => {
      const operation = vi.fn().mockResolvedValue('result')

      const { result } = renderHook(() =>
        useRetryableOperation({
          operation,
          showToasts: false,
        })
      )

      await act(async () => {
        await result.current.execute()
      })

      expect(result.current.isSuccess).toBe(true)

      const callCount = operation.mock.calls.length

      // Try to retry when in success state
      await act(async () => {
        await result.current.retry()
      })

      // Operation should not be called again
      expect(operation.mock.calls.length).toBe(callCount)
    })

    it('resets state correctly', async () => {
      const operation = vi.fn().mockResolvedValue('result')

      const { result } = renderHook(() =>
        useRetryableOperation({
          operation,
          showToasts: false,
        })
      )

      await act(async () => {
        await result.current.execute()
      })

      expect(result.current.isSuccess).toBe(true)
      expect(result.current.data).toBe('result')

      act(() => {
        result.current.reset()
      })

      expect(result.current.state).toBe('idle')
      expect(result.current.data).toBeNull()
      expect(result.current.error).toBeNull()
      expect(result.current.currentAttempt).toBe(0)
    })

    it('shows success toast when enabled', async () => {
      const operation = vi.fn().mockResolvedValue('result')

      const { result } = renderHook(() =>
        useRetryableOperation({
          operation,
          showToasts: true,
          successMessage: 'Operation succeeded!',
        })
      )

      await act(async () => {
        await result.current.execute()
      })

      expect(toastManager.showSuccessToast).toHaveBeenCalledWith(
        'Operation succeeded!',
        { duration: 4000 }
      )
    })

    it('shows error toast when enabled', async () => {
      const error = new Error('Something went wrong')
      const operation = vi.fn().mockRejectedValue(error)

      const { result } = renderHook(() =>
        useRetryableOperation({
          operation,
          showToasts: true,
          errorMessage: 'Operation failed!',
        })
      )

      await act(async () => {
        await result.current.execute()
      })

      expect(toastManager.showErrorToast).toHaveBeenCalledWith(
        'Operation failed!',
        {
          message: 'Something went wrong',
          duration: 7000,
        }
      )
    })

    it('tracks max attempts correctly', () => {
      const operation = vi.fn().mockResolvedValue('result')

      const { result } = renderHook(() =>
        useRetryableOperation({
          operation,
          maxAttempts: 5,
        })
      )

      expect(result.current.maxAttempts).toBe(5)
    })
  })

  describe('useToast', () => {
    it('initializes with empty toasts array', () => {
      const { result } = renderHook(() => useToast())

      expect(result.current.toasts).toEqual([])
    })

    it('subscribes to toast state on mount', () => {
      renderHook(() => useToast())

      expect(toastManager.subscribeToToasts).toHaveBeenCalled()
    })

    it('unsubscribes on unmount', () => {
      const unsubscribe = vi.fn()
      vi.mocked(toastManager.subscribeToToasts).mockReturnValue(unsubscribe)

      const { unmount } = renderHook(() => useToast())

      unmount()

      expect(unsubscribe).toHaveBeenCalled()
    })

    it('shows success toast', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showSuccess('Success!', { message: 'All done' })
      })

      expect(toastManager.showSuccessToast).toHaveBeenCalledWith('Success!', {
        message: 'All done',
      })
    })

    it('shows error toast', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showError('Error!', { message: 'Something failed' })
      })

      expect(toastManager.showErrorToast).toHaveBeenCalledWith('Error!', {
        message: 'Something failed',
      })
    })

    it('shows warning toast', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showWarning('Warning!', { message: 'Be careful' })
      })

      expect(toastManager.showWarningToast).toHaveBeenCalledWith('Warning!', {
        message: 'Be careful',
      })
    })

    it('shows info toast', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showInfo('Info', { message: 'FYI' })
      })

      expect(toastManager.showInfoToast).toHaveBeenCalledWith('Info', {
        message: 'FYI',
      })
    })

    it('shows generic toast', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.showToast('Toast', { type: 'info' })
      })

      expect(toastManager.showToast).toHaveBeenCalledWith('Toast', { type: 'info' })
    })

    it('dismisses toast by id', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.dismiss('toast-123')
      })

      expect(toastManager.dismissToast).toHaveBeenCalledWith('toast-123')
    })

    it('dismisses all toasts', () => {
      const { result } = renderHook(() => useToast())

      act(() => {
        result.current.dismissAll()
      })

      expect(toastManager.dismissAllToasts).toHaveBeenCalled()
    })

    it('updates toasts when subscription callback is called', () => {
      const mockToasts = [
        { id: '1', title: 'Toast 1', type: 'success' as const, createdAt: Date.now() },
        { id: '2', title: 'Toast 2', type: 'error' as const, createdAt: Date.now() },
      ]

      let subscriptionCallback: (toasts: typeof mockToasts) => void

      vi.mocked(toastManager.subscribeToToasts).mockImplementation((callback) => {
        subscriptionCallback = callback
        callback([]) // Initial call
        return vi.fn()
      })

      const { result } = renderHook(() => useToast())

      // Initially empty
      expect(result.current.toasts).toEqual([])

      // Trigger subscription update
      act(() => {
        subscriptionCallback!(mockToasts)
      })

      expect(result.current.toasts).toEqual(mockToasts)
    })
  })

  describe('useHelpPanel', () => {
    it('initializes with closed state', () => {
      const { result } = renderHook(() => useHelpPanel())

      expect(result.current.isOpen).toBe(false)
      expect(result.current.topicId).toBeUndefined()
    })

    it('opens help panel', () => {
      const { result } = renderHook(() => useHelpPanel())

      act(() => {
        result.current.openHelp()
      })

      expect(result.current.isOpen).toBe(true)
      expect(result.current.topicId).toBeUndefined()
    })

    it('closes help panel', () => {
      const { result } = renderHook(() => useHelpPanel())

      act(() => {
        result.current.openHelp()
      })

      expect(result.current.isOpen).toBe(true)

      act(() => {
        result.current.closeHelp()
      })

      expect(result.current.isOpen).toBe(false)
    })

    it('opens help panel with specific topic', () => {
      const { result } = renderHook(() => useHelpPanel())

      act(() => {
        result.current.openHelpTopic('getting-started')
      })

      expect(result.current.isOpen).toBe(true)
      expect(result.current.topicId).toBe('getting-started')
    })

    it('clears topic when opening without topic', () => {
      const { result } = renderHook(() => useHelpPanel())

      act(() => {
        result.current.openHelpTopic('specific-topic')
      })

      expect(result.current.topicId).toBe('specific-topic')

      act(() => {
        result.current.openHelp()
      })

      expect(result.current.isOpen).toBe(true)
      expect(result.current.topicId).toBeUndefined()
    })

    it('maintains topic immediately after closing', () => {
      const { result } = renderHook(() => useHelpPanel())

      act(() => {
        result.current.openHelpTopic('test-topic')
      })

      expect(result.current.topicId).toBe('test-topic')
      expect(result.current.isOpen).toBe(true)

      act(() => {
        result.current.closeHelp()
      })

      expect(result.current.isOpen).toBe(false)
      // Topic is cleared after a timeout (not tested with fake timers)
    })

    it('handles multiple topic changes', () => {
      const { result } = renderHook(() => useHelpPanel())

      act(() => {
        result.current.openHelpTopic('topic-1')
      })

      expect(result.current.topicId).toBe('topic-1')

      act(() => {
        result.current.openHelpTopic('topic-2')
      })

      expect(result.current.topicId).toBe('topic-2')
      expect(result.current.isOpen).toBe(true)
    })
  })
})
