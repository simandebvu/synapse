import { reportError } from '@/lib/errors/report-error'
import { PromptService, type PromptServiceConfig } from './PromptService'
import { PromptError } from '../errors'
import { getReadingLevelConfig, READING_LEVELS } from '../constants'
import type {
  AIPromptMessage,
  AIPromptMultimodalContent,
  AIExpectedInput,
  AIExpectedOutput,
  ImageAnalysisBatchResult,
  ImageAnalysisOptions,
  ImageAnalysisResult,
  PromptImageInput,
  ReadingLevel,
  ReadingLevelConfig,
} from '../types'

const DEFAULT_TIMEOUT_MS = 10_000

const IMAGE_ANALYSIS_RESPONSE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    images: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          altText: { type: 'string' },
          summary: { type: 'string' },
          extractedText: { type: 'string' },
          chartExplanation: { type: 'string' },
          readingLevel: {
            type: 'string',
            enum: ['elementary', 'middle-school', 'high-school', 'adult'],
          },
          tags: {
            type: 'array',
            items: { type: 'string' },
          },
          warnings: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['id', 'altText', 'summary', 'extractedText', 'chartExplanation', 'readingLevel'],
        additionalProperties: false,
      },
    },
    overview: { type: 'string' },
  },
  required: ['images'],
  additionalProperties: true,
}

const IMAGE_ANALYSIS_SYSTEM_PROMPTS: AIPromptMessage[] = [
  {
    role: 'system',
    content:
      'You are an accessibility assistant that analyzes images. Always respond with strict JSON that matches the provided schema. Never include markdown, prose outside JSON, or commentary.',
  },
  {
    role: 'system',
    content:
      'For each image you receive: (1) generate concise alt text (max 2 sentences); (2) extract any legible on-screen text verbatim; (3) explain charts, graphs, or diagrams in 2-3 sentences when applicable; (4) provide a plain-language summary and optional tags. If a field has no content, return an empty string.',
  },
]

const DEFAULT_EXPECTED_INPUTS: AIExpectedInput[] = [
  { type: 'image' },
  { type: 'text', languages: ['en'] },
]

const DEFAULT_EXPECTED_OUTPUTS: AIExpectedOutput[] = [
  { type: 'text', languages: ['en'] },
]

const decodeBase64 = (base64: string): ArrayBuffer | null => {
  if (typeof base64 !== 'string' || base64.length === 0) {
    return null
  }

  if (typeof atob === 'function') {
    const byteString = atob(base64)
    const array = new Uint8Array(byteString.length)
    for (let i = 0; i < byteString.length; i++) {
      array[i] = byteString.charCodeAt(i)
    }
    return array.buffer
  }

  const bufferCtor = (globalThis as {
    Buffer?: {
      from(data: string, encoding: string): ArrayLike<number>
    }
  }).Buffer

  if (bufferCtor) {
    const bufferLike = bufferCtor.from(base64, 'base64')
    const uint8 = bufferLike instanceof Uint8Array ? bufferLike : Uint8Array.from(bufferLike)
    return uint8.buffer.slice(uint8.byteOffset, uint8.byteOffset + uint8.byteLength) as ArrayBuffer
  }

  return null
}

export interface ImageAnalysisServiceConfig {
  /**
   * Optional overrides for the underlying PromptService
   */
  promptConfig?: PromptServiceConfig

  /**
   * Default reading level when not specified per request
   */
  defaultReadingLevel?: ReadingLevel

  /**
   * Maximum time allowed per batch analysis in milliseconds (default: 10000)
   */
  maxProcessingTimeMs?: number
}

export class ImageAnalysisService {
  private readonly promptService: PromptService
  private readonly defaultReadingLevel: ReadingLevel
  private readonly maxProcessingTimeMs: number

  constructor(config: ImageAnalysisServiceConfig = {}) {
    const promptConfig: PromptServiceConfig = {
      enableRetry: config.promptConfig?.enableRetry ?? false,
      enableValidation: config.promptConfig?.enableValidation ?? false,
      retryOptions: config.promptConfig?.retryOptions,
      temperature: config.promptConfig?.temperature ?? 0.2,
      topK: config.promptConfig?.topK ?? 1,
      initialPrompts: config.promptConfig?.initialPrompts ?? IMAGE_ANALYSIS_SYSTEM_PROMPTS,
      expectedInputs:
        config.promptConfig?.expectedInputs ?? DEFAULT_EXPECTED_INPUTS.map((input) => ({ ...input })),
      expectedOutputs:
        config.promptConfig?.expectedOutputs ?? DEFAULT_EXPECTED_OUTPUTS.map((output) => ({ ...output })),
      monitor: config.promptConfig?.monitor,
    }

    this.promptService = new PromptService(promptConfig)
    this.defaultReadingLevel = config.defaultReadingLevel ?? 'adult'
    this.maxProcessingTimeMs = config.maxProcessingTimeMs ?? DEFAULT_TIMEOUT_MS
  }

