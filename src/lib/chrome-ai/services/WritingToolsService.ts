import { diffWords, type Change } from 'diff'
import { reportError } from '@/lib/errors/report-error'
import { PromptError, isPromptError, isRewriterError } from '../errors'
import { PromptService } from './PromptService'
import { RewriterService } from './RewriterService'
import { validateTextInput } from '../utils/validator'
import { sanitizeText } from '../utils/sanitizer'
import { WRITING_TOOL_PROMPTS, WRITING_TOOL_LIMITS } from '@/constants/writingTools'
import type {
  WritingTool,
  ToneOption,
  ProofreadResult,
  ToneAdjustResult,
  ExpandResult,
  ProofreadChange,
  TextDifference,
  AIRewriterTone,
  AIModelDownloadProgress,
  KeyPoint,
  WritingSuggestion,
} from '../types'

export interface WritingToolsServiceConfig {
  /**
   * Enable input validation and sanitization
   * @default true
   */
  enableValidation?: boolean

  /**
   * Enable automatic retry on failures
   * @default true
   */
  enableRetry?: boolean

  /**
   * Output language for operations
   * @default 'en'
   */
  language?: 'en' | 'es' | 'ja'

  /**
   * Monitor download progress when model needs to be downloaded
   */
  monitor?: (progress: AIModelDownloadProgress) => void
}

export interface WritingToolOptions {
  /**
   * Abort signal for cancellation
   */
  signal?: AbortSignal

  /**
   * Progress callback for operations
   */
  onProgress?: (progress: number) => void
}

/**
 * WritingToolsService - High-level service for writing assistance tools
 *
 * Provides four writing tools:
 * - Proofread: Fix spelling, grammar, and punctuation errors
 * - Adjust Tone: Change the tone of text (professional, casual, friendly, confident)
 * - Summarize: Create concise summaries
 * - Expand: Elaborate and add detail
 *
 * @example
 * ```typescript
 * const service = new WritingToolsService({
 *   enableRetry: true,
 *   enableValidation: true
 * })
 *
 * await service.initialize()
 *
 * // Proofread text
 * const proofreadResult = await service.proofread('Their are many erors here.')
 *
 * // Adjust tone
 * const adjusted = await service.adjustTone('Send me that report now!', 'professional')
 *
 * // Summarize
 * const summary = await service.summarize(longText)
 *
 * // Expand
 * const expanded = await service.expand(shortText)
 *
 * service.destroy()
 * ```
 */
export class WritingToolsService {
  private config: Required<Omit<WritingToolsServiceConfig, 'monitor'>> & {
    monitor?: (progress: AIModelDownloadProgress) => void
  }
  private promptService: PromptService | null = null
  private rewriterService: RewriterService | null = null
  private isInitialized = false
  private initializationPromise: Promise<void> | null = null

  constructor(config: WritingToolsServiceConfig = {}) {
    this.config = {
      enableValidation: config.enableValidation ?? true,
      enableRetry: config.enableRetry ?? true,
      language: config.language ?? 'en',
      monitor: config.monitor,
    }
  }

  /**
   * Initialize both Prompt and Rewriter services
   * Must be called before using any writing tools
   * Prevents race conditions by ensuring only one initialization occurs
   */
  async initialize(): Promise<void> {
    // If already initialized, return immediately
    if (this.isInitialized) {
      return
    }

    // If initialization is in progress, return the existing promise
    if (this.initializationPromise) {
      return this.initializationPromise
    }

    // Start initialization and store the promise
    this.initializationPromise = this.performInitialization()

    try {
      await this.initializationPromise
    } finally {
      // Clear the promise when done (success or failure)
      this.initializationPromise = null
    }
  }

