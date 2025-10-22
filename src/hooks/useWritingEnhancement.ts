import { useCallback, useEffect, useState } from 'react'
import { WritingEnhancementService } from '@/lib/chrome-ai/services/WritingEnhancementService'
import type {
  WritingSuggestion,
  KeyPoint,
  WritingEnhancementResult,
  EnhanceOptions,
} from '@/lib/chrome-ai/services/WritingEnhancementService'
import type { EnhancedProofreadResult } from '@/lib/chrome-ai/services/ProofreaderService'

export interface UseWritingEnhancementState {
  /** Whether the service is being initialized */
  isInitializing: boolean

  /** Whether any enhancement operation is in progress */
  isProcessing: boolean

  /** Whether the service is ready to use */
  isReady: boolean

  /** Error from the last operation, if any */
  error: Error | null

  /** Last enhancement result */
  lastResult: WritingEnhancementResult | null
}

export interface UseWritingEnhancementActions {
  /** Initialize the writing enhancement service */
  initialize: () => Promise<void>

  /** Correct grammar and spelling */
  correctGrammar: (text: string) => Promise<EnhancedProofreadResult>

  /** Adjust tone of text */
  adjustTone: (
    text: string,
    targetTone: 'professional' | 'casual' | 'academic' | 'simple'
  ) => Promise<string>

  /** Extract key points from text */
  extractKeyPoints: (text: string) => Promise<KeyPoint[]>

  /** Expand brief text */
  expandText: (
    briefText: string,
    targetLength?: 'short' | 'medium' | 'long'
  ) => Promise<string>

  /** Get writing improvement suggestions */
  getWritingSuggestions: (text: string) => Promise<WritingSuggestion[]>

  /** Perform multiple enhancements at once */
  enhanceText: (text: string, options: EnhanceOptions) => Promise<WritingEnhancementResult>

  /** Destroy the service and free resources */
  destroy: () => void

  /** Clear the current error */
  clearError: () => void

  /** Clear the last result */
  clearResult: () => void
}

export type UseWritingEnhancementReturn = UseWritingEnhancementState & UseWritingEnhancementActions

/**
 * React hook for comprehensive writing enhancement features
 *
 * Combines Writer, Proofreader, and Prompt APIs to provide:
 * - Grammar and spelling correction
 * - Tone adjustment
 * - Key point extraction
 * - Text expansion
 * - Writing improvement suggestions
 *
 * @param autoInitialize - Whether to automatically initialize on mount
 * @returns State and actions for writing enhancement
 *
 * @example
 * ```tsx
 * const {
 *   isReady,
 *   correctGrammar,
 *   adjustTone,
 *   extractKeyPoints,
 *   expandText,
 *   getWritingSuggestions,
 *   enhanceText
 * } = useWritingEnhancement(true)
 *
 * // Single operations
 * const corrections = await correctGrammar('Text with erors')
 * const formal = await adjustTone('hey there!', 'professional')
 * const points = await extractKeyPoints('Long article...')
 * const expanded = await expandText('Brief intro')
 * const suggestions = await getWritingSuggestions('Text to improve')
 *
 * // Multiple enhancements at once
 * const result = await enhanceText('Text to enhance', {
 *   correctGrammar: true,
 *   extractKeyPoints: true,
 *   getSuggestions: true
 * })
 * ```
 */
