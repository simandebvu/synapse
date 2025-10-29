import { reportError } from '@/lib/errors/report-error'
import { RewriterError, isRewriterError } from '../errors'
import { createRewriter, destroyRewriter, rewriteText, rewriteTextStreaming } from '../rewriter'
import { validateTextInput, validateContext } from '../utils/validator'
import { sanitizeText, escapeContext } from '../utils/sanitizer'
import { chunkText, reassembleChunks, needsChunking, type TextChunk } from '../utils/contentChunker'
import { extractTechnicalTerms } from '../utils/technicalTerms'
import { withRetry, type RetryOptions } from '../utils/retryHandler'
import { READING_LEVELS, CONTENT_LIMITS } from '../constants'
import type {
  AIRewriter,
  AIRewriterCreateOptions,
  AIRewriteOptions,
  AIModelDownloadProgress,
  ReadingLevel,
  ReadingLevelConfig,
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
   * Additional context provided by the caller.
   * This text is appended to the generated simplification prompt.
   */
  context?: string

  /**
   * Specific technical terms that must be preserved verbatim.
   * Each term will be highlighted to the Rewriter with a request for a short explanation.
   */
  technicalTerms?: string[]

  /**
   * Additional custom instructions that augment the generated prompt.
   * Accepts either a single string or an array of bullet-point strings.
   */
  customInstructions?: string | string[]

  /**
   * Automatically detect likely technical terms from the input content.
   * @default true
   */
  autoDetectTechnicalTerms?: boolean

  /**
   * Abort signal
   */
  signal?: AbortSignal

  /**
   * Progress callback for chunked processing
   */
  onProgress?: (current: number, total: number) => void
}

export interface ProgressiveSimplifyResult {
  readingLevel: ReadingLevel
  text: string
}

