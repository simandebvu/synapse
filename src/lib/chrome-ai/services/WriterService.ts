import { reportError } from '@/lib/errors/report-error'
import { WriterError, isWriterError } from '../errors'
import { createWriter, destroyWriter, writeText, writeTextStreaming } from '../writer'
import { validateTextInput, validateContext } from '../utils/validator'
import { sanitizeText, escapeContext } from '../utils/sanitizer'
import { chunkText, reassembleChunks, needsChunking, type TextChunk } from '../utils/contentChunker'
import { withRetry, type RetryOptions } from '../utils/retryHandler'
import { CONTENT_LIMITS } from '../constants'
import type {
  AIWriter,
  AIWriterCreateOptions,
  AIModelDownloadProgress,
  AIWriterTone,
  AIWriterLength,
} from '../types'

export interface WriterServiceConfig {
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
   * The tone for generated text
   * @default 'neutral'
   */
  tone?: AIWriterTone

  /**
   * The format of generated text
   * @default 'plain-text'
   */
  format?: 'markdown' | 'plain-text'

  /**
   * Target length for generated text
   * @default 'medium'
   */
  length?: AIWriterLength

  /**
   * Shared context for all writing operations
   */
  sharedContext?: string

  /**
   * Monitor download progress when model needs to be downloaded
   * Callback receives download progress updates
   */
  monitor?: (progress: AIModelDownloadProgress) => void
}

export interface WriteOptions {
  /**
   * Additional context specific to this writing operation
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

export interface ExpandTextOptions extends WriteOptions {
  /**
   * Target length for expansion
   */
  targetLength?: AIWriterLength
}

export interface AdjustToneOptions extends WriteOptions {
  /**
   * Target tone for the text
   */
  targetTone: AIWriterTone
}

/**
 * WriterService - Main business logic class for text generation
 *
 * This service provides high-level text generation with:
 * - Automatic validation and sanitization
 * - Content chunking for long text
 * - Retry logic for reliability
 * - Tone adjustment capabilities
 * - Text expansion features
 *
 * @example
 * ```typescript
 * const writerService = new WriterService({
 *   tone: 'neutral',
 *   length: 'medium',
 *   enableRetry: true,
 * })
 *
 * await writerService.initialize()
 *
 * // Generate text
 * const result = await writerService.write('Brief outline for blog post')
 *
 * // Expand text
 * const expanded = await writerService.expandText('Short intro', {
 *   targetLength: 'long'
 * })
 *
 * // Adjust tone
 * const formal = await writerService.adjustTone('casual text here', {
 *   targetTone: 'formal'
 * })
 * ```
 */
export class WriterService {
  private config: Required<Omit<WriterServiceConfig, 'monitor' | 'sharedContext'>> & {
    monitor?: (progress: AIModelDownloadProgress) => void
    sharedContext?: string
  }

  private writer: AIWriter | null = null
  private isInitialized = false

  constructor(config: WriterServiceConfig = {}) {
    this.config = {
      enableRetry: config.enableRetry ?? true,
      retryOptions: config.retryOptions ?? {},
      enableChunking: config.enableChunking ?? true,
      enableValidation: config.enableValidation ?? true,
      tone: config.tone ?? 'neutral',
      format: config.format ?? 'plain-text',
      length: config.length ?? 'medium',
      monitor: config.monitor,
      sharedContext: config.sharedContext,
    }
  }

  /**
   * Initialize the Writer API
   * Must be called before using any write methods
   */
  async initialize(options?: AIWriterCreateOptions): Promise<void> {
    if (this.isInitialized) {
      return
    }

    try {
      const createOptions: AIWriterCreateOptions = {
        tone: options?.tone || this.config.tone,
        format: options?.format || this.config.format,
        length: options?.length || this.config.length,
        sharedContext: options?.sharedContext || this.config.sharedContext,
        ...options,
      }

      if (options?.monitor || this.config.monitor) {
        createOptions.monitor = options?.monitor || this.config.monitor
      }

      if (this.config.enableRetry) {
        this.writer = await withRetry(
          () => createWriter(createOptions),
          this.config.retryOptions
        )
      } else {
        this.writer = await createWriter(createOptions)
      }

      this.isInitialized = true
    } catch (error) {
      const writerError = isWriterError(error)
        ? error
        : new WriterError('Failed to initialize WriterService', 'INITIALIZATION_FAILED', error)

      reportError({
        error: writerError,
        context: { operation: 'WriterService.initialize', options },
        severity: 'error',
        source: 'chrome-ai:writer-service',
      })

      throw writerError
    }
  }

