import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import {
  createOperationProgress,
  calculateStreamingProgress,
  aggregateMultiFormatProgress,
  formatTimeRemaining,
  formatPercentage,
  addTimeEstimation,
  calculateChunkProgress,
} from '../progressCalculator'
import type { FormatType } from '@/constants/formats'
import type { MultiFormatProgress } from '@/lib/chrome-ai/types/progress'

describe('progressCalculator', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('createOperationProgress', () => {
    it('creates progress with calculated percentage', () => {
      const progress = createOperationProgress('processing', 50, 100, 'Processing content')

      expect(progress.percentage).toBe(50)
      expect(progress.message).toBe('Processing content')
      expect(progress.stage).toBe('processing')
      expect(progress.current).toBe(50)
      expect(progress.total).toBe(100)
    })

    it('creates progress with 0% when current is 0', () => {
      const progress = createOperationProgress('initializing', 0, 100)

      expect(progress.percentage).toBe(0)
      expect(progress.stage).toBe('initializing')
    })

    it('caps percentage at 100', () => {
      const progress = createOperationProgress('processing', 150, 100)

      expect(progress.percentage).toBe(100)
    })

    it('includes metadata when provided', () => {
      const progress = createOperationProgress('processing', 50, 100, undefined, {
        inputLength: 1000,
        outputLength: 500,
      })

      expect(progress.metadata?.inputLength).toBe(1000)
      expect(progress.metadata?.outputLength).toBe(500)
    })

    it('handles zero total gracefully', () => {
      const progress = createOperationProgress('processing', 0, 0)

      expect(progress.percentage).toBe(0)
    })
  })

  describe('calculateStreamingProgress', () => {
    it('tracks bytes and chunks received', () => {
      const startTime = Date.now()
      vi.setSystemTime(startTime + 1000) // 1 second later

      const progress = calculateStreamingProgress(
        500, // bytes received
        5, // chunks received
        startTime
      )

      expect(progress.bytesReceived).toBe(500)
      expect(progress.chunksReceived).toBe(5)
      expect(progress.isComplete).toBe(false)
    })

    it('calculates streaming rate when time has elapsed', () => {
      const startTime = Date.now()
      vi.setSystemTime(startTime + 2000) // 2 seconds later

      const progress = calculateStreamingProgress(
        1000, // bytes received
        10, // chunks
        startTime
      )

      // Rate: 1000 bytes / 2 seconds = 500 bytes/sec
      expect(progress.streamingRate).toBe(500)
    })

    it('handles zero elapsed time', () => {
      const startTime = Date.now()

      const progress = calculateStreamingProgress(100, 1, startTime)

      expect(progress.streamingRate).toBeUndefined()
    })

    it('includes estimated total when provided', () => {
      const startTime = Date.now()

      const progress = calculateStreamingProgress(500, 5, startTime, 1000)

      expect(progress.estimatedTotal).toBe(1000)
    })

    it('includes partial content when provided', () => {
      const startTime = Date.now()

      const progress = calculateStreamingProgress(
        500,
        5,
        startTime,
        undefined,
        'Partial text...'
      )

      expect(progress.partialContent).toBe('Partial text...')
    })
  })

  describe('calculateChunkProgress', () => {
    it('calculates overall progress from chunks', () => {
      const progress = calculateChunkProgress(2, 4, 50)

      // Completed chunk 1 (100%), chunk 2 is 50% done
      // (1 + 0.5) / 4 = 0.375 = 38%
      expect(progress.overallPercentage).toBe(38)
      expect(progress.currentChunk).toBe(2)
      expect(progress.totalChunks).toBe(4)
      expect(progress.chunkPercentage).toBe(50)
    })

    it('handles first chunk', () => {
      const progress = calculateChunkProgress(1, 10, 0)

      expect(progress.overallPercentage).toBe(0)
      expect(progress.currentChunk).toBe(1)
    })

    it('handles last chunk completion', () => {
      const progress = calculateChunkProgress(5, 5, 100)

      expect(progress.overallPercentage).toBe(100)
    })
  })

  describe('aggregateMultiFormatProgress', () => {
    it('aggregates progress from multiple formats', () => {
      const formatProgress = new Map<FormatType, MultiFormatProgress>([
        [
          'paragraphs',
          {
            format: 'paragraphs',
            status: 'complete',
            percentage: 100,
            startTime: Date.now() - 2000,
            endTime: Date.now(),
          },
        ],
        [
          'bullets',
          {
            format: 'bullets',
            status: 'processing',
            percentage: 50,
            startTime: Date.now() - 1000,
          },
        ],
        [
          'summary',
          {
            format: 'summary',
            status: 'pending',
            percentage: 0,
          },
        ],
      ])

      const aggregate = aggregateMultiFormatProgress(formatProgress)

      expect(aggregate.totalCount).toBe(3)
      expect(aggregate.completedCount).toBe(1)
      // (100 + 50 + 0) / 3 = 50
      expect(aggregate.overallPercentage).toBe(50)
      expect(aggregate.currentFormat).toBe('bullets')
      expect(aggregate.formats).toBe(formatProgress)
    })

    it('handles all completed formats', () => {
      const formatProgress = new Map<FormatType, MultiFormatProgress>([
        [
          'paragraphs',
          {
            format: 'paragraphs',
            status: 'complete',
            percentage: 100,
            startTime: Date.now() - 2000,
            endTime: Date.now(),
          },
        ],
        [
          'bullets',
          {
            format: 'bullets',
            status: 'complete',
            percentage: 100,
            startTime: Date.now() - 1000,
            endTime: Date.now(),
          },
        ],
      ])

      const aggregate = aggregateMultiFormatProgress(formatProgress)

      expect(aggregate.completedCount).toBe(2)
      expect(aggregate.overallPercentage).toBe(100)
      expect(aggregate.currentFormat).toBeUndefined()
    })

    it('handles empty format map', () => {
      const aggregate = aggregateMultiFormatProgress(new Map())

      expect(aggregate.totalCount).toBe(0)
      expect(aggregate.completedCount).toBe(0)
      expect(aggregate.overallPercentage).toBe(0)
    })

    it('counts errors as complete', () => {
      const formatProgress = new Map<FormatType, MultiFormatProgress>([
        [
          'paragraphs',
          {
            format: 'paragraphs',
            status: 'complete',
            percentage: 100,
            startTime: Date.now(),
            endTime: Date.now(),
          },
        ],
        [
          'bullets',
          {
            format: 'bullets',
            status: 'error',
            percentage: 0,
            startTime: Date.now(),
            error: new Error('Test error'),
          },
        ],
      ])

      const aggregate = aggregateMultiFormatProgress(formatProgress)

      // Both complete and error count toward completedCount
      expect(aggregate.completedCount).toBe(2)
      // (100 + 100) / 2 = 100 (error contributes 100 to total)
      expect(aggregate.overallPercentage).toBe(100)
    })

    it('identifies processing format when present', () => {
      const formatProgress = new Map<FormatType, MultiFormatProgress>([
        [
          'paragraphs',
          {
            format: 'paragraphs',
            status: 'pending',
            percentage: 0,
          },
        ],
        [
          'bullets',
          {
            format: 'bullets',
            status: 'processing',
            percentage: 30,
            startTime: Date.now(),
          },
        ],
      ])

      const aggregate = aggregateMultiFormatProgress(formatProgress)

      expect(aggregate.currentFormat).toBe('bullets')
    })
  })

  describe('addTimeEstimation', () => {
    it('estimates remaining time based on percentage', () => {
      const startTime = Date.now()
      vi.setSystemTime(startTime + 1000) // 1 second elapsed

      const progress = createOperationProgress('processing', 50, 100)
      const withEstimate = addTimeEstimation(progress, startTime)

      // 50% done in 1s means 100% in 2s, so 1s remaining
      expect(withEstimate.estimatedTimeRemaining).toBe(1000)
    })

    it('returns 0 for 100% complete', () => {
      const startTime = Date.now()
      const progress = createOperationProgress('complete', 100, 100)
      const withEstimate = addTimeEstimation(progress, startTime)

      expect(withEstimate.estimatedTimeRemaining).toBe(0)
    })

    it('returns 0 for 0% (no data yet)', () => {
      const startTime = Date.now()
      const progress = createOperationProgress('initializing', 0, 100)
      const withEstimate = addTimeEstimation(progress, startTime)

      expect(withEstimate.estimatedTimeRemaining).toBe(0)
    })
  })

  describe('formatTimeRemaining', () => {
    it('formats seconds correctly', () => {
      expect(formatTimeRemaining(45000)).toBe('45s remaining')
      expect(formatTimeRemaining(5000)).toBe('5s remaining')
    })

    it('formats minutes and seconds', () => {
      expect(formatTimeRemaining(125000)).toBe('2m 5s remaining')
      expect(formatTimeRemaining(60000)).toBe('1m remaining')
    })

    it('formats hours and minutes', () => {
      expect(formatTimeRemaining(3665000)).toBe('1h 1m remaining')
      expect(formatTimeRemaining(7200000)).toBe('2h remaining')
    })

    it('handles zero as complete', () => {
      expect(formatTimeRemaining(0)).toBe('Complete')
    })

    it('handles negative as unknown', () => {
      expect(formatTimeRemaining(-1000)).toBe('Unknown')
    })
  })

  describe('formatPercentage', () => {
    it('formats percentages (0-100 scale)', () => {
      expect(formatPercentage(54)).toBe('54%')
      expect(formatPercentage(0)).toBe('0%')
      expect(formatPercentage(100)).toBe('100%')
    })

    it('rounds to nearest integer', () => {
      expect(formatPercentage(54.6)).toBe('55%')
      expect(formatPercentage(54.4)).toBe('54%')
    })

    it('caps at 100%', () => {
      expect(formatPercentage(150)).toBe('100%')
    })
  })
})