  /**
   * Internal method to perform the actual initialization
   */
  private async performInitialization(): Promise<void> {
    try {
      // Initialize Prompt Service for proofread and expand
      // Note: Don't set temperature during initialization - some Chrome versions fail with custom temperature
      // Temperature can be set per-prompt instead
      this.promptService = new PromptService({
        enableRetry: this.config.enableRetry,
        enableValidation: this.config.enableValidation,
        // temperature: 0.3, // Removed - causes session creation failures in some Chrome versions
        monitor: this.config.monitor,
      })
      await this.promptService.initialize()

      // Initialize Rewriter Service for tone adjustment and summarization
      this.rewriterService = new RewriterService({
        enableRetry: this.config.enableRetry,
        enableValidation: this.config.enableValidation,
        enableChunking: true,
        language: this.config.language,
        monitor: this.config.monitor,
      })
      await this.rewriterService.initialize()

      this.isInitialized = true
    } catch (error) {
      const wrappedError = isPromptError(error) || isRewriterError(error)
        ? error
        : new PromptError('Failed to initialize WritingToolsService', 'INITIALIZATION_FAILED', error)

      reportError({
        error: wrappedError,
        context: { operation: 'WritingToolsService.initialize' },
        severity: 'error',
        source: 'chrome-ai:writing-tools',
      })

      throw wrappedError
    }
  }

