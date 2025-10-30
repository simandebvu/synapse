import type { FormatType } from '../types'
import { PromptService, type PromptServiceConfig } from './PromptService'
import { getFormatConfig, isValidFormatCombination } from '@/constants/formats'
import { findLanguageByCode } from '@/constants/languages'
import {
  validateTextInput,
  sanitizeText,
  chunkText,
  needsChunking,
  reassembleChunks,
  type TextChunk,
} from '../utils'
import { PromptError } from '../errors'

export interface FormatTransformConfig extends Omit<PromptServiceConfig, 'initialPrompts'> {
  /**
   * Reading level for the output (optional)
   */
  readingLevel?: string

  /**
   * Target language for the output (optional)
   */
  targetLanguage?: string
}

export interface TransformOptions {
  /**
   * Abort signal for cancellation
   */
  signal?: AbortSignal

  /**
   * Override reading level for this specific transformation
   */
  readingLevel?: string

  /**
   * Override target language for this specific transformation
   */
  targetLanguage?: string
}

interface ChunkPromptContext {
  index: number
  total: number
  previousContext?: string
}

/**
 * Service for transforming content into different structured formats
 * Uses Chrome AI Prompt API to restructure text into bullets, paragraphs, steps, Q&A, or summaries
 */
export class FormatTransformService {
  private promptService: PromptService
  private config: FormatTransformConfig

  constructor(config: FormatTransformConfig = {}) {
    this.config = config
    this.promptService = new PromptService({
      ...config,
      enableRetry: config.enableRetry ?? true,
      enableValidation: config.enableValidation ?? true,
      temperature: config.temperature ?? 0.7,
      topK: config.topK ?? 40,
    })
  }

  /**
   * Initialize the service by creating a Prompt API session
   */
  async initialize(): Promise<void> {
    await this.promptService.initialize()
  }

  /**
   * Transform content into a single format
   */
  async transformToFormat(
    content: string,
    format: FormatType,
    options?: TransformOptions
  ): Promise<string> {
    const sanitizedContent = sanitizeText(content)

    if (!sanitizedContent) {
      throw new PromptError('Input text cannot be empty after sanitization.', 'INVALID_INPUT')
    }

    const formatConfig = getFormatConfig(format)
    if (!formatConfig) {
      throw new PromptError(`Unknown format type: ${format}`, 'INVALID_INPUT')
    }

    const readingLevel = options?.readingLevel || this.config.readingLevel
    const targetLanguage = options?.targetLanguage || this.config.targetLanguage

    if (needsChunking(sanitizedContent)) {
      return this.transformToFormatChunked(
        sanitizedContent,
        format,
        readingLevel,
        targetLanguage,
        options
      )
    }

    const validation = validateTextInput(sanitizedContent)
    if (!validation.valid) {
      throw new PromptError(
        `Invalid input content: ${validation.error?.message || 'Validation failed'}`,
        'INVALID_INPUT',
        validation.error
      )
    }

    const prompt = this.buildFormatPrompt(
      sanitizedContent,
      format,
      readingLevel,
      targetLanguage
    )

    const result = await this.promptService.prompt(prompt, {
      signal: options?.signal,
    })

    return result
  }

  /**
   * Transform content into a single format with streaming
   */
  async *transformToFormatStreaming(
    content: string,
    format: FormatType,
    options?: TransformOptions
  ): AsyncIterable<string> {
    const sanitizedContent = sanitizeText(content)

    if (!sanitizedContent) {
      throw new PromptError('Input text cannot be empty after sanitization.', 'INVALID_INPUT')
    }

    const formatConfig = getFormatConfig(format)
    if (!formatConfig) {
      throw new PromptError(`Unknown format type: ${format}`, 'INVALID_INPUT')
    }

    const readingLevel = options?.readingLevel || this.config.readingLevel
    const targetLanguage = options?.targetLanguage || this.config.targetLanguage

    if (needsChunking(sanitizedContent)) {
      yield* this.transformToFormatStreamingChunked(
        sanitizedContent,
        format,
        readingLevel,
        targetLanguage,
        options
      )
      return
    }

    const validation = validateTextInput(sanitizedContent)
    if (!validation.valid) {
      throw new PromptError(
        `Invalid input content: ${validation.error?.message || 'Validation failed'}`,
        'INVALID_INPUT',
        validation.error
      )
    }

    const prompt = this.buildFormatPrompt(
      sanitizedContent,
      format,
      readingLevel,
      targetLanguage
    )

    yield* this.promptService.promptStream(prompt, {
      signal: options?.signal,
    })
  }

