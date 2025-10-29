import { describe, it, expect } from 'vitest'
import {
  chunkText,
  reassembleChunks,
  needsChunking,
  type TextChunk,
} from './contentChunker'

describe('contentChunker', () => {
  describe('needsChunking', () => {
    it('should return false for short text', () => {
      const shortText = 'This is a short text'
      expect(needsChunking(shortText)).toBe(false)
    })

    it('should return true for text exceeding default chunk size', () => {
      const longText = 'x'.repeat(2500) // Default chunk size is 2000
      expect(needsChunking(longText)).toBe(true)
    })

    it('should respect custom max size', () => {
      const text = 'x'.repeat(150)
      expect(needsChunking(text, 100)).toBe(true)
      expect(needsChunking(text, 200)).toBe(false)
    })

    it('should return false for text at exact limit', () => {
      const text = 'x'.repeat(2000)
      expect(needsChunking(text, 2000)).toBe(false)
    })
  })

  describe('chunkText', () => {
    it('should return single chunk for short text', () => {
      const text = 'This is a short text that needs no chunking'
      const chunks = chunkText(text)

      expect(chunks).toHaveLength(1)
      expect(chunks[0].text).toBe(text)
      expect(chunks[0].index).toBe(0)
      expect(chunks[0].context).toBeUndefined()
    })

    it('should split long text into multiple chunks', () => {
      const paragraph1 = 'A'.repeat(1500)
      const paragraph2 = 'B'.repeat(1500)
      const text = `${paragraph1}\n\n${paragraph2}`
      const chunks = chunkText(text)

      expect(chunks.length).toBeGreaterThan(1)
      expect(chunks[0].text).toBe(paragraph1)
      expect(chunks[1].text).toBe(paragraph2)
    })

    it('should preserve paragraph boundaries when chunking', () => {
      const para1 = 'First paragraph. ' + 'x'.repeat(1500)
      const para2 = 'Second paragraph. ' + 'y'.repeat(1500)
      const para3 = 'Third paragraph. ' + 'z'.repeat(1500)
      const text = `${para1}\n\n${para2}\n\n${para3}`

      const chunks = chunkText(text)

      // Should split at paragraph boundaries, creating separate chunks
      expect(chunks.length).toBeGreaterThan(1)
      // Each chunk should be a complete paragraph (or paragraphs if they fit)
      chunks.forEach((chunk) => {
        expect(chunk.text.trim().length).toBeGreaterThan(0)
      })
    })

    it('should include context from previous chunk', () => {
      const para1 = 'A'.repeat(1500)
      const para2 = 'B'.repeat(1500)
      const text = `${para1}\n\n${para2}`

      const chunks = chunkText(text)

      expect(chunks[0].context).toBeUndefined()
      expect(chunks[1].context).toBeDefined()
      expect(chunks[1].context).toContain('...')
    })

    it('should assign sequential indices to chunks', () => {
      const longText = 'Paragraph.\n\n'.repeat(500) // Creates many small paragraphs
      const chunks = chunkText(longText)

      chunks.forEach((chunk, i) => {
        expect(chunk.index).toBe(i)
      })
    })

    it('should respect custom maxChunkSize option', () => {
      // Create text with paragraph breaks to enable chunking
      const para1 = 'x'.repeat(150)
      const para2 = 'y'.repeat(150)
      const text = `${para1}\n\n${para2}`
      const chunks = chunkText(text, { maxChunkSize: 100 })

      expect(chunks.length).toBeGreaterThan(1)
    })

    it('should respect custom overlapSize option', () => {
      const para1 = 'A'.repeat(1500)
      const para2 = 'B'.repeat(1500)
      const text = `${para1}\n\n${para2}`

      const chunks = chunkText(text, { overlapSize: 50 })

      if (chunks.length > 1 && chunks[1].context) {
        // Context should be limited to ~50 chars (plus ellipsis)
        expect(chunks[1].context.length).toBeLessThan(100)
      }
    })

    it('should handle text with no paragraph breaks', () => {
      const text = 'x'.repeat(5000) // Long text without paragraph breaks
      const chunks = chunkText(text)

      // Should still create chunks even without paragraph boundaries
      expect(chunks.length).toBeGreaterThan(0)
    })

    it('should filter out empty paragraphs', () => {
      const text = 'Para 1\n\n\n\nPara 2\n\n\n\nPara 3'
      const chunks = chunkText(text)

      // Should not create empty chunks
      chunks.forEach((chunk) => {
        expect(chunk.text.trim().length).toBeGreaterThan(0)
      })
    })

    it('should handle text ending with multiple newlines', () => {
      const text = 'Content here\n\n\n\n'
      const chunks = chunkText(text)

      expect(chunks).toHaveLength(1)
      // The chunker filters empty paragraphs but preserves the text content
      expect(chunks[0].text).toContain('Content here')
    })

    it('should create context that tries to start at sentence boundary', () => {
      const para1 = 'This is a long paragraph. It has multiple sentences. ' + 'x'.repeat(1500)
      const para2 = 'B'.repeat(1500)
      const text = `${para1}\n\n${para2}`

      const chunks = chunkText(text)

      if (chunks.length > 1 && chunks[1].context) {
        // Context should try to start after a sentence
        expect(chunks[1].context).toMatch(/^\.\.\./)
      }
    })
  })

  describe('reassembleChunks', () => {
    it('should reassemble single chunk', () => {
      const chunks: TextChunk[] = [{ text: 'Single chunk', index: 0 }]
      const result = reassembleChunks(chunks)

      expect(result).toBe('Single chunk')
    })

    it('should reassemble multiple chunks with paragraph breaks', () => {
      const chunks: TextChunk[] = [
        { text: 'First chunk', index: 0 },
        { text: 'Second chunk', index: 1 },
        { text: 'Third chunk', index: 2 },
      ]
      const result = reassembleChunks(chunks)

      expect(result).toBe('First chunk\n\nSecond chunk\n\nThird chunk')
    })

    it('should sort chunks by index before reassembling', () => {
      const chunks: TextChunk[] = [
        { text: 'Third chunk', index: 2 },
        { text: 'First chunk', index: 0 },
        { text: 'Second chunk', index: 1 },
      ]
      const result = reassembleChunks(chunks)

      expect(result).toBe('First chunk\n\nSecond chunk\n\nThird chunk')
    })

    it('should ignore context when reassembling', () => {
      const chunks: TextChunk[] = [
        { text: 'First', index: 0 },
        { text: 'Second', index: 1, context: 'Previous context' },
      ]
      const result = reassembleChunks(chunks)

      expect(result).toBe('First\n\nSecond')
      expect(result).not.toContain('Previous context')
    })

    it('should handle empty chunks array', () => {
      const chunks: TextChunk[] = []
      const result = reassembleChunks(chunks)

      expect(result).toBe('')
    })
  })

  describe('round-trip chunking and reassembly', () => {
    it('should preserve content when chunking and reassembling short text', () => {
      const original = 'Short text that needs no chunking'
      const chunks = chunkText(original)
      const reassembled = reassembleChunks(chunks)

      expect(reassembled).toBe(original)
    })

    it('should preserve paragraph structure when chunking and reassembling', () => {
      const para1 = 'First paragraph'
      const para2 = 'Second paragraph'
      const para3 = 'Third paragraph'
      const original = `${para1}\n\n${para2}\n\n${para3}`

      const chunks = chunkText(original)
      const reassembled = reassembleChunks(chunks)

      expect(reassembled).toBe(original)
    })

    it('should handle long text with multiple paragraphs', () => {
      const paragraphs = Array.from({ length: 20 }, (_, i) =>
        `Paragraph ${i + 1}. ` + 'x'.repeat(200)
      )
      const original = paragraphs.join('\n\n')

      const chunks = chunkText(original)
      const reassembled = reassembleChunks(chunks)

      // Content should be preserved (paragraph boundaries normalized)
      expect(reassembled.replace(/\n\n+/g, '\n\n')).toBe(original.replace(/\n\n+/g, '\n\n'))
    })
  })

  describe('edge cases', () => {
    it('should handle empty string', () => {
      const chunks = chunkText('')
      expect(chunks).toHaveLength(1)
      expect(chunks[0].text).toBe('')
    })

    it('should handle text with only whitespace', () => {
      const text = '   \n\n\t\t  '
      const chunks = chunkText(text)

      // Should filter out empty content
      expect(chunks.length).toBeLessThanOrEqual(1)
    })

    it('should handle very small maxChunkSize', () => {
      const text = 'This is a test'
      const chunks = chunkText(text, { maxChunkSize: 5 })

      // Should still produce valid chunks
      expect(chunks.length).toBeGreaterThan(0)
      const reassembled = reassembleChunks(chunks)
      expect(reassembled).toContain('This')
    })

    it('should handle single very long paragraph', () => {
      const text = 'x'.repeat(10000)
      const chunks = chunkText(text)

      // Should handle gracefully even without good boundaries
      expect(chunks.length).toBeGreaterThan(0)
    })
  })
})
