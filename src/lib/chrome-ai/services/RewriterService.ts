import { reportError } from '@/lib/errors/report-error'
import { RewriterError, isRewriterError } from '../errors'
import { createRewriter, destroyRewriter, rewriteText, rewriteTextStreaming } from '../rewriter'
import { validateTextInput, validateContext } from '../utils/validator'
import { sanitizeText, escapeContext } from '../utils/sanitizer'
import { chunkText, reassembleChunks, needsChunking, type TextChunk } from '../utils/contentChunker'
import { withRetry, type RetryOptions } from '../utils/retryHandler'
import { READING_LEVELS, CONTENT_LIMITS } from '../constants'
import type {
  AIRewriter,
  AIRewriterCreateOptions,
  AIRewriteOptions,
  AIModelDownloadProgress,
  ReadingLevel,
} from '../types'

export interface RewriterServiceConfig {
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
   * Shared context for all rewrite operations
   */
  sharedContext?: string

  /**
   * Output language for rewritten text
   * Supported: 'en' (English), 'es' (Spanish), 'ja' (Japanese)
   * @default 'en'
   */
  language?: 'en' | 'es' | 'ja'

  /**
   * Monitor download progress when model needs to be downloaded
   * Callback receives download progress updates
   */
  monitor?: (progress: AIModelDownloadProgress) => void
}

export interface SimplifyOptions {
  /**
   * Target reading level
   */
  readingLevel: ReadingLevel

  /**
   * Additional context for this operation
   */
  context?: string

  /**
   * Abort signal
   */
  signal?: AbortSignal

  /**
   * Progress callback for chunked processing
   */
  onProgress?: (current: number, total: number) => void
}

/**
 * RewriterService - Main business logic class for text simplification
 *
 * This service provides high-level text simplification with:
 * - Automatic validation and sanitization
 * - Content chunking for long text
 * - Retry logic for reliability
 * - Reading level presets
 * - Error handling and recovery
 *
 * @example
 * ```typescript
 * const service = new RewriterService({
 *   enableRetry: true,
 *   enableChunking: true
 * })
 *
 * await service.initialize()
 *
 * const simplified = await service.simplify(complexText, {
 *   readingLevel: 'elementary',
 *   onProgress: (current, total) => console.log(`${current}/${total}`)
 * })
 *
 * service.destroy()
 * ```
 */
export class RewriterService {
  private config: Omit<Required<RewriterServiceConfig>, 'monitor'> & {
    monitor?: (progress: AIModelDownloadProgress) => void
  }
  private rewriter: AIRewriter | null = null
  private isInitialized = false

  constructor(config: RewriterServiceConfig = {}) {
    this.config = {
      enableRetry: config.enableRetry ?? true,
      retryOptions: config.retryOptions ?? {},
      enableChunking: config.enableChunking ?? true,
      enableValidation: config.enableValidation ?? true,
      sharedContext: config.sharedContext ?? '',
      language: config.language ?? 'en', // Default to English
      monitor: config.monitor,
    }
  }

  /**
   * Initialize the rewriter service
   * Must be called before using the service
   * @param options - Rewriter creation options
   */
  async initialize(options?: AIRewriterCreateOptions): Promise<void> {
    if (this.isInitialized) {
      return
    }

    try {
      const createOptions: AIRewriterCreateOptions = {
        ...options,
        sharedContext: options?.sharedContext || this.config.sharedContext,
        language: options?.language || this.config.language, // Always include language
      }

      // Add monitor if provided
      if (options?.monitor || this.config.monitor) {
        createOptions.monitor = options?.monitor || this.config.monitor
      }

      // Create rewriter with retry if enabled
      if (this.config.enableRetry) {
        this.rewriter = await withRetry(
          () => createRewriter(createOptions),
          this.config.retryOptions
        )
      } else {
        this.rewriter = await createRewriter(createOptions)
      }

      this.isInitialized = true
    } catch (error) {
      const rewriterError = isRewriterError(error)
        ? error
        : new RewriterError('Failed to initialize RewriterService', 'INITIALIZATION_FAILED', error)

      reportError({
        error: rewriterError,
        context: { operation: 'RewriterService.initialize', options },
        severity: 'error',
        source: 'chrome-ai:service',
      })

      throw rewriterError
    }
  }

  /**
   * Simplify text to a target reading level
   * Main method for text simplification with reading level presets
   * @param content - Text to simplify
   * @param options - Simplification options
   * @returns Simplified text
   */
  async simplify(content: string, options: SimplifyOptions): Promise<string> {
    this.ensureInitialized()

    // Get reading level configuration
    const levelConfig = READING_LEVELS[options.readingLevel]
    if (!levelConfig) {
      throw new RewriterError(
        `Invalid reading level: ${options.readingLevel}`,
        'INVALID_INPUT'
      )
    }

    // Build rewrite options from reading level
    const rewriteOptions: AIRewriteOptions = {
      tone: levelConfig.tone,
      length: levelConfig.length,
      context: options.context,
      signal: options.signal,
      language: this.config.language, // Include language from config
    }

    return this.rewrite(content, rewriteOptions, options.onProgress)
  }