export interface ProgressiveSimplifyOptions
  extends Omit<SimplifyOptions, 'readingLevel' | 'onProgress'> {
  /**
   * Ordered reading levels to iterate through.
   * Defaults to progressively simpler levels.
   */
  levels?: ReadingLevel[]

  /**
   * Feed the output of each stage into the next stage (progressive simplification).
   * @default true
   */
  chainResults?: boolean

  /**
   * Progress callback invoked for each chunk in each stage.
   * Provides stage index/level in addition to chunk progress.
   */
  onStageProgress?: (
    stageIndex: number,
    stageLevel: ReadingLevel,
    currentChunk: number,
    totalChunks: number
  ) => void

  /**
   * Callback invoked when a stage completes.
   */
  onStageComplete?: (
    result: ProgressiveSimplifyResult,
    stageIndex: number,
    totalStages: number
  ) => void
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

    const technicalTerms = this.determineTechnicalTerms(
      content,
      options.technicalTerms,
      options.autoDetectTechnicalTerms
    )
    const customInstructions = this.normaliseInstructions(options.customInstructions)

    const basePrompt = this.buildPromptInstructions(levelConfig, technicalTerms, customInstructions)
    const userContext = options.context ? this.formatUserContext(options.context) : undefined
    const combinedContext = this.mergeContextSegments(basePrompt, userContext)

    // Build rewrite options from reading level
    const rewriteOptions: AIRewriteOptions = {
      tone: levelConfig.tone,
      length: levelConfig.length,
      context: combinedContext,
      signal: options.signal,
      language: this.config.language, // Include language from config
    }

    return this.rewrite(content, rewriteOptions, options.onProgress)
  }

  /**
   * Generate multiple simplifications that progressively reduce reading complexity.
   * Each stage can optionally feed into the next one to provide incremental simplification.
   * @param content - Text to simplify
   * @param options - Progressive simplification options
   * @returns Array of simplification results ordered by requested levels
   */
  async simplifyProgressively(
    content: string,
    options: ProgressiveSimplifyOptions = {}
  ): Promise<ProgressiveSimplifyResult[]> {
    this.ensureInitialized()

    const {
      levels = ['adult', 'high-school', 'middle-school', 'elementary'],
      chainResults = true,
      onStageProgress,
      onStageComplete,
      ...restOptions
    } = options

    const uniqueLevels = levels.filter(
      (level, index, arr): level is ReadingLevel =>
        level in READING_LEVELS && arr.indexOf(level) === index
    )

    if (uniqueLevels.length === 0) {
      throw new RewriterError('No valid reading levels provided', 'INVALID_INPUT')
    }

    const totalStages = uniqueLevels.length
    const seededTerms =
      restOptions.autoDetectTechnicalTerms === false
        ? this.normaliseTermList(restOptions.technicalTerms)
        : this.determineTechnicalTerms(
            content,
            restOptions.technicalTerms,
            restOptions.autoDetectTechnicalTerms
          )

    const baseSimplifyOptions: Omit<SimplifyOptions, 'readingLevel'> = {
      ...restOptions,
      technicalTerms: seededTerms.length > 0 ? seededTerms : restOptions.technicalTerms,
    }

    const results: ProgressiveSimplifyResult[] = []
    let workingInput = content

    for (let index = 0; index < uniqueLevels.length; index++) {
      const level = uniqueLevels[index]

      const stageInput = chainResults ? workingInput : content
      const stageText = await this.simplify(stageInput, {
        ...baseSimplifyOptions,
        readingLevel: level,
        onProgress: onStageProgress
          ? (current, total) => onStageProgress(index, level, current, total)
          : undefined,
      })

      const result: ProgressiveSimplifyResult = {
        readingLevel: level,
        text: stageText,
      }

      results.push(result)
      onStageComplete?.(result, index, totalStages)

      if (chainResults) {
        workingInput = stageText
      }
    }

    return results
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

  private buildPromptInstructions(
    levelConfig: ReadingLevelConfig,
    technicalTerms: string[],
    customInstructions: string[]
  ): string | undefined {
    const { prompt, maxSentenceLength } = levelConfig

    const sections: string[] = []

    sections.push(this.ensureSentence(prompt.overview))
    sections.push(this.ensureSentence(`Audience: ${prompt.audience}`))

    if (typeof maxSentenceLength === 'number' && maxSentenceLength > 0) {
      sections.push(
        this.ensureSentence(
          `Aim for sentences with ${maxSentenceLength} words or fewer when possible without losing meaning.`
        )
      )
    }

    const styleGuidelines = this.joinGuidelines('Style guidelines', prompt.style)
    if (styleGuidelines) {
      sections.push(styleGuidelines)
    }

    const structureGuidelines = this.joinGuidelines('Structure', prompt.structure)
    if (structureGuidelines) {
      sections.push(structureGuidelines)
    }

    const comprehensionGuidelines = this.joinGuidelines('Comprehension', prompt.comprehension)
    if (comprehensionGuidelines) {
      sections.push(comprehensionGuidelines)
    }

    let terminologyGuidance = this.ensureSentence(prompt.terminology)
    if (technicalTerms.length > 0) {
      const formattedTerms = this.formatTermList(technicalTerms)
      terminologyGuidance = this.ensureSentence(
        `${prompt.terminology} Terms to preserve: ${formattedTerms}.`
      )
    }
    sections.push(terminologyGuidance)

    const additionalGuidelines = this.joinGuidelines('Additional instructions', customInstructions)
    if (additionalGuidelines) {
      sections.push(additionalGuidelines)
    }

    return sections.length > 0 ? sections.join('\n\n') : undefined
  }

  private determineTechnicalTerms(
    content: string,
    providedTerms?: string[],
    autoDetect?: boolean
  ): string[] {
    const manualTerms = this.normaliseTermList(providedTerms)

    if (autoDetect === false) {
      return manualTerms
    }

    const detectedTerms = extractTechnicalTerms(content, {
      additionalTerms: manualTerms,
    })

    return this.normaliseTermList([...manualTerms, ...detectedTerms])
  }

  private normaliseTermList(terms?: string[]): string[] {
    if (!terms || terms.length === 0) {
      return []
    }

    const unique: string[] = []
    const seen = new Set<string>()

    for (const raw of terms) {
      if (!raw) {
        continue
      }
      const trimmed = raw.trim()
      if (!trimmed) {
        continue
      }
      const key = trimmed.toLowerCase()
      if (seen.has(key)) {
        continue
      }
      seen.add(key)
      unique.push(trimmed)
    }

    return unique
  }

  private normaliseInstructions(input?: string | string[]): string[] {
    if (!input) {
      return []
    }

    const list = Array.isArray(input) ? input : [input]

    return list
      .map((value) => value.trim())
      .filter((value) => value.length > 0)
  }

  private formatUserContext(context: string): string | undefined {
    const trimmed = context.trim()
    if (!trimmed) {
      return undefined
    }
    return trimmed.startsWith('Additional context:') ? trimmed : `Additional context: ${trimmed}`
  }

  private mergeContextSegments(...segments: Array<string | undefined>): string | undefined {
    // Chrome's rewriter context becomes unstable beyond ~1k characters, so we clamp combined hints
    // to keep prompts deterministic even when multiple sections contribute extra instructions.
    const cleaned = segments
      .map((segment) => segment?.trim())
      .filter((segment): segment is string => Boolean(segment))

    if (cleaned.length === 0) {
      return undefined
    }

    let result = ''

    for (const segment of cleaned) {
      const candidate = result ? `${result}\n\n${segment}` : segment
      if (candidate.length > 1000) {
        if (!result) {
          return candidate.slice(0, 1000)
        }
        break
      }
      result = candidate
    }

    return result
  }

  private joinGuidelines(label: string, items: string[]): string | undefined {
    const normalised = items
      .map((item) => this.stripTrailingPeriod(item.trim()))
      .filter((item) => item.length > 0)

    if (normalised.length === 0) {
      return undefined
    }

    return `${label}: ${normalised.join('; ')}.`
  }

  private ensureSentence(text: string): string {
    const trimmed = text.trim()
    if (!trimmed) {
      return ''
    }
    return /[.?!]$/.test(trimmed) ? trimmed : `${trimmed}.`
  }

  private stripTrailingPeriod(text: string): string {
    return text.replace(/[.;]+$/g, '')
  }

  private formatTermList(terms: string[]): string {
    return terms.map((term) => this.stripTrailingPeriod(term)).join('; ')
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
    // Chrome's Rewriter API enforces payload caps (~8k tokens); chunkText() slices input into
    // ordered segments with overlap so we can process long documents without hitting hard limits.
    const chunks = chunkText(content)
    const processedChunks: TextChunk[] = []

    // Process each chunk
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i]

      // Preserve continuity by threading the previous chunk summary into the context payload.
      const chunkOptions: AIRewriteOptions = {
        ...options,
        context: this.mergeContextSegments(
          options?.context,
          chunk.context ? `Previous section context: ${chunk.context}` : undefined
        ),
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
