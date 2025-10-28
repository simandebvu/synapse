import { performance } from 'node:perf_hooks'
import {
  chunkText,
  reassembleChunks,
  needsChunking,
} from '@/lib/chrome-ai/utils/contentChunker'

const WORD_COUNT = 10000
const WORDS_PER_PARAGRAPH = 100

const buildLargeDocument = () => {
  const paragraphs: string[] = []

  for (let i = 0; i < WORD_COUNT / WORDS_PER_PARAGRAPH; i++) {
    const paragraph = Array.from({ length: WORDS_PER_PARAGRAPH }, (_, index) => `word-${i}-${index}`).join(' ')
    paragraphs.push(`Paragraph ${i + 1}: ${paragraph}`)
  }

  return paragraphs.join('\n\n')
}

const run = () => {
  const largeText = buildLargeDocument()

  if (!needsChunking(largeText)) {
    throw new Error('Expected large document to require chunking but it did not.')
  }

  const start = performance.now()
  const chunks = chunkText(largeText)
  const chunkingDuration = performance.now() - start

  const maxChunkLength = Math.max(...chunks.map((chunk) => chunk.text.length))
  const reconstructed = reassembleChunks(
    chunks.map((chunk) => ({
      text: chunk.text,
      index: chunk.index,
    }))
  )

  if (reconstructed.trim() !== largeText.trim()) {
    throw new Error('Reassembled content does not match the original input.')
  }

  if (chunkingDuration > 5000) {
    throw new Error(`Chunking took too long: ${chunkingDuration.toFixed(2)}ms`)
  }

  if (maxChunkLength > 2200) {
    throw new Error(`Chunk size exceeded expectation: ${maxChunkLength} characters`)
  }

  console.log(`Chunking benchmark complete:`)
  console.log(` - Words processed: ${WORD_COUNT.toLocaleString()}`)
  console.log(` - Chunks produced: ${chunks.length}`)
  console.log(` - Longest chunk: ${maxChunkLength} characters`)
  console.log(` - Execution time: ${chunkingDuration.toFixed(2)}ms`)
}

run()
