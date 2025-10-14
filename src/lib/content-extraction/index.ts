/**
 * Content Extraction Library
 * Provides URL fetching and content extraction using Readability
 */

import { reportError } from '@/lib/errors/report-error'
import { validateURL } from './url-validator'
import { fetchContent } from './content-fetcher'
import { parseContent } from './readability-parser'
import { ContentExtractionError } from './types'
import type { ExtractedContent, ContentExtractionOptions } from './types'

/**
 * Extract content from a URL
 * Main entry point that combines validation, fetching, and parsing
 *
 * @param url - URL to extract content from
 * @param options - Extraction options
 * @returns Promise resolving to extracted and sanitized content
 * @throws ContentExtractionError if extraction fails at any step
 *
 * @example
 * ```typescript
 * const content = await extractContentFromURL('https://example.com/article')
 * console.log(content.title, content.textContent)
 * ```
 */
export async function extractContentFromURL(
  url: string,
  options: ContentExtractionOptions = {}
): Promise<ExtractedContent> {
  try {
    // Step 1: Validate URL
    const validationResult = validateURL(url)
    if (!validationResult.valid || !validationResult.normalizedURL) {
      throw validationResult.error || new ContentExtractionError('Invalid URL', 'INVALID_URL')
    }

    const normalizedURL = validationResult.normalizedURL

    // Step 2: Fetch content
    const fetchResult = await fetchContent(normalizedURL, options)

    // Step 3: Parse with Readability and sanitize
    const extractedContent = await parseContent(
      fetchResult,
      options.preserveImages !== false // Default to true
    )

    return extractedContent
  } catch (error) {
    // Handle ContentExtractionError (already thrown and logged)
    if (error instanceof ContentExtractionError) {
      throw error
    }

    // Handle unexpected errors
    const wrappedError = new ContentExtractionError(
      'Unexpected error during content extraction',
      'PARSE_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'extractContentFromURL', url, options },
      severity: 'error',
      source: 'content-extraction',
    })
    throw wrappedError
  }
}

// Re-export types and utilities for convenience
export * from './types'
export { validateURL, isLikelyURL } from './url-validator'
export { fetchContent } from './content-fetcher'
export { parseContent } from './readability-parser'
