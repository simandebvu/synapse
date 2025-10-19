import type { FormatType } from '../types'
import { PromptService, type PromptServiceConfig } from './PromptService'
import { getFormatConfig, isValidFormatCombination } from '@/constants/formats'
import { validateTextInput, sanitizeText } from '../utils'
import { PromptError } from '../errors'

export interface FormatTransformConfig extends Omit<PromptServiceConfig, 'initialPrompts'> {
  /**
   * Reading level for the output (optional)
   */
  readingLevel?: string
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
    // Validate input
    const validation = validateTextInput(content)
    if (!validation.valid) {
      throw new PromptError(
        `Invalid input content: ${validation.error?.message || 'Validation failed'}`,
        'INVALID_INPUT'
      )
    }

    // Sanitize content
    const sanitizedContent = sanitizeText(content)

    const formatConfig = getFormatConfig(format)
    if (!formatConfig) {
      throw new PromptError(`Unknown format type: ${format}`, 'INVALID_INPUT')
    }

    const readingLevel = options?.readingLevel || this.config.readingLevel
    const prompt = this.buildFormatPrompt(sanitizedContent, format, readingLevel)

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
    // Validate input
    const validation = validateTextInput(content)
    if (!validation.valid) {
      throw new PromptError(
        `Invalid input content: ${validation.error?.message || 'Validation failed'}`,
        'INVALID_INPUT'
      )
    }

    // Sanitize content
    const sanitizedContent = sanitizeText(content)

    const formatConfig = getFormatConfig(format)
    if (!formatConfig) {
      throw new PromptError(`Unknown format type: ${format}`, 'INVALID_INPUT')
    }

    const readingLevel = options?.readingLevel || this.config.readingLevel
    const prompt = this.buildFormatPrompt(sanitizedContent, format, readingLevel)

    yield* this.promptService.promptStream(prompt, {
      signal: options?.signal,
    })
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
        'Invalid format combination. Summary cannot be combined with other formats, and at least one format must be selected.',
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
        'Invalid format combination. Summary cannot be combined with other formats, and at least one format must be selected.',
        'INVALID_INPUT'
      )
    }

    for (const format of formats) {
      if (options?.signal?.aborted) {
        throw new PromptError('Content transformation was cancelled by user', 'ABORTED')
      }

      let fullContent = ''

      for await (const chunk of this.transformToFormatStreaming(content, format, options)) {
        fullContent += chunk
        yield { format, content: fullContent, isComplete: false }
      }

      yield { format, content: fullContent, isComplete: true }
    }
  }

  /**
   * Build a prompt for transforming content into a specific format
   */
  private buildFormatPrompt(
    content: string,
    format: FormatType,
    readingLevel?: string
  ): string {
    const formatConfig = getFormatConfig(format)
    if (!formatConfig) {
      throw new Error(`Unknown format type: ${format}`)
    }

    const readingLevelInstruction = readingLevel
      ? `\nIMPORTANT: Adapt the language to a ${readingLevel} reading level.`
      : ''

    const prompts: Record<FormatType, string> = {
      bullets: `Transform the following content into clear, concise bullet points. Each bullet point should capture a key idea or piece of information. Use proper bullet point formatting with • symbols.${readingLevelInstruction}

Content to transform:
${content}

Transform this into bullet points:`,

      paragraphs: `Rewrite the following content as well-structured paragraphs. Organize the information into logical, flowing paragraphs that are easy to read. Each paragraph should focus on a specific topic or idea.${readingLevelInstruction}

Content to transform:
${content}

Rewrite this as paragraphs:`,

      steps: `Transform the following content into a clear step-by-step format. Number each step sequentially (1., 2., 3., etc.). Each step should be actionable and easy to follow.${readingLevelInstruction}

Content to transform:
${content}

Transform this into numbered steps:`,

      qa: `Transform the following content into a question and answer format. Create relevant questions that cover the key points, and provide clear, concise answers. Format as "Q: [question]" followed by "A: [answer]".${readingLevelInstruction}

Content to transform:
${content}

Transform this into Q&A format:`,

      summary: `Create a concise summary of the following content. Capture the main points and key takeaways in a brief, easy-to-understand format. The summary should be comprehensive but much shorter than the original.${readingLevelInstruction}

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
