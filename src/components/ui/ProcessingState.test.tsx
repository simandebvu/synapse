import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@/test-utils/render'
import { ProcessingState } from './ProcessingState'

// Mock child components
vi.mock('@/components/ui/CustomSpinner', () => ({
  CustomSpinner: ({ tone, className }: { tone: string; className: string }) => (
    <div data-testid="custom-spinner" data-tone={tone} className={className}>
      Spinner
    </div>
  ),
}))

vi.mock('@/components/ui/ProgressBar', () => ({
  ProgressBar: ({ value, variant, animated, showLabel }: {
    value: number
    variant: string
    animated: boolean
    showLabel: boolean
  }) => (
    <div
      data-testid="progress-bar"
      data-value={value}
      data-variant={variant}
      data-animated={animated}
      data-show-label={showLabel}
    >
      Progress: {value}%
    </div>
  ),
}))

describe('ProcessingState', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<ProcessingState status="idle" />)
      expect(container).toBeInTheDocument()
    })

    it('should render default headline for idle status', () => {
      render(<ProcessingState status="idle" />)
      expect(screen.getByText('Ready when you are')).toBeInTheDocument()
    })

    it('should render default helper text for idle status', () => {
      render(<ProcessingState status="idle" />)
      expect(screen.getByText(/Add content to start a new transformation run/)).toBeInTheDocument()
    })

    it('should render custom title when provided', () => {
      render(<ProcessingState status="idle" title="Custom Title" />)
      expect(screen.getByText('Custom Title')).toBeInTheDocument()
      expect(screen.queryByText('Ready when you are')).not.toBeInTheDocument()
    })

    it('should render custom description when provided', () => {
      render(<ProcessingState status="idle" description="Custom description" />)
      expect(screen.getByText('Custom description')).toBeInTheDocument()
    })

    it('should render children when provided', () => {
      render(
        <ProcessingState status="idle">
          <div data-testid="child-content">Child content</div>
        </ProcessingState>
      )
      expect(screen.getByTestId('child-content')).toBeInTheDocument()
    })
  })

  describe('Status Variants', () => {
    it('should show idle status with correct defaults', () => {
      render(<ProcessingState status="idle" />)
      expect(screen.getByText('Ready when you are')).toBeInTheDocument()
      expect(screen.queryByTestId('custom-spinner')).not.toBeInTheDocument()
    })

    it('should show preparing status with spinner', () => {
      render(<ProcessingState status="preparing" />)
      expect(screen.getByText('Preparing Chrome AI')).toBeInTheDocument()
      expect(screen.getByTestId('custom-spinner')).toBeInTheDocument()
    })

    it('should show processing status with spinner', () => {
      render(<ProcessingState status="processing" />)
      expect(screen.getByText('Processing your content')).toBeInTheDocument()
      expect(screen.getByTestId('custom-spinner')).toBeInTheDocument()
    })

    it('should show success status without spinner', () => {
      render(<ProcessingState status="success" />)
      expect(screen.getByText('Transformation complete')).toBeInTheDocument()
      expect(screen.queryByTestId('custom-spinner')).not.toBeInTheDocument()
    })

    it('should show error status without spinner', () => {
      render(<ProcessingState status="error" />)
      expect(screen.getByText('Something went wrong')).toBeInTheDocument()
      expect(screen.queryByTestId('custom-spinner')).not.toBeInTheDocument()
    })
  })

  describe('Spinner Behavior', () => {
    it('should show spinner for preparing status', () => {
      render(<ProcessingState status="preparing" />)
      const spinner = screen.getByTestId('custom-spinner')
      expect(spinner).toBeInTheDocument()
      expect(spinner).toHaveAttribute('data-tone', 'synapse')
    })

    it('should show spinner for processing status', () => {
      render(<ProcessingState status="processing" />)
      const spinner = screen.getByTestId('custom-spinner')
      expect(spinner).toBeInTheDocument()
      expect(spinner).toHaveAttribute('data-tone', 'synapse')
    })

    it('should not show spinner for idle status', () => {
      render(<ProcessingState status="idle" />)
      expect(screen.queryByTestId('custom-spinner')).not.toBeInTheDocument()
    })

    it('should not show spinner for success status', () => {
      render(<ProcessingState status="success" />)
      expect(screen.queryByTestId('custom-spinner')).not.toBeInTheDocument()
    })

    it('should not show spinner for error status', () => {
      render(<ProcessingState status="error" />)
      expect(screen.queryByTestId('custom-spinner')).not.toBeInTheDocument()
    })

    it('should apply correct tone to spinner', () => {
      const { rerender } = render(<ProcessingState status="preparing" />)
      expect(screen.getByTestId('custom-spinner')).toHaveAttribute('data-tone', 'synapse')

      rerender(<ProcessingState status="processing" />)
      expect(screen.getByTestId('custom-spinner')).toHaveAttribute('data-tone', 'synapse')
    })
  })

  describe('Progress Bar', () => {
    it('should not show progress bar by default', () => {
      render(<ProcessingState status="processing" progress={50} />)
      expect(screen.queryByTestId('progress-bar')).not.toBeInTheDocument()
    })

    it('should show progress bar when showProgress is true', () => {
      render(<ProcessingState status="processing" progress={50} showProgress />)
      expect(screen.getByTestId('progress-bar')).toBeInTheDocument()
    })

    it('should pass correct progress value', () => {
      render(<ProcessingState status="processing" progress={75} showProgress />)
      const progressBar = screen.getByTestId('progress-bar')
      expect(progressBar).toHaveAttribute('data-value', '75')
    })

    it('should use primary variant for non-success statuses', () => {
      render(<ProcessingState status="processing" progress={50} showProgress />)
      const progressBar = screen.getByTestId('progress-bar')
      expect(progressBar).toHaveAttribute('data-variant', 'primary')
    })

    it('should use success variant for success status', () => {
      render(<ProcessingState status="success" progress={100} showProgress />)
      const progressBar = screen.getByTestId('progress-bar')
      expect(progressBar).toHaveAttribute('data-variant', 'success')
    })

    it('should enable animated and showLabel by default', () => {
      render(<ProcessingState status="processing" progress={50} showProgress />)
      const progressBar = screen.getByTestId('progress-bar')
      expect(progressBar).toHaveAttribute('data-animated', 'true')
      expect(progressBar).toHaveAttribute('data-show-label', 'true')
    })

    it('should not show progress bar when progress is undefined', () => {
      render(<ProcessingState status="processing" showProgress />)
      expect(screen.queryByTestId('progress-bar')).not.toBeInTheDocument()
    })

    it('should pass custom progressProps', () => {
      render(
        <ProcessingState
          status="processing"
          progress={50}
          showProgress
          progressProps={{ animated: false }}
        />
      )
      const progressBar = screen.getByTestId('progress-bar')
      expect(progressBar).toHaveAttribute('data-animated', 'false')
    })
  })

  describe('Layout and Styling', () => {
    it('should have proper container structure', () => {
      const { container } = render(<ProcessingState status="idle" />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('flex', 'flex-col', 'items-center')
      expect(wrapper).toHaveClass('rounded-2xl', 'border', 'p-6')
      expect(wrapper).toHaveClass('text-center', 'shadow-soft', 'transition')
    })

    it('should apply proper heading styles', () => {
      render(<ProcessingState status="idle" />)
      const heading = screen.getByText('Ready when you are')
      expect(heading.tagName).toBe('H3')
      expect(heading).toHaveClass('text-base', 'font-semibold')
    })

    it('should apply proper description styles', () => {
      render(<ProcessingState status="idle" />)
      const description = screen.getByText(/Add content to start/)
      expect(description.tagName).toBe('P')
      expect(description).toHaveClass('text-sm')
    })
  })

  describe('Status Configuration', () => {
    it('should use correct config for idle status', () => {
      render(<ProcessingState status="idle" />)
      expect(screen.getByText('Ready when you are')).toBeInTheDocument()
      expect(screen.getByText(/Add content to start/)).toBeInTheDocument()
    })

    it('should use correct config for preparing status', () => {
      render(<ProcessingState status="preparing" />)
      expect(screen.getByText('Preparing Chrome AI')).toBeInTheDocument()
      expect(screen.getByText(/Warming up on-device models/)).toBeInTheDocument()
    })

    it('should use correct config for processing status', () => {
      render(<ProcessingState status="processing" />)
      expect(screen.getByText('Processing your content')).toBeInTheDocument()
      expect(screen.getByText(/Chrome is reshaping your text/)).toBeInTheDocument()
    })

    it('should use correct config for success status', () => {
      render(<ProcessingState status="success" />)
      expect(screen.getByText('Transformation complete')).toBeInTheDocument()
      expect(screen.getByText(/Review the formats below/)).toBeInTheDocument()
    })

    it('should use correct config for error status', () => {
      render(<ProcessingState status="error" />)
      expect(screen.getByText('Something went wrong')).toBeInTheDocument()
      expect(screen.getByText(/Try again in a moment/)).toBeInTheDocument()
    })
  })

  describe('Composition', () => {
    it('should render all elements together', () => {
      render(
        <ProcessingState
          status="processing"
          title="Custom Title"
          description="Custom Description"
          progress={60}
          showProgress
        >
          <button>Custom Action</button>
        </ProcessingState>
      )

      expect(screen.getByText('Custom Title')).toBeInTheDocument()
      expect(screen.getByText('Custom Description')).toBeInTheDocument()
      expect(screen.getByTestId('custom-spinner')).toBeInTheDocument()
      expect(screen.getByTestId('progress-bar')).toBeInTheDocument()
      expect(screen.getByRole('button')).toBeInTheDocument()
    })

    it('should maintain proper element order', () => {
      const { container } = render(
        <ProcessingState status="processing" showProgress progress={50}>
          <div>Child</div>
        </ProcessingState>
      )

      const wrapper = container.firstChild as HTMLElement
      const children = Array.from(wrapper.children)

      // Order: spinner, content div, children, progress bar
      expect(children[0].getAttribute('data-testid')).toBe('custom-spinner')
      expect(children[1].className).toContain('space-y-1') // content div
      // children[2] would be custom children
      // Last child should be progress bar
    })
  })

  describe('Accessibility', () => {
    it('should have semantic heading', () => {
      render(<ProcessingState status="idle" />)
      const heading = screen.getByRole('heading')
      expect(heading).toBeInTheDocument()
    })

    it('should support custom headings', () => {
      render(<ProcessingState status="processing" title="Loading Data" />)
      const heading = screen.getByRole('heading', { name: 'Loading Data' })
      expect(heading).toBeInTheDocument()
    })
  })

  describe('Edge Cases', () => {
    it('should handle zero progress', () => {
      render(<ProcessingState status="processing" progress={0} showProgress />)
      const progressBar = screen.getByTestId('progress-bar')
      expect(progressBar).toHaveAttribute('data-value', '0')
    })

    it('should handle 100% progress', () => {
      render(<ProcessingState status="success" progress={100} showProgress />)
      const progressBar = screen.getByTestId('progress-bar')
      expect(progressBar).toHaveAttribute('data-value', '100')
    })

    it('should handle very long custom titles', () => {
      const longTitle = 'This is a very long processing title that might wrap'
      render(<ProcessingState status="processing" title={longTitle} />)
      expect(screen.getByText(longTitle)).toBeInTheDocument()
    })

    it('should handle very long custom descriptions', () => {
      const longDescription = 'This is a very long description that provides detailed information about the current processing state'
      render(<ProcessingState status="processing" description={longDescription} />)
      expect(screen.getByText(longDescription)).toBeInTheDocument()
    })

    it('should handle rapid status changes', () => {
      const { rerender } = render(<ProcessingState status="idle" />)
      expect(screen.getByText('Ready when you are')).toBeInTheDocument()

      rerender(<ProcessingState status="preparing" />)
      expect(screen.getByText('Preparing Chrome AI')).toBeInTheDocument()

      rerender(<ProcessingState status="processing" />)
      expect(screen.getByText('Processing your content')).toBeInTheDocument()

      rerender(<ProcessingState status="success" />)
      expect(screen.getByText('Transformation complete')).toBeInTheDocument()
    })
  })
})
