import { describe, it, expect } from 'vitest'
import { render, screen } from '@/test-utils/render'
import { SuccessMessage, type SuccessMetric } from './SuccessMessage'

describe('SuccessMessage', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<SuccessMessage message="Success!" />)
      expect(container).toBeInTheDocument()
    })

    it('should display success message', () => {
      render(<SuccessMessage message="Operation completed successfully" />)
      expect(screen.getByText('Operation completed successfully')).toBeInTheDocument()
    })

    it('should render with default icon', () => {
      const { container } = render(<SuccessMessage message="Success!" />)
      // When no custom icon is provided, the component renders a default icon
      const flexContainer = container.querySelector('.flex.items-start.gap-3')
      expect(flexContainer).toBeInTheDocument()
      // Should have 2 children: icon div + content div (no dismiss button by default)
      expect(flexContainer?.children).toHaveLength(2)
      // Verify default icon is present
      const iconDiv = flexContainer?.querySelector('.text-accessibility-success')
      expect(iconDiv).toBeInTheDocument()
    })
  })

  describe('Icon Rendering', () => {
    it('should render with custom icon', () => {
      render(
        <SuccessMessage
          message="Success!"
          icon={
            <svg data-testid="check-icon">
              <circle cx="10" cy="10" r="5" />
            </svg>
          }
        />
      )
      expect(screen.getByTestId('check-icon')).toBeInTheDocument()
    })

    it('should apply success color to icon container', () => {
      const { container } = render(
        <SuccessMessage message="Success!" icon={<span data-testid="icon">✓</span>} />
      )
      const iconContainer = container.querySelector('.text-accessibility-success')
      expect(iconContainer).toBeInTheDocument()
    })
  })

  describe('Metrics Display', () => {
    const mockMetrics: SuccessMetric[] = [
      { label: 'Reading level', value: 'High School' },
      { label: 'Words reduced', value: '25%' },
      { label: 'Processing time', value: '2.3s' },
    ]

    it('should not render metrics when not provided', () => {
      const { container } = render(<SuccessMessage message="Success!" />)
      const metrics = container.querySelector('dl')
      expect(metrics).not.toBeInTheDocument()
    })

    it('should not render metrics when empty array', () => {
      const { container } = render(<SuccessMessage message="Success!" metrics={[]} />)
      const metrics = container.querySelector('dl')
      expect(metrics).not.toBeInTheDocument()
    })

    it('should render all provided metrics', () => {
      render(<SuccessMessage message="Success!" metrics={mockMetrics} />)

      expect(screen.getByText('Reading level')).toBeInTheDocument()
      expect(screen.getByText('High School')).toBeInTheDocument()

      expect(screen.getByText('Words reduced')).toBeInTheDocument()
      expect(screen.getByText('25%')).toBeInTheDocument()

      expect(screen.getByText('Processing time')).toBeInTheDocument()
      expect(screen.getByText('2.3s')).toBeInTheDocument()
    })

    it('should render metrics in grid layout', () => {
      const { container } = render(<SuccessMessage message="Success!" metrics={mockMetrics} />)
      const grid = container.querySelector('.grid.sm\\:grid-cols-3')
      expect(grid).toBeInTheDocument()
    })

    it('should use dt for metric labels', () => {
      render(<SuccessMessage message="Success!" metrics={[mockMetrics[0]]} />)
      const dt = screen.getByText('Reading level')
      expect(dt.tagName).toBe('DT')
    })

    it('should use dd for metric values', () => {
      render(<SuccessMessage message="Success!" metrics={[mockMetrics[0]]} />)
      const dd = screen.getByText('High School')
      expect(dd.tagName).toBe('DD')
    })

    it('should render single metric', () => {
      const singleMetric: SuccessMetric[] = [{ label: 'Status', value: 'Complete' }]
      render(<SuccessMessage message="Success!" metrics={singleMetric} />)
      expect(screen.getByText('Status')).toBeInTheDocument()
      expect(screen.getByText('Complete')).toBeInTheDocument()
    })

    it('should handle many metrics', () => {
      const manyMetrics: SuccessMetric[] = [
        { label: 'Metric 1', value: 'Value 1' },
        { label: 'Metric 2', value: 'Value 2' },
        { label: 'Metric 3', value: 'Value 3' },
        { label: 'Metric 4', value: 'Value 4' },
      ]
      render(<SuccessMessage message="Success!" metrics={manyMetrics} />)

      manyMetrics.forEach((metric) => {
        expect(screen.getByText(metric.label)).toBeInTheDocument()
        expect(screen.getByText(metric.value)).toBeInTheDocument()
      })
    })
  })

  describe('Action Button', () => {
    it('should not render action when not provided', () => {
      render(<SuccessMessage message="Success!" />)
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    it('should render action button when provided', () => {
      render(
        <SuccessMessage
          message="Success!"
          action={<button data-testid="action-btn">View Details</button>}
        />
      )
      expect(screen.getByTestId('action-btn')).toBeInTheDocument()
    })

    it('should align action to the right', () => {
      const { container } = render(
        <SuccessMessage message="Success!" action={<button>Action</button>} />
      )
      const actionContainer = container.querySelector('.text-right')
      expect(actionContainer).toBeInTheDocument()
    })

    it('should allow complex action elements', () => {
      render(
        <SuccessMessage
          message="Success!"
          action={
            <div data-testid="actions">
              <button>Primary</button>
              <button>Secondary</button>
            </div>
          }
        />
      )
      expect(screen.getByTestId('actions')).toBeInTheDocument()
      expect(screen.getAllByRole('button')).toHaveLength(2)
    })
  })

  describe('Styling', () => {
    it('should have success border color', () => {
      const { container} = render(<SuccessMessage message="Success!" />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('border-accessibility-success/40')
    })

    it('should have success background color', () => {
      const { container } = render(<SuccessMessage message="Success!" />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('bg-accessibility-success/5')
    })

    it('should have rounded corners', () => {
      const { container } = render(<SuccessMessage message="Success!" />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('rounded-2xl')
    })

    it('should have shadow', () => {
      const { container } = render(<SuccessMessage message="Success!" />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('shadow-soft')
    })

    it('should have appropriate padding', () => {
      const { container } = render(<SuccessMessage message="Success!" />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('p-5')
    })

    it('should apply success color to message text', () => {
      render(<SuccessMessage message="Success!" />)
      const message = screen.getByText('Success!')
      expect(message).toHaveClass('text-accessibility-success')
    })

    it('should make message text bold', () => {
      render(<SuccessMessage message="Success!" />)
      const message = screen.getByText('Success!')
      expect(message).toHaveClass('font-semibold')
    })
  })

  describe('Complete Composition', () => {
    it('should render all elements together', () => {
      const metrics: SuccessMetric[] = [
        { label: 'Duration', value: '1.5s' },
        { label: 'Words', value: '500' },
      ]

      render(
        <SuccessMessage
          icon={<span data-testid="icon">✓</span>}
          message="All processing complete!"
          metrics={metrics}
          action={<button data-testid="action">Continue</button>}
        />
      )

      // Icon
      expect(screen.getByTestId('icon')).toBeInTheDocument()

      // Message
      expect(screen.getByText('All processing complete!')).toBeInTheDocument()

      // Metrics
      expect(screen.getByText('Duration')).toBeInTheDocument()
      expect(screen.getByText('1.5s')).toBeInTheDocument()
      expect(screen.getByText('Words')).toBeInTheDocument()
      expect(screen.getByText('500')).toBeInTheDocument()

      // Action
      expect(screen.getByTestId('action')).toBeInTheDocument()
    })
  })

  describe('Layout Structure', () => {
    it('should have flex layout', () => {
      const { container } = render(<SuccessMessage message="Success!" />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('flex', 'flex-col')
    })

    it('should arrange icon and message horizontally', () => {
      const { container } = render(
        <SuccessMessage message="Success!" icon={<span>✓</span>} />
      )
      const iconMessageContainer = container.querySelector('.flex.items-start')
      expect(iconMessageContainer).toBeInTheDocument()
    })

    it('should have proper gap between elements', () => {
      const { container } = render(<SuccessMessage message="Success!" />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('gap-4')
    })
  })

  describe('Edge Cases', () => {
    it('should handle very long messages', () => {
      const longMessage = 'This is a very long success message that might wrap to multiple lines in the user interface and should still display correctly without breaking the layout'
      render(<SuccessMessage message={longMessage} />)
      expect(screen.getByText(longMessage)).toBeInTheDocument()
    })

    it('should handle messages with special characters', () => {
      render(<SuccessMessage message="Success! <100% & ready>" />)
      expect(screen.getByText('Success! <100% & ready>')).toBeInTheDocument()
    })

    it('should handle metrics with long labels', () => {
      const metrics: SuccessMetric[] = [
        {
          label: 'Very Long Metric Label That Might Wrap',
          value: 'Value',
        },
      ]
      render(<SuccessMessage message="Success!" metrics={metrics} />)
      expect(screen.getByText('Very Long Metric Label That Might Wrap')).toBeInTheDocument()
    })

    it('should handle metrics with empty values', () => {
      const metrics: SuccessMetric[] = [{ label: 'Status', value: '' }]
      render(<SuccessMessage message="Success!" metrics={metrics} />)
      expect(screen.getByText('Status')).toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    it('should use semantic HTML for metrics list', () => {
      const metrics: SuccessMetric[] = [{ label: 'Test', value: '123' }]
      const { container } = render(<SuccessMessage message="Success!" metrics={metrics} />)

      // Should use description list (dl, dt, dd)
      const dl = container.querySelector('dl')
      expect(dl).toBeInTheDocument()
    })

    it('should maintain text contrast for readability', () => {
      render(<SuccessMessage message="Success!" />)
      const message = screen.getByText('Success!')
      expect(message).toHaveClass('text-accessibility-success')
    })
  })
})