  /**
   * Initialize the underlying Prompt session
   */
  async initialize(): Promise<void> {
    if (!this.promptService.isServiceInitialized()) {
      try {
        await this.promptService.initialize()
      } catch (error) {
        if (error instanceof PromptError) {
          if (error.code === 'NOT_SUPPORTED' || error.code === 'NOT_AVAILABLE') {
            throw new PromptError(
              'Image analysis requires Chrome Prompt API with multimodal support. Please use Chrome Canary 137+ and enable the prompt-api-for-gemini-nano flag.',
              error.code,
              error
            )
          }

          if (error.code === 'INITIALIZATION_FAILED') {
            throw new PromptError(
              'Failed to create a multimodal Prompt session. Verify that image inputs are enabled in chrome://flags and retry after downloading the AI model.',
              error.code,
              error
            )
          }
        }

        throw error
      }
    }
  }

  /**
   * Analyze one or more images and return accessibility-focused metadata
   */
  async analyze(
    images: PromptImageInput[],
    options: ImageAnalysisOptions = {}
  ): Promise<ImageAnalysisBatchResult> {
    if (!images || images.length === 0) {
      throw new PromptError('No images provided for analysis.', 'INVALID_INPUT')
    }

    try {
      await this.initialize()

      const readingLevelConfig =
        getReadingLevelConfig(options.readingLevel ?? this.defaultReadingLevel) ??
        READING_LEVELS.adult
      const readingLevel: ReadingLevel = readingLevelConfig.level

      const composedContent = this.buildPromptMessages(images, readingLevelConfig, options)
      const responseConstraint = IMAGE_ANALYSIS_RESPONSE_SCHEMA

      const timeoutMs = options.maxProcessingTimeMs ?? this.maxProcessingTimeMs
      const startedAt = typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now()

      const rawResponse = await this.runWithTimeout(
        () =>
          this.promptService.prompt(composedContent, {
            responseConstraint,
          }),
        timeoutMs
      )

      const completedAt = typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now()

      const results = this.parseModelResponse(rawResponse, images, readingLevel)

      return {
        results,
        readingLevel,
        totalImages: images.length,
        rawResponse,
        processingTimeMs: Math.max(0, Math.floor(completedAt - startedAt)),
      }
    } catch (error) {
      reportError({
        error,
        context: { operation: 'image-analysis', imageCount: images.length },
        severity: 'error',
        source: 'chrome-ai:image-analysis-service',
      })
      throw error
    }
  }

  /**
   * Destroy the underlying Prompt session and release resources
   */
  destroy(): void {
    this.promptService.destroy()
  }

  private buildPromptMessages(
    images: PromptImageInput[],
    readingLevel: ReadingLevelConfig,
    options: ImageAnalysisOptions
  ): AIPromptMessage[] {
    const messages: AIPromptMessage[] = []

    const instructions = this.composeInstructionText(images.length, readingLevel, options)
    messages.push({
      role: 'user',
      content: [
        {
          type: 'text',
          value: instructions,
          description: 'Batch analysis instructions',
        },
      ],
    })

    images.forEach((image, index) => {
      const metadataLines: string[] = [`Image ${index + 1}`, `id: ${image.id}`]

      if (image.filename) {
        metadataLines.push(`filename: ${image.filename}`)
      }

      if (image.description) {
        metadataLines.push(`context: ${image.description}`)
      }

      if (image.existingAltText) {
        metadataLines.push(`existingAltText: ${image.existingAltText}`)
      }

      const content: AIPromptMultimodalContent[] = [
        {
          type: 'text',
          value: metadataLines.join('\n'),
          description: `Metadata for image ${index + 1}`,
        },
      ]

      const imageValue = this.resolveImageValue(image)
      content.push({
        type: 'image',
        value: imageValue,
        mimeType: image.mimeType,
        description: image.description ?? image.filename ?? `Image ${index + 1}`,
      })

      messages.push({
        role: 'user',
        content,
      })
    })

    return messages
  }

  private resolveImageValue(image: PromptImageInput): AIPromptMultimodalContent['value'] {
    if (image.binary) {
      return image.binary
    }

    if (typeof image.data === 'string' && image.data.startsWith('data:')) {
      try {
        const [header, base64] = image.data.split(',')
        const mimeMatch = header?.match(/data:(.*?);base64/)
        const mimeType = image.mimeType ?? (mimeMatch ? mimeMatch[1] : undefined)

        const base64Buffer = decodeBase64(base64)
        if (base64Buffer && typeof Blob !== 'undefined') {
          return new Blob([base64Buffer], { type: mimeType })
        }
      } catch (error) {
        reportError({
          error,
          context: { operation: 'resolveImageValue', imageId: image.id },
          severity: 'warning',
          source: 'chrome-ai:image-analysis-service',
        })
      }
    }

    return image.data
  }

