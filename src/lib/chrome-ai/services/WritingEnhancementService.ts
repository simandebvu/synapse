import { PromptService } from './PromptService'
import { WriterService } from './WriterService'
import { ProofreaderService } from './ProofreaderService'
import { RewriterService } from './RewriterService'
import type { EnhancedProofreadResult } from './ProofreaderService'
import type { AIWriterTone } from '../types'

export interface WritingSuggestion {
  /**
   * Category of the suggestion
   */
  category: 'structure' | 'clarity' | 'engagement' | 'conciseness' | 'tone'

  /**
   * Description of the issue
   */
  issue: string

  /**
   * Suggested improvement
   */
  suggestion: string

  /**
   * Optional example of the improvement
   */
  example?: string

  /**
   * Priority level
   */
  priority: 'high' | 'medium' | 'low'
}

export interface KeyPoint {
  /**
   * The key point or main idea
   */
  point: string

  /**
   * Importance level
   */
  importance: 'primary' | 'secondary' | 'supporting'
}

/**
 * Expected JSON structure for key points from AI
 * @private
 */
interface KeyPointsResponse {
  keyPoints: Array<{
    point: string
    importance: 'primary' | 'secondary' | 'supporting'
  }>
}

/**
 * Expected JSON structure for suggestions from AI
 * @private
 */
interface SuggestionsResponse {
  suggestions: WritingSuggestion[]
}

/**
 * Telemetry data for debugging and monitoring
 * @private
 */
interface EnhancementTelemetry {
  operation: string
  inputLength: number
  outputLength?: number
  duration: number
  success: boolean
  error?: string
  qualityScore?: number
  usedFallback: boolean
}

export interface WritingEnhancementResult {
  /**
   * Original input text
   */
  original: string

  /**
   * Corrected text (if grammar correction was requested)
   */
  corrected?: string

  /**
   * Grammar and spelling corrections (if requested)
   */
  corrections?: EnhancedProofreadResult

  /**
   * Extracted key points (if requested)
   */
  keyPoints?: KeyPoint[]

  /**
   * Writing improvement suggestions (if requested)
   */
  suggestions?: WritingSuggestion[]

  /**
   * Text with adjusted tone (if requested)
   */
  toneAdjusted?: string

  /**
   * Expanded version of text (if requested)
   */
  expanded?: string
}

export interface EnhanceOptions {
  /**
   * Correct grammar and spelling
   */
  correctGrammar?: boolean

  /**
   * Extract key points for summaries
   */
  extractKeyPoints?: boolean

  /**
   * Get actionable writing suggestions
   */
  getSuggestions?: boolean

  /**
   * Adjust tone of text
   */
  adjustTone?: 'professional' | 'casual' | 'academic' | 'simple'

  /**
   * Expand brief text into more detailed version
   */
  expand?: boolean

  /**
   * Abort signal
   */
  signal?: AbortSignal
}

/**
 * WritingEnhancementService - Orchestrates all writing assistance features
 *
 * This service combines multiple Chrome AI APIs to provide comprehensive
 * writing assistance including:
 * - Grammar and spelling correction (Proofreader API)
 * - Tone adjustment (Writer + Rewriter APIs)
 * - Key point extraction (Prompt API)
 * - Text expansion (Writer API)
 * - Writing improvement suggestions (Prompt API)
 *
 * @example
 * ```typescript
 * const service = new WritingEnhancementService()
 * await service.initialize()
 *
 * // Get grammar corrections
 * const result = await service.correctGrammar('Text with erors')
 *
 * // Adjust tone
 * const formal = await service.adjustTone('hey there!', 'professional')
 *
 * // Extract key points
 * const points = await service.extractKeyPoints('Long article text...')
 *
 * // Expand text
 * const expanded = await service.expandText('Brief intro')
 *
 * // Get writing suggestions
 * const suggestions = await service.getWritingSuggestions('Text to improve')
 *
 * // Or do multiple enhancements at once
 * const enhanced = await service.enhanceText('Text to enhance', {
 *   correctGrammar: true,
 *   extractKeyPoints: true,
 *   getSuggestions: true
 * })
 * ```
 */
export class WritingEnhancementService {
  private promptService: PromptService
  private writerService: WriterService
  private proofreaderService: ProofreaderService
  private rewriterService: RewriterService

  constructor() {
    this.promptService = new PromptService({ enableRetry: true })
    this.writerService = new WriterService({ enableRetry: true })
    this.proofreaderService = new ProofreaderService({ enableRetry: true })
    this.rewriterService = new RewriterService({ enableRetry: true })
  }

