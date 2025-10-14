import { reportError } from '@/lib/errors/report-error'
import { ContentExtractionError } from './types'
import type { FetchResult, ContentExtractionOptions } from './types'

/**
 * Default timeout for fetch requests (10 seconds)
 */
const DEFAULT_TIMEOUT = 10000

/**
 * Check if error is a CORS error
 */
function isCORSError(error: unknown): boolean {
  if (error instanceof TypeError) {
    const message = error.message.toLowerCase()
    return (
      message.includes('cors') ||
      message.includes('cross-origin') ||
      message.includes('network request failed')
    )
  }
  return false
}

/**
 * Fetch HTML content from a URL with timeout and error handling
 * @param url - Valid URL to fetch
 * @param options - Fetch options including timeout and abort signal
 * @returns Promise resolving to fetch result with HTML content
 * @throws ContentExtractionError on failure
 */
export async function fetchContent(
  url: string,
  options: ContentExtractionOptions = {}
): Promise<FetchResult> {
  const { timeout = DEFAULT_TIMEOUT, signal } = options

  // Create abort controller for timeout
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeout)

  // Combine with user-provided signal if any
  const combinedSignal = signal
    ? combineAbortSignals([signal, controller.signal])
    : controller.signal

  try {
    const response = await fetch(url, {
      signal: combinedSignal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; Synapse/1.0; +https://github.com/synapse)',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
      mode: 'cors',
    })

    clearTimeout(timeoutId)

    // Check response status
    if (!response.ok) {
      const errorMessage = `Failed to fetch content: ${response.status} ${response.statusText}`

      // Provide helpful messages for common status codes
      if (response.status === 404) {
        throw new ContentExtractionError(
          'Page not found (404). Please check the URL and try again.',
          'FETCH_FAILED'
        )
      } else if (response.status === 403) {
        throw new ContentExtractionError(
          'Access forbidden (403). The website may be blocking automated requests.',
          'FETCH_FAILED'
        )
      } else if (response.status >= 500) {
        throw new ContentExtractionError(
          'Server error. The website may be temporarily unavailable.',
          'FETCH_FAILED'
        )
      }

      throw new ContentExtractionError(errorMessage, 'FETCH_FAILED')
    }

    // Check content type
    const contentType = response.headers.get('content-type') || ''
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
      throw new ContentExtractionError(
        `Unsupported content type: ${contentType}. Expected HTML content.`,
        'UNSUPPORTED_CONTENT'
      )
    }

    // Get HTML content
    const html = await response.text()

    if (!html || html.trim().length === 0) {
      throw new ContentExtractionError('Received empty response from server', 'FETCH_FAILED')
    }

    return {
      html,
      contentType,
      finalURL: response.url,
    }
  } catch (error) {
    clearTimeout(timeoutId)

    // Handle abort/timeout
    if (error instanceof Error && error.name === 'AbortError') {
      const timeoutError = new ContentExtractionError(
        'Request timed out. The server took too long to respond.',
        'TIMEOUT',
        error
      )
      reportError({
        error: timeoutError,
        context: { operation: 'fetchContent', url, timeout },
        severity: 'warning',
        source: 'content-extraction:fetcher',
      })
      throw timeoutError
    }

    // Handle CORS errors
    if (isCORSError(error)) {
      const corsError = new ContentExtractionError(
        'Failed to fetch content due to CORS restrictions. ' +
          'The website blocks cross-origin requests. ' +
          'For development, you can use a CORS proxy or browser extension.',
        'CORS_ERROR',
        error
      )
      reportError({
        error: corsError,
        context: { operation: 'fetchContent', url },
        severity: 'info',
        source: 'content-extraction:fetcher',
      })
      throw corsError
    }

    // Handle ContentExtractionError (already thrown)
    if (error instanceof ContentExtractionError) {
      reportError({
        error,
        context: { operation: 'fetchContent', url },
        severity: 'error',
        source: 'content-extraction:fetcher',
      })
      throw error
    }

    // Handle network errors
    if (error instanceof TypeError) {
      const networkError = new ContentExtractionError(
        'Network error. Please check your internet connection and try again.',
        'NETWORK_ERROR',
        error
      )
      reportError({
        error: networkError,
        context: { operation: 'fetchContent', url },
        severity: 'error',
        source: 'content-extraction:fetcher',
      })
      throw networkError
    }

    // Handle unknown errors
    const wrappedError = new ContentExtractionError(
      'Failed to fetch content. Please try again.',
      'FETCH_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'fetchContent', url },
      severity: 'error',
      source: 'content-extraction:fetcher',
    })
    throw wrappedError
  }
}

/**
 * Combine multiple abort signals into one
 * If any signal aborts, the combined signal aborts
 */
function combineAbortSignals(signals: AbortSignal[]): AbortSignal {
  const controller = new AbortController()

  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort()
      return controller.signal
    }

    signal.addEventListener('abort', () => controller.abort(), { once: true })
  }

  return controller.signal
}