  /**
   * Generate text from a prompt
   * @param prompt - The input prompt or text to generate from
   * @param options - Options for this write operation
   * @returns Generated text
   */
  async write(prompt: string, options?: WriteOptions): Promise<string> {
    this.ensureInitialized()

    try {
      // Validate and sanitize input
      if (this.config.enableValidation) {
        const validation = validateTextInput(prompt)
        if (!validation.valid) {
          throw validation.error!
        }
        prompt = sanitizeText(prompt)

        if (options?.context) {
          const contextValidation = validateContext(options.context)
          if (!contextValidation.valid) {
            throw contextValidation.error!
          }
          options.context = escapeContext(options.context)
        }
      }

      // Check if chunking is needed
      if (this.config.enableChunking && needsChunking(prompt, CONTENT_LIMITS.maxCharacters)) {
        return this.writeChunked(prompt, options)
      }

      // Single write operation
      if (this.config.enableRetry) {
        return await withRetry(
          () => writeText(this.writer!, prompt, options),
          this.config.retryOptions
        )
      }

      return await writeText(this.writer!, prompt, options)
    } catch (error) {
      this.handleError('write', error, { promptLength: prompt.length, options })
      throw error
    }
  }

  /**
   * Generate text with streaming output
   * @param prompt - The input prompt or text to generate from
   * @param onChunk - Callback for each chunk of generated text
   * @param options - Options for this write operation
   */
  async writeStream(
    prompt: string,
    onChunk: (chunk: string) => void,
    options?: WriteOptions
  ): Promise<void> {
    this.ensureInitialized()

    try {
      // Validate and sanitize input
      if (this.config.enableValidation) {
        const validation = validateTextInput(prompt)
        if (!validation.valid) {
          throw validation.error!
        }
        prompt = sanitizeText(prompt)

        if (options?.context) {
          const contextValidation = validateContext(options.context)
          if (!contextValidation.valid) {
            throw contextValidation.error!
          }
          options.context = escapeContext(options.context)
        }
      }

      const stream = writeTextStreaming(this.writer!, prompt, options)

      for await (const chunk of stream) {
        onChunk(chunk)
      }
    } catch (error) {
      this.handleError('writeStream', error, { promptLength: prompt.length, options })
      throw error
    }
  }

  /**
   * Expand brief text into more detailed version
   * @param briefText - The brief text to expand
   * @param options - Options for text expansion
   * @returns Expanded text
   */
  async expandText(briefText: string, options?: ExpandTextOptions): Promise<string> {
    const lengthDescriptions = {
      short: 'concise but more detailed',
      medium: 'moderately detailed',
      long: 'comprehensive and detailed',
    }

    const targetLength = options?.targetLength || 'medium'
    const lengthDesc = lengthDescriptions[targetLength]

    const prompt = `Expand the following brief text into a ${lengthDesc} version while maintaining the core message and meaning:\n\n${briefText}`

    return this.write(prompt, {
      context: options?.context,
      signal: options?.signal,
      onProgress: options?.onProgress,
    })
  }

  /**
   * Adjust the tone of text while preserving meaning
   * @param text - The text to adjust
   * @param options - Options including target tone
   * @returns Text with adjusted tone
   */
  async adjustTone(text: string, options: AdjustToneOptions): Promise<string> {
    const toneDescriptions = {
      formal: 'professional and formal',
      neutral: 'balanced and neutral',
      casual: 'friendly and conversational',
    }

    const toneDesc = toneDescriptions[options.targetTone]

    const prompt = `Rewrite the following text in a ${toneDesc} tone while preserving the exact meaning and key information:\n\n${text}`

    return this.write(prompt, {
      context: options?.context,
      signal: options?.signal,
      onProgress: options?.onProgress,
    })
  }

  /**
   * Process long text in chunks
   * @private
   */
  private async writeChunked(prompt: string, options?: WriteOptions): Promise<string> {
    const chunks = chunkText(prompt, { maxChunkSize: CONTENT_LIMITS.chunkSize })
    const results: TextChunk[] = []

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i]

      // Report progress
      if (options?.onProgress) {
        options.onProgress(i + 1, chunks.length)
      }

      let result: string
      if (this.config.enableRetry) {
        result = await withRetry(
          () => writeText(this.writer!, chunk.text, options),
          this.config.retryOptions
        )
      } else {
        result = await writeText(this.writer!, chunk.text, options)
      }

      results.push({
        ...chunk,
        text: result,
      })
    }

    return reassembleChunks(results)
  }

  /**
   * Destroy the writer instance and free resources
   */
  destroy(): void {
    if (this.writer) {
      destroyWriter(this.writer)
      this.writer = null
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
    if (!this.isInitialized || !this.writer) {
      throw new WriterError(
        'WriterService not initialized. Call initialize() first.',
        'NOT_AVAILABLE'
      )
    }
  }

  /**
   * Handle errors with proper logging and reporting
   * @private
   */
  private handleError(operation: string, error: unknown, context: Record<string, unknown>): void {
    const writerError = isWriterError(error)
      ? error
      : new WriterError(`Operation failed: ${operation}`, 'UNKNOWN_ERROR', error)

    reportError({
      error: writerError,
      context: { operation: `WriterService.${operation}`, ...context },
      severity: 'error',
      source: 'chrome-ai:writer-service',
    })
  }
}