  /**
   * Initialize all underlying services
   */
  async initialize(): Promise<void> {
    // Initialize services, handling failures gracefully
    const results = await Promise.allSettled([
      this.promptService.initialize(),
      this.writerService.initialize({
        outputLanguage: 'en',
      }),
      this.proofreaderService.initialize({
        expectedInputLanguages: ['en'],
      }),
      this.rewriterService.initialize(),
    ])

    // Log which services failed to initialize
    const serviceNames = ['PromptService', 'WriterService', 'ProofreaderService', 'RewriterService']
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        console.warn(`${serviceNames[index]} failed to initialize:`, result.reason)
      }
    })

    // Check if at least PromptService and RewriterService are available
    if (results[0].status === 'rejected' || results[3].status === 'rejected') {
      throw new Error('Critical services (Prompt or Rewriter) failed to initialize. Writing enhancement requires these APIs.')
    }
  }

  /**
   * Correct grammar and spelling errors in text
   * @param text - Text to proofread
   * @returns Enhanced proofread result with corrections and statistics
   */
  async correctGrammar(text: string): Promise<EnhancedProofreadResult> {
    if (!this.proofreaderService.initialized) {
      throw new Error(
        'Proofreader API is not available. Please ensure you are using Chrome 137+ ' +
        'with the Writer API flag enabled. Visit chrome://flags/#writer-api for setup instructions. ' +
        'See docs/SETUP.md for detailed setup guide.'
      )
    }
    return this.proofreaderService.proofread(text)
  }

  /**
   * Adjust the tone of text while preserving meaning
   * @param text - Text to adjust
   * @param targetTone - Target tone for the text
   * @returns Text with adjusted tone
   */
  async adjustTone(
    text: string,
    targetTone: 'professional' | 'casual' | 'academic' | 'simple'
  ): Promise<string> {
    const toneMap: Record<string, AIWriterTone> = {
      professional: 'formal',
      casual: 'casual',
      academic: 'formal',
      simple: 'neutral',
    }

    // Use Rewriter API for simplification (simple tone)
    if (targetTone === 'simple') {
      if (!this.rewriterService.initialized) {
        throw new Error(
          'Rewriter API is not available. Please ensure you are using Chrome 137+ ' +
          'with the Rewriter API flag enabled. Visit chrome://flags/#rewriter-api for setup instructions. ' +
          'See docs/SETUP.md for detailed setup guide.'
        )
      }
      return this.rewriterService.simplify(text, {
        readingLevel: 'middle-school',
        autoDetectTechnicalTerms: true,
      })
    }

    // Use Writer API for other tone adjustments
    if (!this.writerService.initialized) {
      throw new Error(
        'Writer API is not available. Please ensure you are using Chrome 137+ ' +
        'with the Writer API flag enabled. Visit chrome://flags/#writer-api for setup instructions. ' +
        'See docs/SETUP.md for detailed setup guide.'
      )
    }
    return this.writerService.adjustTone(text, {
      targetTone: toneMap[targetTone],
    })
  }

  /**
   * Extract key points from text for summaries
   * @param text - Text to analyze
   * @returns Array of key points with importance levels
   */
  async extractKeyPoints(text: string): Promise<KeyPoint[]> {
    const startTime = Date.now()
    let usedFallback = false

    const prompt = `Analyze the following text and extract 3-5 key points. Return your response as JSON with this exact structure:

{
  "keyPoints": [
    { "point": "First main idea", "importance": "primary" },
    { "point": "Second important idea", "importance": "secondary" },
    { "point": "Supporting detail", "importance": "supporting" }
  ]
}

Rules:
- Use "primary" for the most critical point (1-2 points)
- Use "secondary" for important but not critical points (2-3 points)
- Use "supporting" for additional context (0-2 points)
- Each point should be a concise sentence or phrase
- Return ONLY the JSON, no other text

Text to analyze:
${text}`

    try {
      const response = await this.promptService.prompt(prompt)
      console.log('Key points response:', response)

      // Try parsing as JSON first
      const validated = this.parseAndValidateKeyPoints(response)
      if (validated) {
        const qualityScore = this.scoreKeyPointsQuality(validated)
        console.log(`Key points quality score: ${qualityScore}/100`)
        if (qualityScore < 50) {
          console.warn('Low quality key points detected')
        }

        // Validate output length
        const totalLength = validated.reduce((sum, kp) => sum + kp.point.length, 0)
        this.validateOutputLength('extractKeyPoints', text.length, totalLength)

        // Log telemetry
        this.logTelemetry({
          operation: 'extractKeyPoints',
          inputLength: text.length,
          outputLength: validated.length,
          duration: Date.now() - startTime,
          success: true,
          qualityScore,
          usedFallback: false,
        })

        return validated
      }

      // Fallback: parse as text if JSON fails
      console.warn('JSON parsing failed, falling back to text parsing')
      usedFallback = true
      const fallbackResult = this.parseKeyPointsFromText(response)

      const qualityScore = this.scoreKeyPointsQuality(fallbackResult)
      this.logTelemetry({
        operation: 'extractKeyPoints',
        inputLength: text.length,
        outputLength: fallbackResult.length,
        duration: Date.now() - startTime,
        success: true,
        qualityScore,
        usedFallback: true,
      })

      return fallbackResult
    } catch (error) {
      console.error('extractKeyPoints error:', error)

      this.logTelemetry({
        operation: 'extractKeyPoints',
        inputLength: text.length,
        duration: Date.now() - startTime,
        success: false,
        error: error instanceof Error ? error.message : String(error),
        usedFallback,
      })

      throw new Error(
        'Failed to extract key points. Please ensure the Prompt API is available ' +
        '(Chrome 137+ with chrome://flags/#prompt-api-for-gemini-nano enabled). ' +
        'See docs/SETUP.md for detailed setup guide.'
      )
    }
  }

  /**
   * Expand brief text into a more detailed version
   * @param briefText - Brief text to expand
   * @param targetLength - Target length (short, medium, long)
   * @returns Expanded text
   */
  async expandText(
    briefText: string,
    targetLength: 'short' | 'medium' | 'long' = 'medium'
  ): Promise<string> {
    if (!this.writerService.initialized) {
      throw new Error(
        'Writer API is not available for text expansion. Please ensure you are using Chrome 137+ ' +
        'with the Writer API flag enabled. Visit chrome://flags/#writer-api for setup instructions. ' +
        'See docs/SETUP.md for detailed setup guide.'
      )
    }
    return this.writerService.expandText(briefText, { targetLength })
  }

  /**
   * Get actionable writing improvement suggestions
   * @param text - Text to analyze
   * @returns Array of categorized writing suggestions
   */
  async getWritingSuggestions(text: string): Promise<WritingSuggestion[]> {
    const startTime = Date.now()
    let usedFallback = false

    const prompt = `Analyze the following text and provide 2-4 actionable writing improvement suggestions. Return your response as JSON with this exact structure:

{
  "suggestions": [
    {
      "category": "clarity",
      "issue": "Specific problem identified",
      "suggestion": "How to improve it",
      "example": "Optional example of the improvement",
      "priority": "high"
    }
  ]
}

Categories: "structure", "clarity", "engagement", "conciseness", "tone"
Priority: "high", "medium", "low"

Rules:
- Focus on actionable, specific improvements
- Provide concrete examples when possible
- Prioritize high-impact changes
- Return ONLY the JSON, no other text

Text to analyze:
${text}`

    try {
      const response = await this.promptService.prompt(prompt)
      console.log('Suggestions response:', response)

      // Try parsing as JSON first
      const validated = this.parseAndValidateSuggestions(response)
      if (validated) {
        const qualityScore = this.scoreSuggestionsQuality(validated)
        console.log(`Suggestions quality score: ${qualityScore}/100`)
        if (qualityScore < 50) {
          console.warn('Low quality suggestions detected')
        }

        // Log telemetry
        this.logTelemetry({
          operation: 'getWritingSuggestions',
          inputLength: text.length,
          outputLength: validated.length,
          duration: Date.now() - startTime,
          success: true,
          qualityScore,
          usedFallback: false,
        })

        return validated
      }

      // Fallback: parse as text if JSON fails
      console.warn('JSON parsing failed, falling back to text parsing')
      usedFallback = true
      const fallbackResult = this.parseSuggestionsFromText(response)

      const qualityScore = this.scoreSuggestionsQuality(fallbackResult)
      this.logTelemetry({
        operation: 'getWritingSuggestions',
        inputLength: text.length,
        outputLength: fallbackResult.length,
        duration: Date.now() - startTime,
        success: true,
        qualityScore,
        usedFallback: true,
      })

      return fallbackResult
    } catch (error) {
      console.error('getWritingSuggestions error:', error)

      this.logTelemetry({
        operation: 'getWritingSuggestions',
        inputLength: text.length,
        duration: Date.now() - startTime,
        success: false,
        error: error instanceof Error ? error.message : String(error),
        usedFallback,
      })

      throw new Error(
        'Failed to get writing suggestions. Please ensure the Prompt API is available ' +
        '(Chrome 137+ with chrome://flags/#prompt-api-for-gemini-nano enabled). ' +
        'See docs/SETUP.md for detailed setup guide.'
      )
    }
  }

  /**
   * Perform multiple enhancements on text in parallel
   * @param text - Text to enhance
   * @param options - Which enhancements to perform
   * @returns Comprehensive enhancement results
   */
  async enhanceText(text: string, options: EnhanceOptions): Promise<WritingEnhancementResult> {
    const result: WritingEnhancementResult = {
      original: text,
    }

    const tasks: Promise<void>[] = []

    // Run all requested enhancements in parallel for better performance
    // Use Promise.allSettled to continue even if some tasks fail
    if (options.correctGrammar) {
      tasks.push(
        this.correctGrammar(text)
          .then(corrections => {
            result.corrections = corrections
            result.corrected = corrections.corrected
          })
          .catch(err => {
            console.warn('Grammar correction failed:', err)
          })
      )
    }

    if (options.extractKeyPoints) {
      tasks.push(
        this.extractKeyPoints(text)
          .then(keyPoints => {
            result.keyPoints = keyPoints
          })
          .catch(err => {
            console.warn('Key point extraction failed:', err)
          })
      )
    }

    if (options.getSuggestions) {
      tasks.push(
        this.getWritingSuggestions(text)
          .then(suggestions => {
            result.suggestions = suggestions
          })
          .catch(err => {
            console.warn('Writing suggestions failed:', err)
          })
      )
    }

    if (options.adjustTone) {
      tasks.push(
        this.adjustTone(text, options.adjustTone)
          .then(adjusted => {
            result.toneAdjusted = adjusted
          })
          .catch(err => {
            console.warn('Tone adjustment failed:', err)
          })
      )
    }

    if (options.expand) {
      tasks.push(
        this.expandText(text)
          .then(expanded => {
            result.expanded = expanded
          })
          .catch(err => {
            console.warn('Text expansion failed:', err)
          })
      )
    }

    // If no tasks were added, return immediately
    if (tasks.length === 0) {
      console.warn('No enhancement tasks were requested')
      return result
    }

    console.log(`Running ${tasks.length} enhancement tasks...`)
    await Promise.all(tasks)
    console.log('All enhancement tasks completed')

    return result
  }

  /**
   * Destroy all service instances and free resources
   */
  destroy(): void {
    this.promptService.destroy()
    this.writerService.destroy()
    this.proofreaderService.destroy()
    this.rewriterService.destroy()
  }

  /**
   * Log telemetry for debugging and monitoring
   * @private
   */
  private logTelemetry(telemetry: EnhancementTelemetry): void {
    console.log('[WritingEnhancement Telemetry]', {
      timestamp: new Date().toISOString(),
      ...telemetry,
    })
  }

  /**
   * Score key points quality
   * @private
   */
  private scoreKeyPointsQuality(keyPoints: KeyPoint[]): number {
    let score = 0

    // Check count (3-5 is ideal)
    if (keyPoints.length >= 3 && keyPoints.length <= 5) {
      score += 30
    } else if (keyPoints.length < 3) {
      score += 10
    }

    // Check importance distribution
    const hasPrimary = keyPoints.some(kp => kp.importance === 'primary')
    const hasSecondary = keyPoints.some(kp => kp.importance === 'secondary')
    if (hasPrimary && hasSecondary) {
      score += 30
    }

    // Check point lengths (should be concise)
    const avgLength = keyPoints.reduce((sum, kp) => sum + kp.point.length, 0) / keyPoints.length
    if (avgLength >= 20 && avgLength <= 100) {
      score += 20
    }

    // Check for duplicates
    const uniquePoints = new Set(keyPoints.map(kp => kp.point.toLowerCase()))
    if (uniquePoints.size === keyPoints.length) {
      score += 20
    }

    return Math.min(score, 100)
  }

  /**
   * Score suggestions quality
   * @private
   */
  private scoreSuggestionsQuality(suggestions: WritingSuggestion[]): number {
    let score = 0

    // Check count (2-4 is ideal)
    if (suggestions.length >= 2 && suggestions.length <= 4) {
      score += 30
    }

    // Check category diversity
    const uniqueCategories = new Set(suggestions.map(s => s.category))
    score += Math.min(uniqueCategories.size * 15, 30)

    // Check priority distribution
    const hasHigh = suggestions.some(s => s.priority === 'high')
    if (hasHigh) {
      score += 20
    }

    // Check for examples
    const withExamples = suggestions.filter(s => s.example && s.example.length > 0)
    score += Math.min(withExamples.length * 10, 20)

    return Math.min(score, 100)
  }

  /**
   * Validate output length is reasonable
   * @private
   */
  private validateOutputLength(
    operation: string,
    inputLength: number,
    outputLength: number
  ): void {
    // For key points: should be shorter than input
    if (operation === 'extractKeyPoints') {
      const totalLength = outputLength
      if (totalLength > inputLength) {
        console.warn('Key points longer than original text')
      }
    }

    // For expansion: should be longer
    if (operation === 'expandText') {
      if (outputLength <= inputLength * 1.2) {
        console.warn('Expanded text not significantly longer')
      }
    }

    // General check: not empty
    if (outputLength === 0) {
      throw new Error(`${operation} produced empty output`)
    }
  }

  /**
   * Fallback parser for key points when JSON parsing fails
   * @private
   */
  private parseKeyPointsFromText(text: string): KeyPoint[] {
    // Simple fallback: split by newlines and treat as key points
    const lines = text.split('\n').filter(line => line.trim())
    return lines.slice(0, 5).map((line, index) => ({
      point: line.replace(/^[-*•]\s*/, '').trim(),
      importance: index === 0 ? 'primary' as const : index < 3 ? 'secondary' as const : 'supporting' as const,
    }))
  }

  /**
   * Fallback parser for suggestions when JSON parsing fails
   * @private
   */
  private parseSuggestionsFromText(text: string): WritingSuggestion[] {
    // Simple fallback: split by newlines and treat as suggestions
    const lines = text.split('\n').filter(line => line.trim())
    return lines.slice(0, 5).map(line => ({
      category: 'clarity' as const,
      issue: 'General improvement',
      suggestion: line.replace(/^[-*•]\s*/, '').trim(),
      priority: 'medium' as const,
    }))
  }

  /**
   * Parse and validate JSON response for key points
   * @private
   */
  private parseAndValidateKeyPoints(response: string): KeyPoint[] | null {
    try {
      // Try to extract JSON from response (handles cases where AI adds text)
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        return null
      }

      const parsed = JSON.parse(jsonMatch[0]) as KeyPointsResponse

      // Validate structure
      if (!parsed.keyPoints || !Array.isArray(parsed.keyPoints)) {
        console.warn('Invalid keyPoints structure')
        return null
      }

      // Validate each key point
      const validated = parsed.keyPoints.filter(kp => {
        const hasPoint = typeof kp.point === 'string' && kp.point.trim().length > 0
        const hasValidImportance = ['primary', 'secondary', 'supporting'].includes(kp.importance)
        return hasPoint && hasValidImportance
      })

      if (validated.length === 0) {
        console.warn('No valid key points after validation')
        return null
      }

      return validated
    } catch (error) {
      console.warn('JSON parsing failed:', error)
      return null
    }
  }

  /**
   * Parse and validate JSON response for suggestions
   * @private
   */
  private parseAndValidateSuggestions(response: string): WritingSuggestion[] | null {
    try {
      // Try to extract JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        return null
      }

      const parsed = JSON.parse(jsonMatch[0]) as SuggestionsResponse

      // Validate structure
      if (!parsed.suggestions || !Array.isArray(parsed.suggestions)) {
        console.warn('Invalid suggestions structure')
        return null
      }

      const validCategories = ['structure', 'clarity', 'engagement', 'conciseness', 'tone']
      const validPriorities = ['high', 'medium', 'low']

      // Validate each suggestion
      const validated = parsed.suggestions.filter(sug => {
        const hasCategory = validCategories.includes(sug.category)
        const hasIssue = typeof sug.issue === 'string' && sug.issue.trim().length > 0
        const hasSuggestion = typeof sug.suggestion === 'string' && sug.suggestion.trim().length > 0
        const hasPriority = validPriorities.includes(sug.priority)
        return hasCategory && hasIssue && hasSuggestion && hasPriority
      })

      if (validated.length === 0) {
        console.warn('No valid suggestions after validation')
        return null
      }

      return validated
    } catch (error) {
      console.warn('JSON parsing failed:', error)
      return null
    }
  }
}