  private async transformToFormatChunked(
    content: string,
    format: FormatType,
    readingLevel: string | undefined,
    targetLanguage: string | undefined,
    options?: TransformOptions
  ): Promise<string> {
    const chunks = chunkText(content)

    if (chunks.length === 0) {
      throw new PromptError('Input text cannot be empty after sanitization.', 'INVALID_INPUT')
    }

    const processedChunks: TextChunk[] = []

    for (const chunk of chunks) {
      if (options?.signal?.aborted) {
        throw new PromptError('Content transformation was cancelled by user', 'ABORTED')
      }

      const validation = validateTextInput(chunk.text)
      if (!validation.valid) {
        throw new PromptError(
          `Invalid input content in chunk ${chunk.index + 1}: ${validation.error?.message || 'Validation failed'}`,
          'INVALID_INPUT',
          validation.error
        )
      }

      const prompt = this.buildFormatPrompt(chunk.text, format, readingLevel, targetLanguage, {
        index: chunk.index,
        total: chunks.length,
        previousContext: chunk.context,
      })

      const result = await this.promptService.prompt(prompt, {
        signal: options?.signal,
      })

      processedChunks.push({
        text: result,
        index: chunk.index,
      })
    }

    return reassembleChunks(processedChunks)
  }

  private async *transformToFormatStreamingChunked(
    content: string,
    format: FormatType,
    readingLevel: string | undefined,
    targetLanguage: string | undefined,
    options?: TransformOptions
  ): AsyncIterable<string> {
    const chunks = chunkText(content)

    if (chunks.length === 0) {
      return
    }

    const processedChunks: TextChunk[] = []
    let emittedLength = 0

    for (const chunk of chunks) {
      if (options?.signal?.aborted) {
        throw new PromptError('Content transformation was cancelled by user', 'ABORTED')
      }

      const validation = validateTextInput(chunk.text)
      if (!validation.valid) {
        throw new PromptError(
          `Invalid input content in chunk ${chunk.index + 1}: ${validation.error?.message || 'Validation failed'}`,
          'INVALID_INPUT',
          validation.error
        )
      }

      const prompt = this.buildFormatPrompt(chunk.text, format, readingLevel, targetLanguage, {
        index: chunk.index,
        total: chunks.length,
        previousContext: chunk.context,
      })

      let chunkOutput = ''
      const stream = this.promptService.promptStream(prompt, {
        signal: options?.signal,
      })

      for await (const partial of stream) {
        chunkOutput += partial

        const combined = reassembleChunks([
          ...processedChunks,
          {
            text: chunkOutput,
            index: chunk.index,
          },
        ])

        const delta = combined.slice(emittedLength)
        if (delta.length > 0) {
          emittedLength = combined.length
          yield delta
        }
      }

      processedChunks.push({
        text: chunkOutput,
        index: chunk.index,
      })
    }
  }

  /**
   * Transform content into multiple formats sequentially
   * Returns an object with each format as a key
   */
  async transformToMultipleFormats(
    content: string,
    formats: FormatType[],
    options?: TransformOptions
  ): Promise<Record<FormatType, string>> {
    // Validate format combination
    if (!isValidFormatCombination(formats)) {
      throw new PromptError(
        'Invalid format combination. At least one format must be selected.',
        'INVALID_INPUT'
      )
    }

    const results: Partial<Record<FormatType, string>> = {}

    for (const format of formats) {
      if (options?.signal?.aborted) {
        throw new PromptError('Content transformation was cancelled by user', 'ABORTED')
      }

      results[format] = await this.transformToFormat(content, format, options)
    }

    return results as Record<FormatType, string>
  }

