import { CONTENT_LIMITS } from '../constants'

export interface TextChunk {
  text: string
  index: number
  context?: string
}

export interface ChunkerOptions {
  maxChunkSize?: number
  overlapSize?: number
}

const DEFAULT_OPTIONS: Required<ChunkerOptions> = {
  maxChunkSize: CONTENT_LIMITS.chunkSize,
  overlapSize: 200, // Characters to overlap between chunks for context
}

/**
 * Split text into chunks for processing
 * Tries to split at paragraph boundaries for better coherence
 * @param text - Text to chunk
 * @param options - Chunking options
 * @returns Array of text chunks
 */
export function chunkText(text: string, options: ChunkerOptions = {}): TextChunk[] {
  const config = { ...DEFAULT_OPTIONS, ...options }

  // If text is short enough, return as single chunk
  if (text.length <= config.maxChunkSize) {
    return [{ text, index: 0 }]
  }

  const chunks: TextChunk[] = []

  // Split into paragraphs
  const paragraphs = text.split(/\n\n+/).filter((p) => p.trim().length > 0)

  let currentChunk = ''
  let previousChunkSummary = ''

  for (const paragraph of paragraphs) {
    const potentialChunk = currentChunk + (currentChunk ? '\n\n' : '') + paragraph

    // If adding this paragraph exceeds max size
    if (potentialChunk.length > config.maxChunkSize && currentChunk.length > 0) {
      // Save current chunk
      chunks.push({
        text: currentChunk,
        index: chunks.length,
        context: previousChunkSummary || undefined,
      })

      // Create context for next chunk (last N chars of current chunk)
      previousChunkSummary = createContext(currentChunk, config.overlapSize)

      // Start new chunk with current paragraph
      currentChunk = paragraph
    } else {
      // Add paragraph to current chunk
      currentChunk = potentialChunk
    }
  }

  // Add final chunk if not empty
  if (currentChunk.length > 0) {
    chunks.push({
      text: currentChunk,
      index: chunks.length,
      context: previousChunkSummary || undefined,
    })
  }

  return chunks
}

/**
 * Create context summary from previous chunk
 * Takes the last N characters, trying to break at sentence boundaries
 * @param text - Text to extract context from
 * @param maxLength - Maximum context length
 * @returns Context string
 */
function createContext(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text
  }

  // Get last maxLength characters
  let context = text.slice(-maxLength)

  // Try to start at a sentence boundary
  const sentenceStart = context.search(/[.!?]\s+/)
  if (sentenceStart > 0 && sentenceStart < maxLength / 2) {
    context = context.slice(sentenceStart + 2) // +2 to skip punctuation and space
  }

  return `...${context}`
}

/**
 * Reassemble processed chunks back into a single text
 * @param chunks - Processed chunks
 * @returns Reassembled text
 */
export function reassembleChunks(chunks: TextChunk[]): string {
  return chunks
    .sort((a, b) => a.index - b.index)
    .map((chunk) => chunk.text)
    .join('\n\n')
}

/**
 * Check if text needs chunking
 * @param text - Text to check
 * @param maxSize - Maximum size before chunking needed
 * @returns True if text should be chunked
 */
export function needsChunking(text: string, maxSize: number = CONTENT_LIMITS.chunkSize): boolean {
  return text.length > maxSize
}
