import { reportError } from '@/lib/errors/report-error'
import { ProofreaderError, isProofreaderError } from '../errors'
import { createProofreader, destroyProofreader, proofreadText } from '../proofreader'
import { validateTextInput } from '../utils/validator'
import { chunkText, reassembleChunks, needsChunking, type TextChunk } from '../utils/contentChunker'
import { withRetry, type RetryOptions } from '../utils/retryHandler'
import { CONTENT_LIMITS } from '../constants'
import type {
  AIProofreader,
  AIProofreaderCreateOptions,
  ProofreadResult,
  Correction,
  AIModelDownloadProgress,
} from '../types'

export interface ProofreaderServiceConfig {
  /**
   * Enable automatic retry on failures
   * @default true
   */
  enableRetry?: boolean

  /**
   * Retry configuration
   */
  retryOptions?: RetryOptions

  /**
   * Enable automatic chunking for long content
   * @default true
   */
  enableChunking?: boolean

  /**
   * Enable input validation and sanitization
   * @default true
   */
  enableValidation?: boolean

  /**
   * Expected input languages (BCP 47 codes)
   * @default ['en']
   */
  expectedLanguages?: string[]

  /**
   * Monitor download progress when model needs to be downloaded
   * Callback receives download progress updates
   */
  monitor?: (progress: AIModelDownloadProgress) => void
}

export interface ProofreadOptions {
  /**
   * Abort signal
   */
  signal?: AbortSignal

  /**
   * Progress callback for chunked processing
   */
  onProgress?: (current: number, total: number) => void
}

export interface EnhancedProofreadResult extends ProofreadResult {
  /**
   * Statistics about the corrections
   */
  stats: {
    totalCorrections: number
    grammarErrors: number
    spellingErrors: number
    punctuationErrors: number
    styleIssues: number
  }
}

export interface CorrectionsByType {
  grammar: Correction[]
  spelling: Correction[]
  punctuation: Correction[]
  style: Correction[]
}

/**
 * ProofreaderService - Main business logic class for text proofreading
 *
 * This service provides high-level proofreading with:
 * - Automatic validation and sanitization
 * - Content chunking for long text
 * - Retry logic for reliability
 * - Correction statistics and categorization
 * - Multiple output formats (corrections only, corrected text, full results)
 *
 * @example
 * ```typescript
 * const proofreaderService = new ProofreaderService({
 *   expectedLanguages: ['en'],
 *   enableRetry: true,
 * })
 *
 * await proofreaderService.initialize()
 *
 * // Proofread text with full results
 * const result = await proofreaderService.proofread('Text with erors')
 * console.log(result.stats.totalCorrections) // 1
 * console.log(result.corrected) // 'Text with errors'
 *
 * // Get only corrections
 * const corrections = await proofreaderService.getCorrectionsOnly('Text with erors')
 *
 * // Get corrections grouped by type
 * const byType = proofreaderService.groupCorrectionsByType(corrections)
 * ```
 */
export class ProofreaderService {
  private config: Required<Omit<ProofreaderServiceConfig, 'monitor' | 'expectedLanguages'>> & {
    monitor?: (progress: AIModelDownloadProgress) => void
    expectedLanguages?: string[]
  }

  private proofreader: AIProofreader | null = null
  private isInitialized = false

  constructor(config: ProofreaderServiceConfig = {}) {
    this.config = {
      enableRetry: config.enableRetry ?? true,
      retryOptions: config.retryOptions ?? {},
      enableChunking: config.enableChunking ?? true,
      enableValidation: config.enableValidation ?? true,
      monitor: config.monitor,
      expectedLanguages: config.expectedLanguages,
    }
  }

  /**
   * Initialize the Proofreader API
   * Must be called before using any proofread methods
   */
  async initialize(options?: AIProofreaderCreateOptions): Promise<void> {
    if (this.isInitialized) {
      return
    }

    try {
      const createOptions: AIProofreaderCreateOptions = {
        expectedInputLanguages: options?.expectedInputLanguages || this.config.expectedLanguages || ['en'],
        ...options,
      }

      if (options?.monitor || this.config.monitor) {
        createOptions.monitor = options?.monitor || this.config.monitor
      }

      if (this.config.enableRetry) {
        this.proofreader = await withRetry(
          () => createProofreader(createOptions),
          this.config.retryOptions
        )
      } else {
        this.proofreader = await createProofreader(createOptions)
      }

      this.isInitialized = true
    } catch (error) {
      const proofreaderError = isProofreaderError(error)
        ? error
        : new ProofreaderError('Failed to initialize ProofreaderService', 'INITIALIZATION_FAILED', error)

      reportError({
        error: proofreaderError,
        context: { operation: 'ProofreaderService.initialize', options },
        severity: 'error',
        source: 'chrome-ai:proofreader-service',
      })

      throw proofreaderError
    }
  }

