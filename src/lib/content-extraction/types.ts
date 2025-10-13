/**
 * Content extraction types and interfaces
 */

/**
 * Error codes for content extraction operations
 */
export type ContentExtractionErrorCode =
  | 'INVALID_URL'
  | 'FETCH_FAILED'
  | 'PARSE_FAILED'
  | 'CORS_ERROR'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'UNSUPPORTED_CONTENT'
  | 'SECURITY_ERROR'

/**
 * Custom error class for content extraction operations
 */
export class ContentExtractionError extends Error {
  public readonly code: ContentExtractionErrorCode
  public readonly cause?: unknown

  constructor(message: string, code: ContentExtractionErrorCode, cause?: unknown) {
    super(message)
    this.name = 'ContentExtractionError'
    this.code = code
    this.cause = cause
  }
}

/**
 * URL validation result
 */
export interface URLValidationResult {
  valid: boolean
  error?: ContentExtractionError
  normalizedURL?: string
}

/**
 * Extracted image information
 */
export interface ExtractedImage {
  src: string
  alt?: string
  title?: string
}

/**
 * Metadata about extracted content
 */
export interface ContentMetadata {
  siteName?: string
  byline?: string
  excerpt?: string
  publishedTime?: string
  modifiedTime?: string
  lang?: string
  dir?: string
  length: number
  wordCount: number
  readingTimeMinutes: number
}

/**
 * Extracted and parsed article content
 */
export interface ExtractedContent {
  title: string
  content: string
  textContent: string
  images: ExtractedImage[]
  metadata: ContentMetadata
  url: string
}

/**
 * Options for content extraction
 */
export interface ContentExtractionOptions {
  /**
   * Whether to preserve and extract images from content
   * @default true
   */
  preserveImages?: boolean

  /**
   * Maximum time in milliseconds to wait for fetch
   * @default 10000
   */
  timeout?: number

  /**
   * Custom abort signal for request cancellation
   */
  signal?: AbortSignal

  /**
   * Whether to include additional metadata
   * @default true
   */
  includeMetadata?: boolean
}

/**
 * Fetch result containing response data
 */
export interface FetchResult {
  html: string
  contentType: string
  finalURL: string
}
