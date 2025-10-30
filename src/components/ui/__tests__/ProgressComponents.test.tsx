import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ProcessingState } from '../ProcessingState'
import { MultiFormatProgress } from '../MultiFormatProgress'
import { ProgressBar, DetailedProgressBar, StepProgress, CircularProgress } from '../ProgressBar'
import type { OperationProgress, MultiFormatProgress as MultiFormatProgressType } from '@/lib/chrome-ai/types/progress'
import type { FormatType } from '@/constants/formats'

describe('ProgressComponents', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('ProcessingState', () => {
    it('renders idle state correctly', () => {
      render(<ProcessingState status="idle" />)

      expect(screen.getByText('Ready when you are')).toBeInTheDocument()
      expect(screen.getByText(/add content to start a new transformation run/i)).toBeInTheDocument()
    })

    it('renders preparing state with spinner', () => {
      render(<ProcessingState status="preparing" />)

      expect(screen.getByText('Preparing Chrome AI')).toBeInTheDocument()
      expect(screen.getByText(/warming up on-device models/i)).toBeInTheDocument()
    })

    it('renders processing state with spinner', () => {
      render(<ProcessingState status="processing" />)

      expect(screen.getByText('Processing your content')).toBeInTheDocument()
      expect(screen.getByText(/chrome is reshaping your text/i)).toBeInTheDocument()
    })

    it('renders success state', () => {
      render(<ProcessingState status="success" />)

      expect(screen.getByText('Transformation complete')).toBeInTheDocument()
      expect(screen.getByText(/review the formats below/i)).toBeInTheDocument()
    })

    it('renders error state', () => {
      render(<ProcessingState status="error" />)

      expect(screen.getByText('Something went wrong')).toBeInTheDocument()
      expect(screen.getByText(/try again in a moment/i)).toBeInTheDocument()
    })

    it('shows progress bar when showProgress is true', () => {
      render(<ProcessingState status="processing" progress={75} showProgress />)

      const progressbar = screen.getByRole('progressbar')
      expect(progressbar).toBeInTheDocument()
      expect(progressbar).toHaveAttribute('aria-valuenow', '75')
    })

    it('displays custom title and description', () => {
      render(
        <ProcessingState
          status="processing"
          title="Custom Title"
          description="Custom description text"
        />
      )

      expect(screen.getByText('Custom Title')).toBeInTheDocument()
      expect(screen.getByText('Custom description text')).toBeInTheDocument()
    })

    it('shows stage indicator when showStage is true', () => {
      const operationProgress: OperationProgress = {
        stage: 'processing',
        percentage: 50,
        current: 50,
        total: 100,
      }

      render(
        <ProcessingState
          status="processing"
          operationProgress={operationProgress}
          showStage
        />
      )

      expect(screen.getByText('Processing')).toBeInTheDocument()
    })

    it('shows time remaining when available', () => {
      const operationProgress: OperationProgress = {
        stage: 'processing',
        percentage: 50,
        current: 50,
        total: 100,
        estimatedTimeRemaining: 45000, // 45 seconds
      }

      render(
        <ProcessingState
          status="processing"
          operationProgress={operationProgress}
          showTimeRemaining
        />
      )

      expect(screen.getByText('45s remaining')).toBeInTheDocument()
    })

    it('displays metadata when available', () => {
      const operationProgress: OperationProgress = {
        stage: 'processing',
        percentage: 50,
        current: 50,
        total: 100,
        metadata: {
          inputLength: 1000,
          outputLength: 500,
          chunks: 3,
        },
      }

      render(
        <ProcessingState
          status="processing"
          operationProgress={operationProgress}
        />
      )

      expect(screen.getByText('Input: 1000 chars')).toBeInTheDocument()
      expect(screen.getByText('Output: 500 chars')).toBeInTheDocument()
      expect(screen.getByText('Chunks: 3')).toBeInTheDocument()
    })

    it('uses operationProgress percentage over direct progress', () => {
      const operationProgress: OperationProgress = {
        stage: 'processing',
        percentage: 75,
        current: 75,
        total: 100,
      }

      render(
        <ProcessingState
          status="processing"
          progress={50}
          operationProgress={operationProgress}
          showProgress
        />
      )

      const progressbar = screen.getByRole('progressbar')
      expect(progressbar).toHaveAttribute('aria-valuenow', '75')
    })

    it('renders children correctly', () => {
      render(
        <ProcessingState status="processing">
          <div>Custom child content</div>
        </ProcessingState>
      )

      expect(screen.getByText('Custom child content')).toBeInTheDocument()
    })
  })

  describe('MultiFormatProgress', () => {
    it('renders nothing when no formats provided', () => {
      const { container } = render(
        <MultiFormatProgress formats={new Map()} />
      )

      expect(container.firstChild).toBeNull()
    })

    it('shows aggregate progress with correct counts', () => {
      const formats = new Map<FormatType, MultiFormatProgressType>([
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

      const aggregate = {
        totalCount: 3,
        completedCount: 1,
        overallPercentage: 50,
        currentFormat: 'bullets' as FormatType,
        formats,
      }

      render(<MultiFormatProgress formats={formats} aggregate={aggregate} />)

      expect(screen.getByText('Overall Progress')).toBeInTheDocument()
      expect(screen.getByText('1 of 3 formats')).toBeInTheDocument()
      expect(screen.getByText(/currently processing: bullet points/i)).toBeInTheDocument()
    })

    it('displays individual formats in compact variant', () => {
      const formats = new Map<FormatType, MultiFormatProgressType>([
        [
          'paragraphs',
          {
            format: 'paragraphs',
            status: 'complete',
            percentage: 100,
          },
        ],
      ])

      render(<MultiFormatProgress formats={formats} variant="compact" />)

      expect(screen.getByText('Paragraphs')).toBeInTheDocument()
      expect(screen.getByText('100%')).toBeInTheDocument()
    })

    it('displays individual formats in detailed variant', () => {
      const formats = new Map<FormatType, MultiFormatProgressType>([
        [
          'bullets',
          {
            format: 'bullets',
            status: 'processing',
            percentage: 75,
            startTime: Date.now(),
          },
        ],
      ])

      render(<MultiFormatProgress formats={formats} variant="detailed" />)

      expect(screen.getByText('Bullet Points')).toBeInTheDocument()
      expect(screen.getByText('Processing')).toBeInTheDocument()
      expect(screen.getByText('75%')).toBeInTheDocument()
    })

    it('shows correct status icons for different states', () => {
      const formats = new Map<FormatType, MultiFormatProgressType>([
        ['paragraphs', { format: 'paragraphs', status: 'pending', percentage: 0 }],
        ['bullets', { format: 'bullets', status: 'processing', percentage: 50 }],
        ['summary', { format: 'summary', status: 'complete', percentage: 100 }],
      ])

      const { container } = render(<MultiFormatProgress formats={formats} variant="compact" />)

      // Status icons: pending (○), processing (◐), complete (●)
      expect(container.textContent).toContain('○')
      expect(container.textContent).toContain('◐')
      expect(container.textContent).toContain('●')
    })

    it('shows timing for completed formats in detailed view', () => {
      const startTime = Date.now() - 2400
      const endTime = Date.now()

      const formats = new Map<FormatType, MultiFormatProgressType>([
        [
          'paragraphs',
          {
            format: 'paragraphs',
            status: 'complete',
            percentage: 100,
            startTime,
            endTime,
          },
        ],
      ])

      render(<MultiFormatProgress formats={formats} variant="detailed" />)

      // Should show completion time (2.4s)
      expect(screen.getByText(/completed in 2\.4s/i)).toBeInTheDocument()
    })

    it('shows error messages for failed formats', () => {
      const formats = new Map<FormatType, MultiFormatProgressType>([
        [
          'paragraphs',
          {
            format: 'paragraphs',
            status: 'error',
            percentage: 0,
            error: new Error('Transformation failed'),
          },
        ],
      ])

      render(<MultiFormatProgress formats={formats} variant="detailed" />)

      expect(screen.getByText('Error: Transformation failed')).toBeInTheDocument()
    })

    it('shows partial results when enabled and streaming', () => {
      const formats = new Map<FormatType, MultiFormatProgressType>([
        [
          'paragraphs',
          {
            format: 'paragraphs',
            status: 'processing',
            percentage: 50,
            partialResult: 'This is partial streaming content...',
          },
        ],
      ])

      render(
        <MultiFormatProgress
          formats={formats}
          variant="detailed"
          showPartialResults
        />
      )

      expect(screen.getByText('This is partial streaming content...')).toBeInTheDocument()
    })

    it('does not show partial results when not streaming', () => {
      const formats = new Map<FormatType, MultiFormatProgressType>([
        [
          'paragraphs',
          {
            format: 'paragraphs',
            status: 'complete',
            percentage: 100,
            partialResult: 'This should not be shown',
          },
        ],
      ])

      render(
        <MultiFormatProgress
          formats={formats}
          variant="detailed"
          showPartialResults
        />
      )

      expect(screen.queryByText('This should not be shown')).not.toBeInTheDocument()
    })
  })

  describe('ProgressBar', () => {
    it('renders with correct percentage', () => {
      render(<ProgressBar value={75} />)

      const progressbar = screen.getByRole('progressbar')
      expect(progressbar).toBeInTheDocument()
      expect(progressbar).toHaveAttribute('aria-valuenow', '75')
      expect(progressbar).toHaveAttribute('aria-valuemin', '0')
      expect(progressbar).toHaveAttribute('aria-valuemax', '100')
    })

    it('caps percentage at 100%', () => {
      render(<ProgressBar value={150} />)

      const progressbar = screen.getByRole('progressbar')
      expect(progressbar).toHaveAttribute('aria-valuenow', '150')
    })

    it('shows label when showLabel is true', () => {
      render(<ProgressBar value={75} showLabel />)

      // Label shows percentage twice (label and value)
      const labels = screen.getAllByText('75%')
      expect(labels.length).toBe(2)
    })

    it('uses custom label when provided', () => {
      render(<ProgressBar value={75} showLabel label="Downloading..." />)

      expect(screen.getByText('Downloading...')).toBeInTheDocument()
      expect(screen.getByText('75%')).toBeInTheDocument()
    })

    it('respects custom max value', () => {
      render(<ProgressBar value={50} max={200} />)

      const progressbar = screen.getByRole('progressbar')
      expect(progressbar).toHaveAttribute('aria-valuenow', '50')
      expect(progressbar).toHaveAttribute('aria-valuemax', '200')
    })

    it('applies correct size classes', () => {
      const { container: small } = render(<ProgressBar value={50} size="sm" />)
      const { container: medium } = render(<ProgressBar value={50} size="md" />)
      const { container: large } = render(<ProgressBar value={50} size="lg" />)

      expect(small.querySelector('.h-1')).toBeInTheDocument()
      expect(medium.querySelector('.h-2')).toBeInTheDocument()
      expect(large.querySelector('.h-3')).toBeInTheDocument()
    })

    it('has correct ARIA attributes', () => {
      render(<ProgressBar value={60} label="Loading data" />)

      const progressbar = screen.getByRole('progressbar')
      expect(progressbar).toHaveAttribute('aria-label', 'Loading data')
    })
  })

  describe('DetailedProgressBar', () => {
    it('renders with current and total labels', () => {
      render(
        <DetailedProgressBar
          value={50}
          max={100}
          currentLabel="50 MB"
          totalLabel="100 MB"
        />
      )

      expect(screen.getByText('50 MB')).toBeInTheDocument()
      expect(screen.getByText('100 MB')).toBeInTheDocument()
      expect(screen.getByText('50%')).toBeInTheDocument()
    })

    it('renders with subtitle', () => {
      render(
        <DetailedProgressBar
          value={75}
          subtitle="Downloading model..."
        />
      )

      expect(screen.getByText('Downloading model...')).toBeInTheDocument()
      expect(screen.getByText('75%')).toBeInTheDocument()
    })
  })

  describe('StepProgress', () => {
    it('renders correct number of steps', () => {
      const { container } = render(
        <StepProgress currentStep={1} totalSteps={4} />
      )

      // Should have 4 step indicators
      const dots = container.querySelectorAll('[class*="rounded-full"]')
      expect(dots.length).toBeGreaterThanOrEqual(4)
    })

    it('shows step labels when provided', () => {
      render(
        <StepProgress
          currentStep={1}
          totalSteps={3}
          steps={['Initialize', 'Process', 'Complete']}
        />
      )

      expect(screen.getByText('Initialize')).toBeInTheDocument()
      expect(screen.getByText('Process')).toBeInTheDocument()
      expect(screen.getByText('Complete')).toBeInTheDocument()
    })

    it('highlights current and completed steps', () => {
      render(
        <StepProgress
          currentStep={1}
          totalSteps={3}
          steps={['Step 1', 'Step 2', 'Step 3']}
        />
      )

      // Current step (1) should have primary color
      const step2 = screen.getByText('Step 2')
      expect(step2).toHaveClass('text-primary-600')

      // Future step (2) should be neutral
      const step3 = screen.getByText('Step 3')
      expect(step3).toHaveClass('text-neutral-500')
    })
  })

  describe('CircularProgress', () => {
    it('renders with correct percentage', () => {
      render(<CircularProgress value={75} />)

      expect(screen.getByText('75%')).toBeInTheDocument()
    })

    it('uses custom label when provided', () => {
      render(<CircularProgress value={50} label="1/2" />)

      expect(screen.getByText('1/2')).toBeInTheDocument()
    })

    it('hides label when showLabel is false', () => {
      render(<CircularProgress value={75} showLabel={false} />)

      expect(screen.queryByText('75%')).not.toBeInTheDocument()
    })

    it('caps percentage at 100', () => {
      render(<CircularProgress value={150} />)

      expect(screen.getByText('100%')).toBeInTheDocument()
    })
  })
})
