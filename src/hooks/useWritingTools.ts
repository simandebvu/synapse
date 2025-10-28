import { useCallback, useEffect, useRef, useState } from 'react'
import { WritingToolsService } from '@/lib/chrome-ai/services/WritingToolsService'
import { checkRewriterAvailability } from '@/lib/chrome-ai/rewriter'
import { checkPromptAvailability } from '@/lib/chrome-ai/prompt'
import type {
  WritingTool,
  ToneOption,
  ProofreadResult,
  ToneAdjustResult,
  ExpandResult,
  AICapabilityAvailability,
  KeyPoint,
  WritingSuggestion,
} from '@/lib/chrome-ai/types'

/**
 * Result type for writing tools operations
 */
export type WritingToolResult = ProofreadResult | ToneAdjustResult | ExpandResult | KeyPoint[] | WritingSuggestion[] | string | null

export interface UseWritingToolsState {
  /** Currently selected writing tool */
  selectedTool: WritingTool | null

  /** Currently selected tone (for tone-adjust tool) */
  selectedTone: ToneOption | null

  /** Whether a tool is currently processing */
  isProcessing: boolean

  /** Result from the last operation */
  result: WritingToolResult

  /** Original text that was processed */
  originalText: string

  /** Error from the last operation, if any */
  error: Error | null

  /** Progress of current operation (0-1) */
  progress: number

  /** Availability status for required APIs */
  availability: {
    promptApi: AICapabilityAvailability | null
    rewriterApi: AICapabilityAvailability | null
  }

  /** Whether the service is ready to use */
  isReady: boolean
}

export interface UseWritingToolsActions {
  /** Select a writing tool */
  selectTool: (tool: WritingTool) => void

  /** Select a tone (for tone-adjust tool) */
  selectTone: (tone: ToneOption) => void

  /** Process text with the selected tool */
  process: (text: string) => Promise<void>

  /** Clear the current result and error */
  clear: () => void

  /** Clear only the error */
  clearError: () => void

  /** Set the original text */
  setOriginalText: (text: string) => void
}

export type UseWritingToolsReturn = UseWritingToolsState & UseWritingToolsActions

/**
 * React hook for using writing assistance tools
 *
 * Provides access to:
 * - Proofread: Fix spelling, grammar, and punctuation
 * - Tone Adjust: Change tone (professional, casual, friendly, confident)
 * - Summarize: Create concise summaries
 * - Expand: Elaborate and add detail
 *
 * @param autoInitialize - Whether to automatically initialize the service on mount
 * @returns State and actions for using writing tools
 *
 * @example
 * ```tsx
 * const writingTools = useWritingTools(true)
 *
 * // Select a tool and process text
 * writingTools.selectTool('proofread')
 * await writingTools.process('Text with erors')
 *
 * // For tone adjustment
 * writingTools.selectTool('tone-adjust')
 * writingTools.selectTone('professional')
 * await writingTools.process('Send me that report now!')
 *
 * // Check the result
 * if (writingTools.result) {
 *   console.log(writingTools.result)
 * }
 * ```
 */