  /**
   * Rewrite text with custom options
   * @param content - Text to rewrite
   * @param options - Rewrite options
   * @param onProgress - Progress callback
   * @returns Rewritten text
   */
  async rewrite(
    content: string,
    options?: AIRewriteOptions,
    onProgress?: (current: number, total: number) => void
  ): Promise<string> {
    this.ensureInitialized()

    try {
      // Validate and sanitize input
      if (this.config.enableValidation) {
        const validation = validateTextInput(content)
        if (!validation.valid) {
          throw validation.error!
        }

        content = sanitizeText(content)

        if (options?.context) {
          const contextValidation = validateContext(options.context)
          if (!contextValidation.valid) {
            throw contextValidation.error!
          }
          options.context = escapeContext(options.context)
        }
      }

      // Ensure language is always included in options
      const mergedOptions: AIRewriteOptions = {
        ...options,
        language: options?.language || this.config.language, // Default to config language
      }

      // Check if chunking is needed
      if (this.config.enableChunking && needsChunking(content, CONTENT_LIMITS.chunkSize)) {
        return this.rewriteChunked(content, mergedOptions, onProgress)
      }

      // Single rewrite operation
      return this.rewriteSingle(content, mergedOptions)
    } catch (error) {
      this.handleError('rewrite', error, { contentLength: content.length, options })
      throw error
    }
  }

  /**
   * Rewrite text with streaming output
   * @param content - Text to rewrite
   * @param options - Rewrite options
   * @returns Async iterable of text chunks
   */
  async *rewriteStream(
    content: string,
    options?: AIRewriteOptions
  ): AsyncIterable<string> {
    this.ensureInitialized()

    try {
      // Validate and sanitize
      if (this.config.enableValidation) {
        const validation = validateTextInput(content)
        if (!validation.valid) {
          throw validation.error!
        }
        content = sanitizeText(content)
      }

      // Ensure language is always included in options
      const mergedOptions: AIRewriteOptions = {
        ...options,
        language: options?.language || this.config.language, // Default to config language
      }

      // Stream from rewriter
      const stream = rewriteTextStreaming(this.rewriter!, content, mergedOptions)
      for await (const chunk of stream) {
        yield chunk
      }
    } catch (error) {
      this.handleError('rewriteStream', error, { contentLength: content.length, options })
      throw error
    }
  }

  /**
   * Destroy the service and free resources
   */
  destroy(): void {
    if (this.rewriter) {
      destroyRewriter(this.rewriter)
      this.rewriter = null
    }
    this.isInitialized = false
  }

  /**
   * Check if service is initialized
   */
  get initialized(): boolean {
    return this.isInitialized
  }

  // Private methods

  private ensureInitialized(): void {
    if (!this.isInitialized || !this.rewriter) {
      throw new RewriterError(
        'RewriterService not initialized. Call initialize() first.',
        'NOT_AVAILABLE'
      )
    }
  }

  private async rewriteSingle(content: string, options?: AIRewriteOptions): Promise<string> {
    if (this.config.enableRetry) {
      return withRetry(
        () => rewriteText(this.rewriter!, content, options),
        this.config.retryOptions
      )
    }
    return rewriteText(this.rewriter!, content, options)
  }

  private async rewriteChunked(
    content: string,
    options?: AIRewriteOptions,
    onProgress?: (current: number, total: number) => void
  ): Promise<string> {
    // Split into chunks
    const chunks = chunkText(content)
    const processedChunks: TextChunk[] = []

    // Process each chunk
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i]

      // Build options with chunk context
      const chunkOptions: AIRewriteOptions = {
        ...options,
        context: chunk.context
          ? `${chunk.context}${options?.context ? ` | ${options.context}` : ''}`
          : options?.context,
      }

      // Rewrite chunk
      const rewritten = await this.rewriteSingle(chunk.text, chunkOptions)

      processedChunks.push({
        text: rewritten,
        index: chunk.index,
      })

      // Report progress
      onProgress?.(i + 1, chunks.length)
    }

    // Reassemble chunks
    return reassembleChunks(processedChunks)
  }

  private handleError(operation: string, error: unknown, context: Record<string, unknown>): void {
    const rewriterError = isRewriterError(error)
      ? error
      : new RewriterError(`Operation failed: ${operation}`, 'UNKNOWN_ERROR', error)

    reportError({
      error: rewriterError,
      context: { operation: `RewriterService.${operation}`, ...context },
      severity: 'error',
      source: 'chrome-ai:service',
    })
  }
}
