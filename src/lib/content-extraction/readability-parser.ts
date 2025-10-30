import { Readability } from '@mozilla/readability'
import DOMPurify from 'isomorphic-dompurify'
import { reportError } from '@/lib/errors/report-error'
import { ContentExtractionError } from './types'
import type { ExtractedContent, ExtractedImage, ContentMetadata, FetchResult } from './types'

/**
 * Calculate reading time in minutes based on word count
 * Average reading speed: 200 words per minute
 */
function calculateReadingTime(wordCount: number): number {
  const wordsPerMinute = 200
  return Math.max(1, Math.ceil(wordCount / wordsPerMinute))
}

/**
 * Count words in text content
 */
function countWords(text: string): number {
  // Remove extra whitespace and split by word boundaries
  const words = text.trim().split(/\s+/).filter((word) => word.length > 0)
  return words.length
}

/**
 * Extract images from HTML content
 */
function resolveImageSource(src: string, baseUrl: string): string | null {
  const trimmed = src.trim()
  if (!trimmed) {
    return null
  }

  // Allow data/blob URLs directly
  if (/^(data:|blob:)/i.test(trimmed)) {
    return trimmed
  }

  // Protocol-relative URLs (e.g., //cdn.example.com/image.jpg)
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`
  }

  try {
    // Convert relative paths to absolute using the final page URL
    const absoluteUrl = new URL(trimmed, baseUrl)
    return absoluteUrl.toString()
  } catch (error) {
    reportError({
      error,
      context: { operation: 'resolveImageSource', src: trimmed, baseUrl },
      severity: 'warning',
      source: 'content-extraction:parser',
    })
    return null
  }
}

function extractImages(htmlContent: string, baseUrl: string): ExtractedImage[] {
  const images: ExtractedImage[] = []

  try {
    // Parse HTML using DOMParser (browser native)
    const parser = new DOMParser()
    const doc = parser.parseFromString(htmlContent, 'text/html')
    const imgElements = doc.querySelectorAll('img')

    imgElements.forEach((img) => {
      const src = img.getAttribute('src')
      if (src && src.trim().length > 0) {
        // Filter out tiny images (likely tracking pixels or icons)
        const width = img.getAttribute('width')
        const height = img.getAttribute('height')

        if (width && height) {
          const w = parseInt(width, 10)
          const h = parseInt(height, 10)
          if (w < 100 || h < 100) {
            return // Skip small images
          }
        }

        const normalizedSrc = resolveImageSource(src, baseUrl)
        if (!normalizedSrc) {
          return
        }

        images.push({
          src: normalizedSrc,
          alt: img.getAttribute('alt') || undefined,
          title: img.getAttribute('title') || undefined,
        })
      }
    })
  } catch (error) {
    reportError({
      error,
      context: { operation: 'extractImages' },
      severity: 'warning',
      source: 'content-extraction:parser',
    })
  }

  return images
}

/**
 * Parse HTML content using Readability and extract article
 * @param fetchResult - Result from content fetcher
 * @param preserveImages - Whether to extract images
 * @returns Extracted and sanitized content
 * @throws ContentExtractionError on parse failure
 */
export async function parseContent(
  fetchResult: FetchResult,
  preserveImages = true
): Promise<ExtractedContent> {
  const { html, finalURL } = fetchResult

  try {
    // Parse HTML using DOMParser (browser native)
    const parser = new DOMParser()
    const document = parser.parseFromString(html, 'text/html')

    // Clone the document for Readability (it modifies the DOM)
    const documentClone = document.cloneNode(true) as Document

    // Set the document base URI for relative URLs
    const base = documentClone.createElement('base')
    base.href = finalURL
    documentClone.head.insertBefore(base, documentClone.head.firstChild)

    // Create Readability instance and parse
    const reader = new Readability(documentClone, {
      keepClasses: false,
      disableJSONLD: false,
    })

    const article = reader.parse()

    if (!article) {
      throw new ContentExtractionError(
        'Could not extract article content. The page may not contain a readable article.',
        'PARSE_FAILED'
      )
    }

    // Sanitize HTML content with DOMPurify
    const sanitizedContent = DOMPurify.sanitize(article.content || '', {
      ALLOWED_TAGS: [
        'p',
        'br',
        'b',
        'i',
        'em',
        'strong',
        'a',
        'ul',
        'ol',
        'li',
        'h1',
        'h2',
        'h3',
        'h4',
        'h5',
        'h6',
        'blockquote',
        'pre',
        'code',
        'img',
        'figure',
        'figcaption',
        'table',
        'thead',
        'tbody',
        'tr',
        'td',
        'th',
      ],
      ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'class'],
      ALLOW_DATA_ATTR: false,
      KEEP_CONTENT: true,
    })

    // Extract images if requested
    const images: ExtractedImage[] = preserveImages ? extractImages(sanitizedContent, finalURL) : []

    // Get text content for word count
    const textContent = article.textContent || ''
    const wordCount = countWords(textContent)
    const readingTimeMinutes = calculateReadingTime(wordCount)

    // Build metadata
    const metadata: ContentMetadata = {
      siteName: article.siteName || undefined,
      byline: article.byline || undefined,
      excerpt: article.excerpt || undefined,
      publishedTime: article.publishedTime || undefined,
      lang: article.lang || undefined,
      dir: article.dir || undefined,
      length: article.length ?? 0,
      wordCount,
      readingTimeMinutes,
    }

    return {
      title: article.title ?? 'Untitled',
      content: sanitizedContent,
      textContent,
      images,
      metadata,
      url: finalURL,
    }
  } catch (error) {
    // Handle ContentExtractionError (already thrown)
    if (error instanceof ContentExtractionError) {
      reportError({
        error,
        context: { operation: 'parseContent', url: finalURL },
        severity: 'error',
        source: 'content-extraction:parser',
      })
      throw error
    }

    // Handle unknown errors
    const wrappedError = new ContentExtractionError(
      'Failed to parse content. The page structure may not be compatible.',
      'PARSE_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'parseContent', url: finalURL },
      severity: 'error',
      source: 'content-extraction:parser',
    })
    throw wrappedError
  }
}