export const useWritingTools = (autoInitialize = true): UseWritingToolsReturn => {
  const [state, setState] = useState<UseWritingToolsState>({
    selectedTool: null,
    selectedTone: null,
    isProcessing: false,
    result: null,
    originalText: '',
    error: null,
    progress: 0,
    availability: {
      promptApi: null,
      rewriterApi: null,
    },
    isReady: false,
  })

  const serviceRef = useRef<WritingToolsService | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const lastProcessTimeRef = useRef<number>(0)
  const RATE_LIMIT_MS = 2000 // 2 second cooldown between requests

  // Check API availability on mount
  useEffect(() => {
    const checkAvailability = async () => {
      try {
        const [promptAvailability, rewriterAvailability] = await Promise.all([
          checkPromptAvailability(),
          checkRewriterAvailability(),
        ])

        setState((prev) => ({
          ...prev,
          availability: {
            promptApi: promptAvailability,
            rewriterApi: rewriterAvailability,
          },
          isReady: promptAvailability === 'available' && rewriterAvailability === 'available',
        }))
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: error instanceof Error ? error : new Error('Failed to check API availability'),
        }))
      }
    }

    checkAvailability()
  }, [])

  // Auto-initialize if requested and APIs are available
  useEffect(() => {
    if (
      autoInitialize &&
      state.availability.promptApi === 'available' &&
      state.availability.rewriterApi === 'available' &&
      !serviceRef.current
    ) {
      const initService = async () => {
        try {
          const service = new WritingToolsService({
            enableRetry: true,
            enableValidation: true,
          })
          await service.initialize()
          serviceRef.current = service
        } catch (error) {
          setState((prev) => ({
            ...prev,
            error: error instanceof Error ? error : new Error('Failed to initialize service'),
          }))
        }
      }

      initService()
    }
  }, [autoInitialize, state.availability])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (serviceRef.current) {
        serviceRef.current.destroy()
        serviceRef.current = null
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
        abortControllerRef.current = null
      }
    }
  }, [])

  const selectTool = useCallback((tool: WritingTool) => {
    setState((prev) => ({
      ...prev,
      selectedTool: tool,
      // Reset tone selection when changing tools
      selectedTone: tool === 'tone-adjust' ? prev.selectedTone : null,
      result: null,
      error: null,
      progress: 0,
    }))
  }, [])

  const selectTone = useCallback((tone: ToneOption) => {
    setState((prev) => ({
      ...prev,
      selectedTone: tone,
      result: null,
      error: null,
    }))
  }, [])

  const setOriginalText = useCallback((text: string) => {
    setState((prev) => ({
      ...prev,
      originalText: text,
    }))
  }, [])

  const process = useCallback(
    async (text: string) => {
      // Check rate limit
      const now = Date.now()
      const timeSinceLastProcess = now - lastProcessTimeRef.current
      if (timeSinceLastProcess < RATE_LIMIT_MS && lastProcessTimeRef.current > 0) {
        const remainingTime = Math.ceil((RATE_LIMIT_MS - timeSinceLastProcess) / 1000)
        const error = new Error(
          `Please wait ${remainingTime} second${remainingTime > 1 ? 's' : ''} before processing again.`
        )
        setState((prev) => ({ ...prev, error }))
        throw error
      }

      if (!serviceRef.current) {
        const error = new Error('Service not initialized. Please wait for initialization.')
        setState((prev) => ({ ...prev, error }))
        throw error
      }

      if (!state.selectedTool) {
        const error = new Error('No writing tool selected. Please select a tool first.')
        setState((prev) => ({ ...prev, error }))
        throw error
      }

      // For tone-adjust, ensure a tone is selected
      if (state.selectedTool === 'tone-adjust' && !state.selectedTone) {
        const error = new Error('No tone selected. Please select a tone for tone adjustment.')
        setState((prev) => ({ ...prev, error }))
        throw error
      }

      // Update last process time
      lastProcessTimeRef.current = now

      setState((prev) => ({
        ...prev,
        isProcessing: true,
        error: null,
        progress: 0,
        originalText: text,
      }))

      const abortController = new AbortController()
      abortControllerRef.current = abortController

      try {
        let result: WritingToolResult = null

        const options = {
          signal: abortController.signal,
          onProgress: (progress: number) => {
            setState((prev) => ({ ...prev, progress }))
          },
        }

        // Process based on selected tool
        switch (state.selectedTool) {
          case 'proofread':
            result = await serviceRef.current.proofread(text, options)
            break

          case 'tone-adjust':
            if (state.selectedTone) {
              result = await serviceRef.current.adjustTone(text, state.selectedTone, options)
            }
            break

          case 'summarize':
            result = await serviceRef.current.summarize(text, options)
            break

          case 'expand':
            result = await serviceRef.current.expand(text, options)
            break

          case 'key-points':
            result = await serviceRef.current.extractKeyPoints(text, options)
            break

          case 'suggestions':
            result = await serviceRef.current.getWritingSuggestions(text, options)
            break

          default:
            throw new Error(`Unknown writing tool: ${state.selectedTool}`)
        }

        setState((prev) => ({
          ...prev,
          isProcessing: false,
          result,
          progress: 1,
        }))
      } catch (error) {
        // Don't set error if operation was aborted
        if (error instanceof Error && error.name === 'AbortError') {
          setState((prev) => ({
            ...prev,
            isProcessing: false,
            progress: 0,
          }))
        } else {
          setState((prev) => ({
            ...prev,
            isProcessing: false,
            error: error instanceof Error ? error : new Error('Failed to process text'),
            progress: 0,
          }))
        }
        throw error
      } finally {
        abortControllerRef.current = null
      }
    },
    [state.selectedTool, state.selectedTone]
  )

  const clear = useCallback(() => {
    // Abort any in-progress operation
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }

    setState((prev) => ({
      ...prev,
      result: null,
      originalText: '',
      error: null,
      progress: 0,
      isProcessing: false,
    }))
  }, [])

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }))
  }, [])

  return {
    ...state,
    selectTool,
    selectTone,
    process,
    clear,
    clearError,
    setOriginalText,
  }
}

/**
 * Simplified hook for one-off writing tool operations
 * Creates, uses, and destroys a service for each operation
 *
 * @example
 * ```tsx
 * const { proofread, adjustTone, summarize, expand, isProcessing } = useSimpleWritingTools()
 *
 * const handleProofread = async () => {
 *   const result = await proofread('Text with erors')
 *   console.log(result)
 * }
 *
 * const handleToneAdjust = async () => {
 *   const result = await adjustTone('Send it now!', 'professional')
 *   console.log(result)
 * }
 * ```
 */
export const useSimpleWritingTools = () => {
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const executeOperation = useCallback(
    async <T,>(operation: (service: WritingToolsService) => Promise<T>): Promise<T> => {
      setIsProcessing(true)
      setError(null)

      let service: WritingToolsService | null = null

      try {
        service = new WritingToolsService({
          enableRetry: true,
          enableValidation: true,
        })
        await service.initialize()

        const result = await operation(service)
        setIsProcessing(false)
        return result
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Operation failed')
        setError(error)
        setIsProcessing(false)
        throw error
      } finally {
        if (service) {
          service.destroy()
        }
      }
    },
    []
  )

  const proofread = useCallback(
    async (text: string): Promise<ProofreadResult> => {
      return executeOperation((service) => service.proofread(text))
    },
    [executeOperation]
  )

  const adjustTone = useCallback(
    async (text: string, tone: ToneOption): Promise<ToneAdjustResult> => {
      return executeOperation((service) => service.adjustTone(text, tone))
    },
    [executeOperation]
  )

  const summarize = useCallback(
    async (text: string): Promise<string> => {
      return executeOperation((service) => service.summarize(text))
    },
    [executeOperation]
  )

  const expand = useCallback(
    async (text: string): Promise<ExpandResult> => {
      return executeOperation((service) => service.expand(text))
    },
    [executeOperation]
  )

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    proofread,
    adjustTone,
    summarize,
    expand,
    isProcessing,
    error,
    clearError,
  }
}