  /**
   * Proofread text and identify errors
   * Uses Prompt API with structured output for grammar checking
   *
   * @param text - Text to proofread
   * @param options - Additional options
   * @returns Proofread result with corrections and changes
   */
  async proofread(text: string, options?: WritingToolOptions): Promise<ProofreadResult> {
    this.ensureInitialized()
    this.validateTextLength(text, 'proofread')

    try {
      // Validate and sanitize input
      if (this.config.enableValidation) {
        const validation = validateTextInput(text)
        if (!validation.valid) {
          throw validation.error!
        }
        text = sanitizeText(text)
      }

      options?.onProgress?.(0.1)

      // Create the prompt with proofreading instructions
      const userPrompt = `${WRITING_TOOL_PROMPTS.proofread}\n\nPlease proofread the following text and identify all errors:\n\n${text}`

      // Send to Prompt API
      const response = await this.promptService!.prompt(userPrompt, {
        signal: options?.signal,
      })

      options?.onProgress?.(0.8)

      // Parse the JSON response
      let parsedResponse: { corrected: string; changes: ProofreadChange[] }
      try {
        // Try to extract JSON from markdown code blocks if present
        const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) || response.match(/```\n([\s\S]*?)\n```/)
        const jsonString = jsonMatch ? jsonMatch[1] : response
        parsedResponse = JSON.parse(jsonString.trim())
      } catch (parseError) {
        // If parsing fails, include raw response for debugging
        const rawResponsePreview = response.substring(0, 500)
        const parseErrorMessage = parseError instanceof Error ? parseError.message : 'Unknown parse error'
        throw new PromptError(
          `Failed to parse proofreading response. The model may not have returned valid JSON.\nParse error: ${parseErrorMessage}\nRaw response (first 500 chars): ${rawResponsePreview}`,
          'RESPONSE_ERROR',
          parseError
        )
      }

      options?.onProgress?.(1.0)

      // Calculate statistics
      const statistics = {
        errorsFound: parsedResponse.changes?.length || 0,
        wordsChanged: this.countWordsChanged(parsedResponse.changes || []),
        suggestionsApplied: parsedResponse.changes?.length || 0,
      }

      return {
        original: text,
        corrected: parsedResponse.corrected || text,
        changes: parsedResponse.changes || [],
        statistics,
      }
    } catch (error) {
      this.handleError('proofread', error, { textLength: text.length })
      throw error
    }
  }

  /**
   * Adjust the tone of text
   * Uses Rewriter API with tone and context parameters
   *
   * @param text - Text to adjust
   * @param tone - Target tone (professional, casual, friendly, confident)
   * @param options - Additional options
   * @returns Adjusted text with tone applied
   */
  async adjustTone(
    text: string,
    tone: ToneOption,
    options?: WritingToolOptions
  ): Promise<ToneAdjustResult> {
    this.ensureInitialized()
    this.validateTextLength(text, 'tone-adjust')

    try {
      // Validate and sanitize input
      if (this.config.enableValidation) {
        const validation = validateTextInput(text)
        if (!validation.valid) {
          throw validation.error!
        }
        text = sanitizeText(text)
      }

      options?.onProgress?.(0.1)

      // Map tone to Rewriter API parameters
      const { rewriterTone, context } = this.mapToneToRewriterOptions(tone)

      // Rewrite with tone
      const adjusted = await this.rewriterService!.rewrite(
        text,
        {
          tone: rewriterTone,
          context,
          signal: options?.signal,
        },
        (current, total) => {
          const progress = 0.1 + (current / total) * 0.8
          options?.onProgress?.(progress)
        }
      )

      options?.onProgress?.(0.9)

      // Calculate differences
      const differences = this.calculateTextDifferences(text, adjusted)

      options?.onProgress?.(1.0)

      return {
        original: text,
        adjusted,
        tone,
        differences,
      }
    } catch (error) {
      this.handleError('adjustTone', error, { textLength: text.length, tone })
      throw error
    }
  }

  /**
   * Summarize text to create a concise version
   * Uses Rewriter API with length: 'shorter'
   *
   * @param text - Text to summarize
   * @param options - Additional options
   * @returns Summarized text
   */
  async summarize(text: string, options?: WritingToolOptions): Promise<string> {
    this.ensureInitialized()
    this.validateTextLength(text, 'summarize')

    try {
      // Validate and sanitize input
      if (this.config.enableValidation) {
        const validation = validateTextInput(text)
        if (!validation.valid) {
          throw validation.error!
        }
        text = sanitizeText(text)
      }

      options?.onProgress?.(0.1)

      // Use Rewriter API with shorter length and summary context
      const summary = await this.rewriterService!.rewrite(
        text,
        {
          length: 'shorter',
          context: WRITING_TOOL_PROMPTS.summarizeContext,
          signal: options?.signal,
        },
        (current, total) => {
          const progress = 0.1 + (current / total) * 0.9
          options?.onProgress?.(progress)
        }
      )

      options?.onProgress?.(1.0)

      return summary
    } catch (error) {
      this.handleError('summarize', error, { textLength: text.length })
      throw error
    }
  }

  /**
   * Expand text by adding detail and elaboration
   * Uses Prompt API for creative expansion
   *
   * @param text - Text to expand
   * @param options - Additional options
   * @returns Expanded text with additional detail
   */
  async expand(text: string, options?: WritingToolOptions): Promise<ExpandResult> {
    this.ensureInitialized()
    this.validateTextLength(text, 'expand')

    try {
      // Validate and sanitize input
      if (this.config.enableValidation) {
        const validation = validateTextInput(text)
        if (!validation.valid) {
          throw validation.error!
        }
        text = sanitizeText(text)
      }

      options?.onProgress?.(0.1)

      // Create expansion prompt
      const prompt = `${WRITING_TOOL_PROMPTS.expand}\n\nOriginal text:\n${text}\n\nExpanded version:`

      // Send to Prompt API
      const expanded = await this.promptService!.prompt(prompt, {
        signal: options?.signal,
      })

      options?.onProgress?.(0.9)

      // Calculate expansion metrics
      const originalWords = text.split(/\s+/).length
      const expandedWords = expanded.split(/\s+/).length
      const expansionRatio = expandedWords / originalWords

      // Identify added content (simplified - compare sentence by sentence)
      const addedContent = this.identifyAddedContent(text, expanded)

      options?.onProgress?.(1.0)

      return {
        original: text,
        expanded: expanded.trim(),
        addedContent,
        expansionRatio,
      }
    } catch (error) {
      this.handleError('expand', error, { textLength: text.length })
      throw error
    }
  }

  /**
   * Extract key points from text
   * Uses Prompt API to identify main ideas and important information
   *
   * @param text - Text to analyze
   * @param options - Additional options
   * @returns Array of key points with importance levels
   */
  async extractKeyPoints(text: string, options?: WritingToolOptions): Promise<KeyPoint[]> {
    this.ensureInitialized()

    try {
      // Validate and sanitize input
      if (this.config.enableValidation) {
        const validation = validateTextInput(text)
        if (!validation.valid) {
          throw validation.error!
        }
        text = sanitizeText(text)
      }

      options?.onProgress?.(0.1)

      // Create the prompt with key points instructions
      const userPrompt = `${WRITING_TOOL_PROMPTS.keyPoints}\n\nText to analyze:\n\n${text}`

      // Send to Prompt API
      const response = await this.promptService!.prompt(userPrompt, {
        signal: options?.signal,
      })

      options?.onProgress?.(0.8)

      // Parse the JSON response
      let parsedResponse: { keyPoints: KeyPoint[] }
      try {
        // Try to extract JSON from markdown code blocks if present
        const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) || response.match(/```\n([\s\S]*?)\n```/)
        const jsonString = jsonMatch ? jsonMatch[1] : response
        parsedResponse = JSON.parse(jsonString.trim())
      } catch (parseError) {
        // If parsing fails, include raw response for debugging
        const rawResponsePreview = response.substring(0, 500)
        const parseErrorMessage = parseError instanceof Error ? parseError.message : 'Unknown parse error'
        throw new PromptError(
          `Failed to parse key points response. The model may not have returned valid JSON.\nParse error: ${parseErrorMessage}\nRaw response (first 500 chars): ${rawResponsePreview}`,
          'RESPONSE_ERROR',
          parseError
        )
      }

      options?.onProgress?.(1.0)

      return parsedResponse.keyPoints || []
    } catch (error) {
      this.handleError('extractKeyPoints', error, { textLength: text.length })
      throw error
    }
  }

  /**
   * Get writing improvement suggestions
   * Uses Prompt API to provide actionable feedback on writing quality
   *
   * @param text - Text to analyze
   * @param options - Additional options
   * @returns Array of writing suggestions with priority levels
   */
  async getWritingSuggestions(text: string, options?: WritingToolOptions): Promise<WritingSuggestion[]> {
    this.ensureInitialized()

    try {
      // Validate and sanitize input
      if (this.config.enableValidation) {
        const validation = validateTextInput(text)
        if (!validation.valid) {
          throw validation.error!
        }
        text = sanitizeText(text)
      }

      options?.onProgress?.(0.1)

      // Create the prompt with suggestions instructions
      const userPrompt = `${WRITING_TOOL_PROMPTS.suggestions}\n\nText to analyze:\n\n${text}`

      // Send to Prompt API
      const response = await this.promptService!.prompt(userPrompt, {
        signal: options?.signal,
      })

      options?.onProgress?.(0.8)

      // Parse the JSON response
      let parsedResponse: { suggestions: WritingSuggestion[] }
      try {
        // Try to extract JSON from markdown code blocks if present
        const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) || response.match(/```\n([\s\S]*?)\n```/)
        const jsonString = jsonMatch ? jsonMatch[1] : response
        parsedResponse = JSON.parse(jsonString.trim())
      } catch (parseError) {
        // If parsing fails, include raw response for debugging
        const rawResponsePreview = response.substring(0, 500)
        const parseErrorMessage = parseError instanceof Error ? parseError.message : 'Unknown parse error'
        throw new PromptError(
          `Failed to parse suggestions response. The model may not have returned valid JSON.\nParse error: ${parseErrorMessage}\nRaw response (first 500 chars): ${rawResponsePreview}`,
          'RESPONSE_ERROR',
          parseError
        )
      }

      options?.onProgress?.(1.0)

      return parsedResponse.suggestions || []
    } catch (error) {
      this.handleError('getWritingSuggestions', error, { textLength: text.length })
      throw error
    }
  }

  /**
   * Destroy the service and free resources
   */
  destroy(): void {
    if (this.promptService) {
      this.promptService.destroy()
      this.promptService = null
    }

    if (this.rewriterService) {
      this.rewriterService.destroy()
      this.rewriterService = null
    }

    this.isInitialized = false
  }

  /**
   * Check if service is initialized
   */
  get initialized(): boolean {
    return this.isInitialized
  }

  // Private helper methods

  private ensureInitialized(): void {
    if (!this.isInitialized || !this.promptService || !this.rewriterService) {
      throw new PromptError(
        'WritingToolsService not initialized. Call initialize() first.',
        'INITIALIZATION_FAILED'
      )
    }
  }

  private validateTextLength(text: string, tool: WritingTool): void {
    const limit = WRITING_TOOL_LIMITS[tool]
    if (text.length > limit) {
      throw new PromptError(
        `Text exceeds maximum length for ${tool}. Maximum: ${limit} characters, provided: ${text.length}`,
        'INVALID_INPUT'
      )
    }
  }

  private mapToneToRewriterOptions(tone: ToneOption): {
    rewriterTone: AIRewriterTone
    context: string
  } {
    const toneMap: Record<ToneOption, { rewriterTone: AIRewriterTone; context: string }> = {
      professional: {
        rewriterTone: 'more-formal',
        context:
          'Use professional, business-appropriate language. Maintain a formal tone with precise terminology.',
      },
      casual: {
        rewriterTone: 'more-casual',
        context: 'Use relaxed, conversational language. Keep it friendly and approachable.',
      },
      friendly: {
        rewriterTone: 'as-is',
        context:
          'Use warm, friendly language that feels personable and approachable. Show enthusiasm and care.',
      },
      confident: {
        rewriterTone: 'more-formal',
        context:
          'Use assertive, confident language. Be direct and authoritative while remaining professional.',
      },
    }

    return toneMap[tone]
  }

  private calculateTextDifferences(original: string, modified: string): TextDifference[] {
    // Use diff library for proper word-level diffing
    const differences: TextDifference[] = []

    // Use diffWords for word-level comparison
    const changes: Change[] = diffWords(original, modified)

    let position = 0
    const tempDiffs: Array<{ type: 'addition' | 'removal'; value: string; position: number }> = []

    for (const change of changes) {
      const length = change.value.length

      if (change.added) {
        tempDiffs.push({
          type: 'addition',
          value: change.value,
          position,
        })
      } else if (change.removed) {
        tempDiffs.push({
          type: 'removal',
          value: change.value,
          position,
        })
        position += length
      } else {
        // Unchanged text - advance position
        position += length
      }
    }

    // Merge adjacent removals and additions into modifications
    let i = 0
    while (i < tempDiffs.length) {
      const curr = tempDiffs[i]
      const next = tempDiffs[i + 1]

      if (curr.type === 'removal' && next?.type === 'addition') {
        // Adjacent removal and addition = modification
        differences.push({
          type: 'modification',
          original: curr.value,
          modified: next.value,
          position: { start: curr.position, end: curr.position + curr.value.length },
        })
        i += 2 // Skip both
      } else if (curr.type === 'addition') {
        differences.push({
          type: 'addition',
          modified: curr.value,
          position: { start: curr.position, end: curr.position + curr.value.length },
        })
        i++
      } else {
        // removal without matching addition
        differences.push({
          type: 'removal',
          original: curr.value,
          position: { start: curr.position, end: curr.position + curr.value.length },
        })
        i++
      }
    }

    return differences
  }

  private identifyAddedContent(original: string, expanded: string): string[] {
    // Simple heuristic: identify sentences in expanded that aren't in original
    const originalSentences = original.split(/[.!?]+/).map((s) => s.trim().toLowerCase())
    const expandedSentences = expanded.split(/[.!?]+/).map((s) => s.trim())

    const addedContent: string[] = []

    for (const sentence of expandedSentences) {
      const normalized = sentence.trim().toLowerCase()
      if (normalized.length > 10 && !originalSentences.some((orig) => normalized.includes(orig))) {
        addedContent.push(sentence.trim())
      }
    }

    return addedContent
  }

  private countWordsChanged(changes: ProofreadChange[]): number {
    let count = 0
    for (const change of changes) {
      const originalWords = change.original.split(/\s+/).length
      const suggestionWords = change.suggestion.split(/\s+/).length
      count += Math.max(originalWords, suggestionWords)
    }
    return count
  }

  private handleError(operation: string, error: unknown, context: Record<string, unknown>): void {
    const wrappedError =
      isPromptError(error) || isRewriterError(error)
        ? error
        : new PromptError(`Operation failed: ${operation}`, 'UNKNOWN_ERROR', error)

    reportError({
      error: wrappedError,
      context: { operation: `WritingToolsService.${operation}`, ...context },
      severity: 'error',
      source: 'chrome-ai:writing-tools',
    })
  }
}