  private composeInstructionText(
    imageCount: number,
    readingLevel: ReadingLevelConfig,
    options: ImageAnalysisOptions
  ): string {
    const lines: string[] = []

    lines.push(
      `Analyze ${imageCount} image${imageCount === 1 ? '' : 's'} and respond with JSON matching the schema provided. Use plain text values, no Markdown.`
    )
    lines.push(`Target reading level: ${readingLevel.label} (${readingLevel.description}).`)
    lines.push(`Audience guidance: ${readingLevel.prompt.audience}`)
    lines.push(`Style guidance: ${readingLevel.prompt.style.join('; ')}`)
    lines.push(`Structure guidance: ${readingLevel.prompt.structure.join('; ')}`)
    lines.push(`Comprehension guidance: ${readingLevel.prompt.comprehension.join('; ')}`)
    lines.push(`Terminology guidance: ${readingLevel.prompt.terminology}`)

    if (options.additionalContext) {
      lines.push(`Shared context: ${options.additionalContext}`)
    }

    if (options.focusHints && options.focusHints.length > 0) {
      lines.push(`Focus areas: ${options.focusHints.join(', ')}`)
    }

    lines.push(
      'Return an array named "images" where each entry has id, altText, summary, extractedText, chartExplanation, readingLevel, tags, and warnings. Use empty strings when no data exists. Keep altText <= 2 sentences and ensure chartExplanation is empty when the visual is not a chart or diagram.'
    )

    return lines.join('\n')
  }

  private async runWithTimeout<T>(operation: () => Promise<T>, timeoutMs: number): Promise<T> {
    let timeoutId: ReturnType<typeof setTimeout> | undefined

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new PromptError(`Image analysis timed out after ${timeoutMs}ms`, 'PROMPT_FAILED'))
      }, timeoutMs)
    })

    try {
      const result = await Promise.race([operation(), timeoutPromise])
      return result as T
    } finally {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId)
      }
    }
  }

  private parseModelResponse(
    rawResponse: string,
    inputs: PromptImageInput[],
    fallbackReadingLevel: ReadingLevel
  ): ImageAnalysisResult[] {
    let parsed: unknown

    try {
      parsed = JSON.parse(rawResponse)
    } catch (error) {
      throw new PromptError('Failed to parse image analysis response as JSON.', 'PROMPT_FAILED', error)
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new PromptError('Image analysis response was not an object.', 'PROMPT_FAILED')
    }

    const responseObject = parsed as { images?: unknown }
    const items = Array.isArray(responseObject.images) ? responseObject.images : []

    const remaining = [...items]
    const results: ImageAnalysisResult[] = inputs.map((input, index) => {
      const matchedIndex = remaining.findIndex(
        (item) => item && typeof item === 'object' && 'id' in (item as Record<string, unknown>) &&
          (item as Record<string, unknown>).id === input.id
      )

      let record: Record<string, unknown> | undefined

      if (matchedIndex >= 0) {
        record = remaining.splice(matchedIndex, 1)[0] as Record<string, unknown>
      } else if (remaining.length > 0) {
        record = remaining.shift() as Record<string, unknown>
      }

      return this.normalizeResult(record, input, index, fallbackReadingLevel)
    })

    return results
  }

  private normalizeResult(
    record: Record<string, unknown> | undefined,
    input: PromptImageInput,
    position: number,
    fallbackReadingLevel: ReadingLevel
  ): ImageAnalysisResult {
    const warnings: string[] = []

    const readingLevel = this.resolveReadingLevel(record?.readingLevel, fallbackReadingLevel, warnings)

    let altText = this.asString(record?.altText)
    const summaryCandidate = this.asString(record?.summary)
    if (!altText && summaryCandidate) {
      altText = summaryCandidate
    }

    if (!altText) {
      altText = 'Description unavailable.'
      warnings.push('Model did not return alt text; placeholder inserted.')
    }

    const summary = summaryCandidate || altText
    const extractedText = this.asString(record?.extractedText)
    const chartExplanation = this.asString(record?.chartExplanation)

    const tags = this.asStringArray(record?.tags)
    const modelWarnings = this.asStringArray(record?.warnings)
    const combinedWarnings = [...warnings, ...modelWarnings]

    return {
      id:
        record && typeof record.id === 'string' && record.id.trim()
          ? (record.id as string).trim()
          : input.id || `image-${position + 1}`,
      altText,
      summary,
      readingLevel,
      extractedText,
      chartExplanation,
      tags,
      warnings: combinedWarnings.length > 0 ? combinedWarnings : undefined,
    }
  }

  private resolveReadingLevel(
    value: unknown,
    fallback: ReadingLevel,
    warnings: string[]
  ): ReadingLevel {
    if (typeof value === 'string') {
      const trimmed = value.trim()
      if (trimmed && Object.prototype.hasOwnProperty.call(READING_LEVELS, trimmed)) {
        return trimmed as ReadingLevel
      }

      if (trimmed) {
        warnings.push(
          `Invalid reading level "${trimmed}" returned by model. Falling back to ${fallback}.`
        )
      }
    }

    return fallback
  }

  private asString(value: unknown): string {
    return typeof value === 'string' ? value.trim() : ''
  }

  private asStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) {
      return []
    }

    return value
      .filter((entry): entry is string => typeof entry === 'string')
      .map((entry) => entry.trim())
      .filter(Boolean)
  }
}
