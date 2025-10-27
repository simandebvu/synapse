import { useCallback, useEffect, useRef, useState } from 'react'
import {
  checkProofreaderAvailability,
  createProofreader,
  destroyProofreader,
  proofreadText,
} from '@/lib/chrome-ai/proofreader'
import type {
  AICapabilityAvailability,
  AIProofreader,
  AIProofreaderCreateOptions,
  ProofreadResult,
} from '@/lib/chrome-ai/types'

export interface UseProofreaderState {
  /** Current availability status of the Proofreader API */
  availability: AICapabilityAvailability | null

  /** Whether the proofreader is being initialized */
  isInitializing: boolean

  /** Whether a proofread operation is in progress */
  isProofreading: boolean

  /** Whether the API is ready to use (available) */
  isReady: boolean

  /** Error from the last operation, if any */
  error: Error | null

  /** Download progress for model (when availability is 'downloadable') */
  downloadProgress: { loaded: number; total: number } | null
}

export interface UseProofreaderActions {
  /** Initialize the proofreader with options */
  initialize: (options?: AIProofreaderCreateOptions) => Promise<void>

  /** Proofread text and return corrections */
  proofread: (input: string) => Promise<ProofreadResult>

  /** Destroy the current proofreader instance */
  destroy: () => void

  /** Clear the current error */
  clearError: () => void
}

export type UseProofreaderReturn = UseProofreaderState & UseProofreaderActions

/**
 * React hook for using the Chrome Proofreader API
 *
 * @param autoInitialize - Whether to automatically initialize the proofreader on mount
 * @param createOptions - Default options for creating the proofreader
 * @returns State and actions for using the proofreader
 *
 * @example
 * ```tsx
 * const { isReady, proofread } = useProofreader(true, {
 *   expectedInputLanguages: ['en']
 * })
 *
 * // Proofread text
 * const result = await proofread('Text with erors')
 * console.log(result.corrected) // 'Text with errors'
 * console.log(result.corrections.length) // 1
 * ```
 */
export const useProofreader = (
  autoInitialize = false,
  createOptions?: AIProofreaderCreateOptions
): UseProofreaderReturn => {
  const [state, setState] = useState<UseProofreaderState>({
    availability: null,
    isInitializing: false,
    isProofreading: false,
    isReady: false,
    error: null,
    downloadProgress: null,
  })

  const proofreaderRef = useRef<AIProofreader | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  // Check availability on mount
  useEffect(() => {
    const checkAvailability = async () => {
      try {
        const availability = await checkProofreaderAvailability()
        setState((prev) => ({
          ...prev,
          availability,
          isReady: availability === 'available',
        }))
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: error instanceof Error ? error : new Error('Failed to check availability'),
        }))
      }
    }

    checkAvailability()
  }, [])

  // Auto-initialize if requested
  useEffect(() => {
    if (autoInitialize && state.availability === 'available' && !proofreaderRef.current) {
      initialize(createOptions).catch((error) => {
        setState((prev) => ({
          ...prev,
          error: error instanceof Error ? error : new Error('Auto-initialization failed'),
        }))
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoInitialize, state.availability])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (proofreaderRef.current) {
        destroyProofreader(proofreaderRef.current)
        proofreaderRef.current = null
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
        abortControllerRef.current = null
      }
    }
  }, [])

  const initialize = useCallback(
    async (options?: AIProofreaderCreateOptions) => {
      // Clean up existing proofreader
      if (proofreaderRef.current) {
        destroyProofreader(proofreaderRef.current)
        proofreaderRef.current = null
      }

      setState((prev) => ({
        ...prev,
        isInitializing: true,
        error: null,
        downloadProgress: null,
      }))

      const abortController = new AbortController()
      abortControllerRef.current = abortController

      try {
        const mergedOptions: AIProofreaderCreateOptions = {
          ...options,
          signal: abortController.signal,
          monitor: (progress) => {
            setState((prev) => ({
              ...prev,
              downloadProgress: progress,
            }))
            options?.monitor?.(progress)
          },
        }

        const proofreader = await createProofreader(mergedOptions)
        proofreaderRef.current = proofreader

        setState((prev) => ({
          ...prev,
          isInitializing: false,
          isReady: true,
          downloadProgress: null,
        }))
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isInitializing: false,
          isReady: false,
          error: error instanceof Error ? error : new Error('Failed to initialize proofreader'),
          downloadProgress: null,
        }))
        throw error
      } finally {
        abortControllerRef.current = null
      }
    },
    []
  )

  const proofread = useCallback(
    async (input: string): Promise<ProofreadResult> => {
      if (!proofreaderRef.current) {
        throw new Error('Proofreader not initialized. Call initialize() first.')
      }

      setState((prev) => ({ ...prev, isProofreading: true, error: null }))

      try {
        const result = await proofreadText(proofreaderRef.current, input)
        setState((prev) => ({ ...prev, isProofreading: false }))
        return result
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isProofreading: false,
          error: error instanceof Error ? error : new Error('Failed to proofread text'),
        }))
        throw error
      }
    },
    []
  )

  const destroy = useCallback(() => {
    if (proofreaderRef.current) {
      destroyProofreader(proofreaderRef.current)
      proofreaderRef.current = null
    }
    setState((prev) => ({
      ...prev,
      isReady: false,
      isProofreading: false,
    }))
  }, [])

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }))
  }, [])

  return {
    ...state,
    initialize,
    proofread,
    destroy,
    clearError,
  }
}
