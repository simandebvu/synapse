import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SuccessMessage } from '../SuccessMessage'
import { SuccessCelebration } from '../SuccessCelebration'

describe('SuccessComponents', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('SuccessMessage', () => {
    it('renders with message and default icon', () => {
      render(<SuccessMessage message="Operation successful" />)

      expect(screen.getByText('Operation successful')).toBeInTheDocument()
      expect(screen.getByRole('status')).toBeInTheDocument()
    })

    it('renders with custom icon', () => {
      const customIcon = <span data-testid="custom-icon">✨</span>

      render(<SuccessMessage message="Success" icon={customIcon} />)

      expect(screen.getByTestId('custom-icon')).toBeInTheDocument()
    })

    it('displays description when provided', () => {
      render(
        <SuccessMessage
          message="Success"
          description="Everything completed as expected"
        />
      )

      expect(screen.getByText('Everything completed as expected')).toBeInTheDocument()
    })

    it('renders metrics when provided', () => {
      const metrics = [
        { label: 'Processed', value: '100' },
        { label: 'Time', value: '2.5s' },
        { label: 'Size', value: '1.2 MB' },
      ]

      render(<SuccessMessage message="Success" metrics={metrics} />)

      expect(screen.getByText('Processed')).toBeInTheDocument()
      expect(screen.getByText('100')).toBeInTheDocument()
      expect(screen.getByText('Time')).toBeInTheDocument()
      expect(screen.getByText('2.5s')).toBeInTheDocument()
      expect(screen.getByText('Size')).toBeInTheDocument()
      expect(screen.getByText('1.2 MB')).toBeInTheDocument()
    })

    it('shows trend indicators for metrics', () => {
      const metrics = [
        { label: 'Speed', value: '10x', trend: 'up' as const },
        { label: 'Size', value: '-50%', trend: 'down' as const },
      ]

      const { container } = render(<SuccessMessage message="Success" metrics={metrics} />)

      // Trend indicators are SVG icons
      const svgs = container.querySelectorAll('svg')
      expect(svgs.length).toBeGreaterThan(2) // Default icon + trend indicators
    })

    it('renders action when provided', () => {
      const action = <button>View Details</button>

      render(<SuccessMessage message="Success" action={action} />)

      expect(screen.getByText('View Details')).toBeInTheDocument()
    })

    it('shows dismiss button when dismissible', async () => {
      const user = userEvent.setup({ delay: null })
      const onDismiss = vi.fn()

      render(
        <SuccessMessage
          message="Success"
          dismissible
          onDismiss={onDismiss}
        />
      )

      const dismissButton = screen.getByRole('button', { name: /dismiss success message/i })
      await user.click(dismissButton)

      expect(onDismiss).toHaveBeenCalled()
    })

    it('renders correctly with autoDismiss prop', () => {
      render(
        <SuccessMessage
          message="Success"
          autoDismiss
          autoDismissDelay={3000}
          onDismiss={vi.fn()}
        />
      )

      // Verify message is displayed initially
      expect(screen.getByText('Success')).toBeInTheDocument()
    })

    it('applies default variant styling', () => {
      const { container } = render(<SuccessMessage message="Success" />)

      // Default variant has specific border color
      const element = container.querySelector('[role="status"]')
      expect(element).toHaveClass('border-accessibility-success/40')
    })

    it('applies prominent variant styling', () => {
      const { container } = render(<SuccessMessage message="Success" variant="prominent" />)

      const element = container.querySelector('[role="status"]')
      expect(element).toHaveClass('border-accessibility-success')
    })

    it('applies subtle variant styling', () => {
      const { container } = render(<SuccessMessage message="Success" variant="subtle" />)

      const element = container.querySelector('[role="status"]')
      expect(element).toHaveClass('border-accessibility-success/20')
    })
  })

  describe('SuccessCelebration', () => {
    it('renders with title and animated checkmark', () => {
      render(<SuccessCelebration title="Transformation Complete!" />)

      expect(screen.getByText('Transformation Complete!')).toBeInTheDocument()
      expect(screen.getByRole('alert')).toBeInTheDocument()
    })

    it('displays message when provided', () => {
      render(
        <SuccessCelebration
          title="Complete"
          message="Your content has been successfully transformed."
        />
      )

      expect(screen.getByText('Your content has been successfully transformed.')).toBeInTheDocument()
    })

    it('renders stats when provided', () => {
      const stats = [
        { label: 'Formats generated', value: '3' },
        { label: 'Processing time', value: '2.4s' },
      ]

      render(<SuccessCelebration title="Complete" stats={stats} />)

      // Stats labels are uppercased via CSS, use case-insensitive matching
      expect(screen.getByText(/formats generated/i)).toBeInTheDocument()
      expect(screen.getByText('3')).toBeInTheDocument()
      expect(screen.getByText(/processing time/i)).toBeInTheDocument()
      expect(screen.getByText('2.4s')).toBeInTheDocument()
    })

    it('shows primary action button', () => {
      render(
        <SuccessCelebration
          title="Complete"
          primaryAction={{ label: 'Continue', onClick: vi.fn() }}
        />
      )

      expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument()
    })

    it('shows secondary action button', () => {
      render(
        <SuccessCelebration
          title="Complete"
          secondaryAction={{ label: 'View Details', onClick: vi.fn() }}
        />
      )

      expect(screen.getByRole('button', { name: 'View Details' })).toBeInTheDocument()
    })

    it('shows dismiss button when onDismiss provided', () => {
      render(
        <SuccessCelebration
          title="Complete"
          onDismiss={vi.fn()}
        />
      )

      expect(screen.getByRole('button', { name: /dismiss celebration/i })).toBeInTheDocument()
    })

    it('shows countdown when autoDismiss is enabled', () => {
      render(
        <SuccessCelebration
          title="Complete"
          autoDismiss
          autoDismissDelay={5000}
          onDismiss={vi.fn()}
        />
      )

      // Initially shows 5 seconds countdown
      expect(screen.getByText('Auto-closing in 5s')).toBeInTheDocument()
    })

    it('does not show countdown when autoDismiss is false', () => {
      render(<SuccessCelebration title="Complete" />)

      expect(screen.queryByText(/auto-closing/i)).not.toBeInTheDocument()
    })

    it('shows confetti decorations by default', () => {
      const { container } = render(<SuccessCelebration title="Complete" />)

      // Confetti decorations are decorative divs with blur
      const decorations = container.querySelectorAll('[class*="blur"]')
      expect(decorations.length).toBeGreaterThan(0)
    })

    it('hides confetti when showConfetti is false', () => {
      const { container } = render(
        <SuccessCelebration title="Complete" showConfetti={false} />
      )

      // No decorative blur elements
      const decorations = container.querySelectorAll('[class*="blur"]')
      expect(decorations.length).toBe(0)
    })

    it('renders stats with custom icons', () => {
      const stats = [
        {
          label: 'Score',
          value: '95',
          icon: <span data-testid="star-icon">⭐</span>,
        },
      ]

      render(<SuccessCelebration title="Complete" stats={stats} />)

      expect(screen.getByTestId('star-icon')).toBeInTheDocument()
      expect(screen.getByText('95')).toBeInTheDocument()
    })

    it('has correct accessibility attributes', () => {
      render(<SuccessCelebration title="Success" />)

      const alert = screen.getByRole('alert')
      expect(alert).toHaveAttribute('aria-live', 'assertive')
    })

    it('renders both primary and secondary actions together', () => {
      render(
        <SuccessCelebration
          title="Complete"
          primaryAction={{ label: 'Continue', onClick: vi.fn() }}
          secondaryAction={{ label: 'Cancel', onClick: vi.fn() }}
        />
      )

      expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    })

    it('clears timers on unmount', () => {
      vi.useFakeTimers()
      const onDismiss = vi.fn()

      const { unmount } = render(
        <SuccessCelebration
          title="Complete"
          autoDismiss
          autoDismissDelay={5000}
          onDismiss={onDismiss}
        />
      )

      // Unmount before timer completes
      unmount()

      // Advance past the dismiss time
      vi.advanceTimersByTime(6000)

      // Should not call onDismiss after unmount
      expect(onDismiss).not.toHaveBeenCalled()

      vi.useRealTimers()
    })
  })
})