  /**
   * Transform content into multiple formats with streaming
   * Yields results as they complete
   */
  async *transformToMultipleFormatsStreaming(
    content: string,
    formats: FormatType[],
    options?: TransformOptions
  ): AsyncIterable<{ format: FormatType; content: string; isComplete: boolean }> {
    // Validate format combination
    if (!isValidFormatCombination(formats)) {
      throw new PromptError(
        'Invalid format combination. At least one format must be selected.',
        'INVALID_INPUT'
      )
    }

    for (const format of formats) {
      if (options?.signal?.aborted) {
        throw new PromptError('Content transformation was cancelled by user', 'ABORTED')
      }

      let fullContent = ''
      let chunkCount = 0

      for await (const chunk of this.transformToFormatStreaming(content, format, options)) {
        fullContent += chunk
        chunkCount++

        console.log(`[FormatTransform] ${format} chunk ${chunkCount}: length=${chunk.length}, total=${fullContent.length}`)

        // Always split chunks for consistent streaming (more aggressive)
        // Even small chunks get split for smooth progressive display
        if (chunk.length > 20) {
          // Split chunks into words for progressive display
          const words = chunk.split(/(\s+)/)
          let accumulated = fullContent.slice(0, fullContent.length - chunk.length)

          for (const word of words) {
            accumulated += word
            yield { format, content: accumulated, isComplete: false }
            // Delay for smooth animation (adjusted for better visibility)
            if (word.trim()) {
              await new Promise(resolve => setTimeout(resolve, 15))
            }
          }
        } else {
          // Very small chunk, emit as-is
          yield { format, content: fullContent, isComplete: false }
        }
      }

      console.log(`[FormatTransform] ${format} complete: ${chunkCount} chunks, ${fullContent.length} chars total`)
      yield { format, content: fullContent, isComplete: true }
    }
  }

  /**
   * Build a prompt for transforming content into a specific format
   */
  private buildFormatPrompt(
    content: string,
    format: FormatType,
    readingLevel?: string,
    targetLanguage?: string,
    chunkContext?: ChunkPromptContext
  ): string {
    const formatConfig = getFormatConfig(format)
    if (!formatConfig) {
      throw new PromptError(`Unknown format type: ${format}`, 'INVALID_INPUT')
    }

    const guidanceSegments: string[] = []

    if (readingLevel) {
      guidanceSegments.push(`IMPORTANT: Adapt the language to a ${readingLevel} reading level.`)
    }

    if (targetLanguage) {
      const languageDetails = findLanguageByCode(targetLanguage)
      const languageLabel = languageDetails?.name ?? targetLanguage
      guidanceSegments.push(
        `IMPORTANT: Produce the output in ${languageLabel} (language code: ${targetLanguage}).`
      )
    }

    if (chunkContext) {
      const chunkGuidance: string[] = [
        `You are processing part ${chunkContext.index + 1} of ${chunkContext.total} of a larger document. Maintain continuity with prior sections, avoid repeating earlier information, and keep transitions smooth.`,
      ]

      if (chunkContext.previousContext) {
        chunkGuidance.push(
          `Previous section context (use only for continuity, do not restate verbatim):\n${chunkContext.previousContext}`
        )
      }

      guidanceSegments.push(chunkGuidance.join('\n'))
    }

    const additionalGuidance =
      guidanceSegments.length > 0 ? `\n${guidanceSegments.join('\n')}` : ''

    const prompts: Record<FormatType, string> = {
      bullets: `Transform the following content into clear, concise bullet points. Each bullet point should capture a key idea or piece of information. Use proper bullet point formatting with • symbols.${additionalGuidance}

Content to transform:
${content}

Transform this into bullet points:`,

      paragraphs: `Rewrite the following content as well-structured paragraphs. Organize the information into logical, flowing paragraphs that are easy to read. Each paragraph should focus on a specific topic or idea.${additionalGuidance}

Content to transform:
${content}

Rewrite this as paragraphs:`,

      steps: `Transform the following content into a clear step-by-step format. Number each step sequentially (1., 2., 3., etc.). Each step should be actionable and easy to follow.${additionalGuidance}

Content to transform:
${content}

Transform this into numbered steps:`,

      qa: `Transform the following content into a question and answer format. Create relevant questions that cover the key points, and provide clear, concise answers. Format as "Q: [question]" followed by "A: [answer]".${additionalGuidance}

Content to transform:
${content}

Transform this into Q&A format:`,

      summary: `Create a concise summary of the following content. Capture the main points and key takeaways in a brief, easy-to-understand format. The summary should be comprehensive but much shorter than the original.${additionalGuidance}

Content to transform:
${content}

Provide a summary:`,
    }

    return prompts[format]
  }

  /**
   * Destroy the service and free up resources
   */
  async destroy(): Promise<void> {
    await this.promptService.destroy()
  }

  /**
   * Check if the service is initialized
   */
  get isInitialized(): boolean {
    return this.promptService.isServiceInitialized()
  }

  /**
   * Get the underlying prompt service (for advanced use cases)
   */
  get prompt(): PromptService {
    return this.promptService
  }
}
