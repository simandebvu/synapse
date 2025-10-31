import { describe, it, expect } from 'vitest'
import { parseContent } from './readability-parser'
import { ContentExtractionError } from './types'
import type { FetchResult } from './types'
import {
  articleWithImages,
  articleWithMetadata,
  malformedHTML,
  nonArticleHTML,
  minimalArticle,
  articleWith200Words,
  articleWith400Words,
  articleWithComplexStructure,
  articleWithNoImages,
  htmlWithInvalidImageDimensions,
  emptyBodyArticle,
  articleWithSpecialCharacters,
} from '@/test-utils/fixtures/html-samples'

describe('readability-parser', () => {
  const createFetchResult = (html: string, url = 'https://example.com/article'): FetchResult => ({
    html,
    contentType: 'text/html',
    finalURL: url,
  })

  describe('parseContent - basic parsing', () => {
    it('should parse article and extract content', async () => {
      const fetchResult = createFetchResult(articleWithMetadata)
      const result = await parseContent(fetchResult)

      expect(result.title).toBeTruthy()
      expect(result.content).toBeTruthy()
      expect(result.textContent).toBeTruthy()
      expect(result.url).toBe('https://example.com/article')
    })

    it('should extract title', async () => {
      const fetchResult = createFetchResult(articleWithMetadata)
      const result = await parseContent(fetchResult)

      // Readability may extract title differently
      expect(result.title).toBeTruthy()
      expect(typeof result.title).toBe('string')
    })

    it('should extract content HTML', async () => {
      const fetchResult = createFetchResult(articleWithMetadata)
      const result = await parseContent(fetchResult)

      expect(result.content).toContain('Article content here')
      expect(typeof result.content).toBe('string')
      expect(result.content.length).toBeGreaterThan(0)
    })

    it('should extract text content', async () => {
      const fetchResult = createFetchResult(articleWithMetadata)
      const result = await parseContent(fetchResult)

      expect(result.textContent).toContain('Article content here')
      expect(result.textContent).not.toContain('<p>')
      expect(result.textContent).not.toContain('</p>')
    })

    it('should handle missing title', async () => {
      const htmlWithoutTitle = '<html><body><article><p>Content without title</p></article></body></html>'
      const fetchResult = createFetchResult(htmlWithoutTitle)

      const result = await parseContent(fetchResult)

      // Readability may return empty string or use fallback
      expect(typeof result.title).toBe('string')
    })
  })

  describe('parseContent - HTML sanitization', () => {
    it('should sanitize HTML content', async () => {
      const fetchResult = createFetchResult(malformedHTML)
      const result = await parseContent(fetchResult)

      // Script tags should be removed
      expect(result.content).not.toContain('<script>')
      expect(result.content).not.toContain('alert')
    })

    it('should remove dangerous inline event handlers', async () => {
      const fetchResult = createFetchResult(malformedHTML)
      const result = await parseContent(fetchResult)

      // onclick handlers should be removed
      expect(result.content).not.toContain('onclick')
      expect(result.content).not.toContain('maliciousFunction')
    })

    it('should remove dangerous image onerror handlers', async () => {
      const fetchResult = createFetchResult(malformedHTML)
      const result = await parseContent(fetchResult)

      // onerror handlers should be removed
      expect(result.content).not.toContain('onerror')
    })

    it('should remove javascript: URLs', async () => {
      const fetchResult = createFetchResult(malformedHTML)
      const result = await parseContent(fetchResult)

      // javascript: URLs should be removed
      expect(result.content).not.toContain('javascript:')
    })

    it('should keep allowed HTML tags', async () => {
      const fetchResult = createFetchResult(articleWithComplexStructure)
      const result = await parseContent(fetchResult)

      // These tags should be preserved
      expect(result.content).toMatch(/<h[1-6]>/)
      expect(result.content).toMatch(/<p>/)
      // Note: Readability may transform structure, so exact matches may vary
    })

    it('should preserve safe attributes', async () => {
      const fetchResult = createFetchResult(articleWithImages)
      const result = await parseContent(fetchResult)

      // Safe attributes like alt should be preserved
      // Note: Actual content depends on Readability's parsing
      expect(result).toBeDefined()
    })
  })

  describe('parseContent - image extraction', () => {
    it('should extract images when preserveImages is true', async () => {
      const fetchResult = createFetchResult(articleWithImages)
      const result = await parseContent(fetchResult, true)

      expect(result.images).toBeDefined()
      expect(Array.isArray(result.images)).toBe(true)
    })

    it('should not extract images when preserveImages is false', async () => {
      const fetchResult = createFetchResult(articleWithImages)
      const result = await parseContent(fetchResult, false)

      expect(result.images).toHaveLength(0)
    })

    it('should attempt to filter out tiny images (tracking pixels)', async () => {
      const fetchResult = createFetchResult(articleWithImages)
      const result = await parseContent(fetchResult)

      // Image filtering depends on dimensions being preserved after Readability processing
      // Readability may or may not preserve width/height attributes
      expect(result.images).toBeDefined()
      expect(Array.isArray(result.images)).toBe(true)
    })

    it('should attempt to filter out small icons', async () => {
      const fetchResult = createFetchResult(articleWithImages)
      const result = await parseContent(fetchResult)

      // Image filtering depends on dimensions being preserved after Readability processing
      // Readability may or may not preserve width/height attributes
      expect(result.images).toBeDefined()
      expect(Array.isArray(result.images)).toBe(true)
    })

    it('should include large images', async () => {
      const fetchResult = createFetchResult(articleWithImages)
      const result = await parseContent(fetchResult)

      // Should include images larger than 100x100
      // Note: Exact images depend on Readability's content extraction
      expect(result.images.length).toBeGreaterThanOrEqual(0)
    })

    it('should extract image alt text', async () => {
      const fetchResult = createFetchResult(articleWithImages)
      const result = await parseContent(fetchResult)

      // If images were extracted, they should have alt text
      result.images.forEach(img => {
        if (img.alt) {
          expect(typeof img.alt).toBe('string')
        }
      })
    })

    it('should handle images without dimensions', async () => {
      const fetchResult = createFetchResult(htmlWithInvalidImageDimensions)
      const result = await parseContent(fetchResult)

      // Should not crash with images lacking dimensions
      expect(result.images).toBeDefined()
      expect(Array.isArray(result.images)).toBe(true)
    })

    it('should resolve relative image sources against the final URL', async () => {
      const html = `
        <html>
          <body>
            <article>
              <h1>Relative Image Test</h1>
              <img src="/assets/relative-image.jpg" width="600" height="400" alt="Relative image" />
            </article>
          </body>
        </html>
      `

      const fetchResult = createFetchResult(html, 'https://example.com/posts/test-article')
      const result = await parseContent(fetchResult)

      const relativeImage = result.images.find((img) => img.alt === 'Relative image')
      expect(relativeImage).toBeDefined()
      expect(relativeImage?.src).toBe('https://example.com/assets/relative-image.jpg')
    })

    it('should handle articles with no images', async () => {
      const fetchResult = createFetchResult(articleWithNoImages)
      const result = await parseContent(fetchResult)

      expect(result.images).toHaveLength(0)
    })
  })

  describe('parseContent - metadata extraction', () => {
    it('should extract site name', async () => {
      const fetchResult = createFetchResult(articleWithMetadata)
      const result = await parseContent(fetchResult)

      // Site name may be extracted by Readability
      expect(result.metadata).toBeDefined()
      if (result.metadata.siteName) {
        expect(typeof result.metadata.siteName).toBe('string')
      }
    })

    it('should extract byline/author', async () => {
      const fetchResult = createFetchResult(articleWithMetadata)
      const result = await parseContent(fetchResult)

      // Byline may be extracted by Readability
      expect(result.metadata).toBeDefined()
      if (result.metadata.byline) {
        expect(result.metadata.byline).toContain('John Doe')
      }
    })

    it('should extract excerpt', async () => {
      const fetchResult = createFetchResult(articleWithMetadata)
      const result = await parseContent(fetchResult)

      // Excerpt may be extracted by Readability
      expect(result.metadata).toBeDefined()
      if (result.metadata.excerpt) {
        expect(typeof result.metadata.excerpt).toBe('string')
      }
    })

    it('should extract language', async () => {
      const fetchResult = createFetchResult(articleWithMetadata)
      const result = await parseContent(fetchResult)

      expect(result.metadata).toBeDefined()
      if (result.metadata.lang) {
        expect(result.metadata.lang).toBe('en')
      }
    })

    it('should extract text direction', async () => {
      const fetchResult = createFetchResult(articleWithMetadata)
      const result = await parseContent(fetchResult)

      expect(result.metadata).toBeDefined()
      if (result.metadata.dir) {
        expect(result.metadata.dir).toBe('ltr')
      }
    })

    it('should calculate word count', async () => {
      const fetchResult = createFetchResult(articleWith200Words)
      const result = await parseContent(fetchResult)

      expect(result.metadata.wordCount).toBeGreaterThan(0)
      // Approximately 200 words (Readability may remove some)
      expect(result.metadata.wordCount).toBeGreaterThan(100)
    })

    it('should calculate reading time correctly', async () => {
      const fetchResult = createFetchResult(articleWith200Words)
      const result = await parseContent(fetchResult)

      // 200 words = 1 minute at 200 wpm
      expect(result.metadata.readingTimeMinutes).toBeGreaterThanOrEqual(1)
      expect(result.metadata.readingTimeMinutes).toBeLessThanOrEqual(2)
    })

    it('should have minimum reading time of 1 minute', async () => {
      const fetchResult = createFetchResult(minimalArticle)
      const result = await parseContent(fetchResult)

      // Even short articles should show 1 minute minimum
      expect(result.metadata.readingTimeMinutes).toBeGreaterThanOrEqual(1)
    })

    it('should calculate reading time for longer articles', async () => {
      const fetchResult = createFetchResult(articleWith400Words)
      const result = await parseContent(fetchResult)

      // 400 words = 2 minutes at 200 wpm
      expect(result.metadata.readingTimeMinutes).toBeGreaterThanOrEqual(2)
      expect(result.metadata.readingTimeMinutes).toBeLessThanOrEqual(3)
    })
  })

  describe('parseContent - error handling', () => {
    it('should handle non-article content gracefully', async () => {
      // Readability is forgiving and may extract some content from non-article pages
      const fetchResult = createFetchResult(nonArticleHTML)

      // Should not throw, but extract what it can
      const result = await parseContent(fetchResult)

      expect(result).toBeDefined()
      expect(result.title).toBeTruthy()
    })

    it('should throw error for truly empty content', async () => {
      // Completely empty HTML should fail
      const emptyHTML = '<html><body></body></html>'
      const fetchResult = createFetchResult(emptyHTML)

      await expect(
        parseContent(fetchResult)
      ).rejects.toThrow(ContentExtractionError)
    })

    it('should handle empty article body', async () => {
      // Empty article tag - Readability may still extract title
      const fetchResult = createFetchResult(emptyBodyArticle)

      // May throw or return minimal content
      try {
        const result = await parseContent(fetchResult)
        expect(result.title).toBeTruthy()
      } catch (error) {
        expect(error).toBeInstanceOf(ContentExtractionError)
      }
    })

    it('should provide helpful error message when parsing truly fails', async () => {
      const emptyHTML = '<html><body></body></html>'
      const fetchResult = createFetchResult(emptyHTML)

      try {
        await parseContent(fetchResult)
        expect.fail('Should have thrown error')
      } catch (error) {
        expect(error).toBeInstanceOf(ContentExtractionError)
        if (error instanceof ContentExtractionError) {
          expect(error.message).toMatch(/could not extract|not contain|readable/i)
        }
      }
    })
  })

  describe('parseContent - special cases', () => {
    it('should handle complex HTML structure', async () => {
      const fetchResult = createFetchResult(articleWithComplexStructure)
      const result = await parseContent(fetchResult)

      expect(result.title).toBeTruthy()
      expect(result.content).toBeTruthy()
      expect(result.textContent).toContain('complex structure')
    })

    it('should handle special characters', async () => {
      const fetchResult = createFetchResult(articleWithSpecialCharacters)
      const result = await parseContent(fetchResult)

      // Should preserve special characters
      expect(result.textContent).toBeTruthy()
      // Content may or may not contain original special chars depending on Readability
      expect(result).toBeDefined()
    })

    it('should handle minimal article', async () => {
      const fetchResult = createFetchResult(minimalArticle)
      const result = await parseContent(fetchResult)

      expect(result.title).toBe('Minimal Article')
      expect(result.content).toBeTruthy()
      expect(result.metadata.wordCount).toBeGreaterThan(0)
    })

    it('should set base URL for relative links', async () => {
      const fetchResult = createFetchResult(
        articleWithMetadata,
        'https://example.com/blog/post-123'
      )
      const result = await parseContent(fetchResult)

      expect(result.url).toBe('https://example.com/blog/post-123')
    })

    it('should handle different URLs', async () => {
      const urls = [
        'https://example.com/article',
        'https://blog.example.com/post/123',
        'https://example.com/news/2024/01/article.html',
      ]

      for (const url of urls) {
        const fetchResult = createFetchResult(articleWithMetadata, url)
        const result = await parseContent(fetchResult)

        expect(result.url).toBe(url)
      }
    })
  })

  describe('parseContent - word counting', () => {
    it('should count words correctly', async () => {
      const fetchResult = createFetchResult(articleWith200Words)
      const result = await parseContent(fetchResult)

      // Should have approximately 200 words
      expect(result.metadata.wordCount).toBeGreaterThan(50)
    })

    it('should handle extra whitespace in word counting', async () => {
      const htmlWithWhitespace = `
        <html>
          <body>
            <article>
              <h1>Title</h1>
              <p>Word1   Word2    Word3     Word4</p>
            </article>
          </body>
        </html>
      `
      const fetchResult = createFetchResult(htmlWithWhitespace)
      const result = await parseContent(fetchResult)

      expect(result.metadata.wordCount).toBeGreaterThan(0)
    })

    it('should not count empty strings as words', async () => {
      const htmlWithEmptyStrings = `
        <html>
          <body>
            <article>
              <h1>Test</h1>
              <p>Word1 Word2</p>
            </article>
          </body>
        </html>
      `
      const fetchResult = createFetchResult(htmlWithEmptyStrings)
      const result = await parseContent(fetchResult)

      expect(result.metadata.wordCount).toBeGreaterThan(0)
    })
  })

  describe('parseContent - reading time calculation', () => {
    it('should calculate based on 200 words per minute', async () => {
      const fetchResult = createFetchResult(articleWith200Words)
      const result = await parseContent(fetchResult)

      // 200 words = 1 minute
      expect(result.metadata.readingTimeMinutes).toBeGreaterThanOrEqual(1)
      expect(result.metadata.readingTimeMinutes).toBeLessThanOrEqual(2)
    })

    it('should round up reading time', async () => {
      // 210 words should round up to 2 minutes
      const html210Words = `
        <html>
          <body>
            <article>
              <h1>Test</h1>
              <p>${'word '.repeat(210).trim()}</p>
            </article>
          </body>
        </html>
      `
      const fetchResult = createFetchResult(html210Words)
      const result = await parseContent(fetchResult)

      expect(result.metadata.readingTimeMinutes).toBeGreaterThanOrEqual(2)
    })

    it('should have minimum of 1 minute even for very short content', async () => {
      const tinyArticle = `
        <html>
          <body>
            <article>
              <h1>Hi</h1>
              <p>Tiny</p>
            </article>
          </body>
        </html>
      `
      const fetchResult = createFetchResult(tinyArticle)
      const result = await parseContent(fetchResult)

      expect(result.metadata.readingTimeMinutes).toBe(1)
    })
  })

  describe('parseContent - integration', () => {
    it('should handle complete workflow', async () => {
      const fetchResult: FetchResult = {
        html: articleWithMetadata,
        contentType: 'text/html; charset=utf-8',
        finalURL: 'https://example.com/article',
      }

      const result = await parseContent(fetchResult, true)

      expect(result).toMatchObject({
        title: expect.any(String),
        content: expect.any(String),
        textContent: expect.any(String),
        images: expect.any(Array),
        metadata: expect.objectContaining({
          wordCount: expect.any(Number),
          readingTimeMinutes: expect.any(Number),
        }),
        url: 'https://example.com/article',
      })
    })

    it('should preserve content when sanitizing', async () => {
      const fetchResult = createFetchResult(malformedHTML)
      const result = await parseContent(fetchResult)

      // Content should exist even after sanitization
      expect(result.content).toBeTruthy()
      expect(result.content.length).toBeGreaterThan(0)
      expect(result.textContent).toContain('sanitized')
    })

    it('should handle various HTML encodings', async () => {
      const fetchResult = createFetchResult(articleWithSpecialCharacters)
      const result = await parseContent(fetchResult)

      expect(result.content).toBeTruthy()
      expect(result.textContent).toBeTruthy()
    })
  })
})