  /**
   * Proofread text and return enhanced results with statistics
   * @param text - The text to proofread
   * @param options - Options for this proofread operation
   * @returns Enhanced proofread result with corrections and statistics
   */
  async proofread(text: string, options?: ProofreadOptions): Promise<EnhancedProofreadResult> {
    this.ensureInitialized()

    try {
      // Validate and sanitize input
      if (this.config.enableValidation) {
        const validation = validateTextInput(text)
        if (!validation.valid) {
          throw validation.error!
        }
        // Note: We don't sanitize for proofreading as we need to preserve original text
      }

      // Check if chunking is needed
      if (this.config.enableChunking && needsChunking(text, CONTENT_LIMITS.maxCharacters)) {
        return this.proofreadChunked(text, options)
      }

      // Single proofread operation
      let result: ProofreadResult
      if (this.config.enableRetry) {
        result = await withRetry(
          () => proofreadText(this.proofreader!, text),
          this.config.retryOptions
        )
      } else {
        result = await proofreadText(this.proofreader!, text)
      }

      // Calculate statistics
      const stats = this.calculateStats(result.corrections)

      return {
        ...result,
        stats,
      }
    } catch (error) {
      this.handleError('proofread', error, { textLength: text.length })
      throw error
    }
  }

  /**
   * Get only the corrections array without the corrected text
   * @param text - The text to proofread
   * @param options - Options for this proofread operation
   * @returns Array of corrections
   */
  async getCorrectionsOnly(text: string, options?: ProofreadOptions): Promise<Correction[]> {
    const result = await this.proofread(text, options)
    return result.corrections
  }

  /**
   * Get only the corrected text without correction details
   * @param text - The text to proofread
   * @param options - Options for this proofread operation
   * @returns The corrected text
   */
  async getCorrectedText(text: string, options?: ProofreadOptions): Promise<string> {
    const result = await this.proofread(text, options)
    return result.corrected
  }

  /**
   * Group corrections by error type
   * @param corrections - Array of corrections to group
   * @returns Corrections organized by type
   */
  groupCorrectionsByType(corrections: Correction[]): CorrectionsByType {
    return {
      grammar: corrections.filter(c => c.errorType === 'grammar'),
      spelling: corrections.filter(c => c.errorType === 'spelling'),
      punctuation: corrections.filter(c => c.errorType === 'punctuation'),
      style: corrections.filter(c => c.errorType === 'style'),
    }
  }

  /**
   * Process long text in chunks
   * @private
   */
  private async proofreadChunked(text: string, options?: ProofreadOptions): Promise<EnhancedProofreadResult> {
    const chunks = chunkText(text, { maxChunkSize: CONTENT_LIMITS.chunkSize })
    const allCorrections: Correction[] = []
    const correctedChunks: TextChunk[] = []
    let cumulativeOffset = 0

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i]

      // Report progress
      if (options?.onProgress) {
        options.onProgress(i + 1, chunks.length)
      }

      let result: ProofreadResult
      if (this.config.enableRetry) {
        result = await withRetry(
          () => proofreadText(this.proofreader!, chunk.text),
          this.config.retryOptions
        )
      } else {
        result = await proofreadText(this.proofreader!, chunk.text)
      }

      // Adjust correction indices to account for chunk position in original text
      const adjustedCorrections = result.corrections.map(correction => ({
        ...correction,
        startIndex: correction.startIndex + cumulativeOffset,
        endIndex: correction.endIndex + cumulativeOffset,
      }))

      allCorrections.push(...adjustedCorrections)

      correctedChunks.push({
        ...chunk,
        text: result.corrected,
      })

      cumulativeOffset += chunk.text.length
    }

    const correctedText = reassembleChunks(correctedChunks)
    const stats = this.calculateStats(allCorrections)

    return {
      corrected: correctedText,
      corrections: allCorrections,
      stats,
    }
  }

  /**
   * Calculate statistics from corrections
   * @private
   */
  private calculateStats(corrections: Correction[]) {
    return {
      totalCorrections: corrections.length,
      grammarErrors: corrections.filter(c => c.errorType === 'grammar').length,
      spellingErrors: corrections.filter(c => c.errorType === 'spelling').length,
      punctuationErrors: corrections.filter(c => c.errorType === 'punctuation').length,
      styleIssues: corrections.filter(c => c.errorType === 'style').length,
    }
  }

  /**
   * Destroy the proofreader instance and free resources
   */
  destroy(): void {
    if (this.proofreader) {
      destroyProofreader(this.proofreader)
      this.proofreader = null
    }
    this.isInitialized = false
  }

  /**
   * Check if the service is initialized
   */
  get initialized(): boolean {
    return this.isInitialized
  }

  /**
   * Ensure the service is initialized before operations
   * @private
   */
  private ensureInitialized(): void {
    if (!this.isInitialized || !this.proofreader) {
      throw new ProofreaderError(
        'ProofreaderService not initialized. Call initialize() first.',
        'NOT_AVAILABLE'
      )
    }
  }

  /**
   * Handle errors with proper logging and reporting
   * @private
   */
  private handleError(operation: string, error: unknown, context: Record<string, unknown>): void {
    const proofreaderError = isProofreaderError(error)
      ? error
      : new ProofreaderError(`Operation failed: ${operation}`, 'UNKNOWN_ERROR', error)

    reportError({
      error: proofreaderError,
      context: { operation: `ProofreaderService.${operation}`, ...context },
      severity: 'error',
      source: 'chrome-ai:proofreader-service',
    })
  }
}