export const useWritingEnhancement = (
  autoInitialize = false
): UseWritingEnhancementReturn => {
  const [state, setState] = useState<UseWritingEnhancementState>({
    isInitializing: false,
    isProcessing: false,
    isReady: false,
    error: null,
    lastResult: null,
  })

  const [service] = useState(() => new WritingEnhancementService())

  // Auto-initialize if requested
  useEffect(() => {
    if (autoInitialize && !state.isReady && !state.isInitializing) {
      initialize().catch((error) => {
        setState((prev) => ({
          ...prev,
          error: error instanceof Error ? error : new Error('Auto-initialization failed'),
        }))
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoInitialize])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      service.destroy()
    }
  }, [service])

  const initialize = useCallback(async () => {
    setState((prev) => ({
      ...prev,
      isInitializing: true,
      error: null,
    }))

    try {
      await service.initialize()
      setState((prev) => ({
        ...prev,
        isInitializing: false,
        isReady: true,
      }))
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isInitializing: false,
        isReady: false,
        error: error instanceof Error ? error : new Error('Failed to initialize service'),
      }))
      throw error
    }
  }, [service])

  const correctGrammar = useCallback(
    async (text: string): Promise<EnhancedProofreadResult> => {
      if (!state.isReady) {
        throw new Error('Service not initialized. Call initialize() first.')
      }

      setState((prev) => ({ ...prev, isProcessing: true, error: null }))

      try {
        const result = await service.correctGrammar(text)
        setState((prev) => ({ ...prev, isProcessing: false }))
        return result
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isProcessing: false,
          error: error instanceof Error ? error : new Error('Failed to correct grammar'),
        }))
        throw error
      }
    },
    [service, state.isReady]
  )

  const adjustTone = useCallback(
    async (
      text: string,
      targetTone: 'professional' | 'casual' | 'academic' | 'simple'
    ): Promise<string> => {
      if (!state.isReady) {
        throw new Error('Service not initialized. Call initialize() first.')
      }

      setState((prev) => ({ ...prev, isProcessing: true, error: null }))

      try {
        const result = await service.adjustTone(text, targetTone)
        setState((prev) => ({ ...prev, isProcessing: false }))
        return result
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isProcessing: false,
          error: error instanceof Error ? error : new Error('Failed to adjust tone'),
        }))
        throw error
      }
    },
    [service, state.isReady]
  )

  const extractKeyPoints = useCallback(
    async (text: string): Promise<KeyPoint[]> => {
      if (!state.isReady) {
        throw new Error('Service not initialized. Call initialize() first.')
      }

      setState((prev) => ({ ...prev, isProcessing: true, error: null }))

      try {
        const result = await service.extractKeyPoints(text)
        setState((prev) => ({ ...prev, isProcessing: false }))
        return result
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isProcessing: false,
          error: error instanceof Error ? error : new Error('Failed to extract key points'),
        }))
        throw error
      }
    },
    [service, state.isReady]
  )

  const expandText = useCallback(
    async (
      briefText: string,
      targetLength: 'short' | 'medium' | 'long' = 'medium'
    ): Promise<string> => {
      if (!state.isReady) {
        throw new Error('Service not initialized. Call initialize() first.')
      }

      setState((prev) => ({ ...prev, isProcessing: true, error: null }))

      try {
        const result = await service.expandText(briefText, targetLength)
        setState((prev) => ({ ...prev, isProcessing: false }))
        return result
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isProcessing: false,
          error: error instanceof Error ? error : new Error('Failed to expand text'),
        }))
        throw error
      }
    },
    [service, state.isReady]
  )

  const getWritingSuggestions = useCallback(
    async (text: string): Promise<WritingSuggestion[]> => {
      if (!state.isReady) {
        throw new Error('Service not initialized. Call initialize() first.')
      }

      setState((prev) => ({ ...prev, isProcessing: true, error: null }))

      try {
        const result = await service.getWritingSuggestions(text)
        setState((prev) => ({ ...prev, isProcessing: false }))
        return result
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isProcessing: false,
          error: error instanceof Error ? error : new Error('Failed to get writing suggestions'),
        }))
        throw error
      }
    },
    [service, state.isReady]
  )

  const enhanceText = useCallback(
    async (text: string, options: EnhanceOptions): Promise<WritingEnhancementResult> => {
      if (!state.isReady) {
        throw new Error('Service not initialized. Call initialize() first.')
      }

      setState((prev) => ({ ...prev, isProcessing: true, error: null }))

      try {
        const result = await service.enhanceText(text, options)
        setState((prev) => ({
          ...prev,
          isProcessing: false,
          lastResult: result,
        }))
        return result
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isProcessing: false,
          error: error instanceof Error ? error : new Error('Failed to enhance text'),
        }))
        throw error
      }
    },
    [service, state.isReady]
  )

  const destroy = useCallback(() => {
    service.destroy()
    setState((prev) => ({
      ...prev,
      isReady: false,
      isProcessing: false,
    }))
  }, [service])

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }))
  }, [])

  const clearResult = useCallback(() => {
    setState((prev) => ({ ...prev, lastResult: null }))
  }, [])

  return {
    ...state,
    initialize,
    correctGrammar,
    adjustTone,
    extractKeyPoints,
    expandText,
    getWritingSuggestions,
    enhanceText,
    destroy,
    clearError,
    clearResult,
  }
}
