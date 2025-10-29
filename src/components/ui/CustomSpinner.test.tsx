import { describe, it, expect } from 'vitest'
import { render, screen } from '@/test-utils/render'
import { CustomSpinner } from './CustomSpinner'

describe('CustomSpinner', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<CustomSpinner />)
      expect(container).toBeInTheDocument()
    })

    it('should render with role status', () => {
      render(<CustomSpinner />)
      expect(screen.getByRole('status')).toBeInTheDocument()
    })

    it('should have screen reader text', () => {
      render(<CustomSpinner />)
      expect(screen.getByText('Loading')).toBeInTheDocument()
    })
  })

  describe('Size Variants', () => {
    it('should apply small size classes', () => {
      const { container } = render(<CustomSpinner size="sm" />)
      const spinner = container.querySelector('.h-6')
      expect(spinner).toBeInTheDocument()
      expect(spinner).toHaveClass('w-6', 'border-2')
    })

    it('should apply medium size classes (default)', () => {
      const { container } = render(<CustomSpinner size="md" />)
      const spinner = container.querySelector('.h-10')
      expect(spinner).toBeInTheDocument()
      expect(spinner).toHaveClass('w-10')
    })

    it('should apply large size classes', () => {
      const { container } = render(<CustomSpinner size="lg" />)
      const spinner = container.querySelector('.h-14')
      expect(spinner).toBeInTheDocument()
      expect(spinner).toHaveClass('w-14', 'border-4')
    })

    it('should default to medium size when not specified', () => {
      const { container } = render(<CustomSpinner />)
      const spinner = container.querySelector('.h-10')
      expect(spinner).toBeInTheDocument()
    })
  })

  describe('Tone Variants', () => {
    it('should apply synapse tone classes (default)', () => {
      const { container } = render(<CustomSpinner tone="synapse" />)
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toHaveClass('border-synapse-200', 'border-t-synapse-500')
    })

    it('should apply neutral tone classes', () => {
      const { container } = render(<CustomSpinner tone="neutral" />)
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toHaveClass('border-neutral-200', 'border-t-neutral-500')
    })

    it('should apply success tone classes', () => {
      const { container } = render(<CustomSpinner tone="success" />)
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toHaveClass('border-t-accessibility-success')
    })

    it('should default to synapse tone when not specified', () => {
      const { container } = render(<CustomSpinner />)
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toHaveClass('border-synapse-200')
    })
  })

  describe('Custom Props', () => {
    it('should accept and apply custom className', () => {
      render(<CustomSpinner className="custom-class" />)
      const status = screen.getByRole('status')
      expect(status).toHaveClass('custom-class')
    })

    it('should merge custom className with default classes', () => {
      render(<CustomSpinner className="custom-spinner" />)
      const status = screen.getByRole('status')
      expect(status).toHaveClass('custom-spinner')
      expect(status).toHaveClass('relative', 'inline-flex')
    })

    it('should accept other HTML div attributes', () => {
      render(<CustomSpinner data-testid="custom-spinner" aria-label="Loading content" />)
      const spinner = screen.getByTestId('custom-spinner')
      expect(spinner).toBeInTheDocument()
      expect(spinner).toHaveAttribute('aria-label', 'Loading content')
    })
  })

  describe('Animation Classes', () => {
    it('should have spinning animation', () => {
      const { container } = render(<CustomSpinner />)
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toBeInTheDocument()
    })

    it('should have pulse animation on background', () => {
      const { container } = render(<CustomSpinner />)
      const pulseElement = container.querySelector('.animate-pulse-slow')
      expect(pulseElement).toBeInTheDocument()
      expect(pulseElement).toHaveAttribute('aria-hidden', 'true')
    })

    it('should have rounded-full class', () => {
      const { container } = render(<CustomSpinner />)
      const spinner = container.querySelector('.rounded-full')
      expect(spinner).toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    it('should have role="status" for screen readers', () => {
      render(<CustomSpinner />)
      expect(screen.getByRole('status')).toBeInTheDocument()
    })

    it('should have visually hidden loading text', () => {
      const { container } = render(<CustomSpinner />)
      const srOnly = container.querySelector('.sr-only')
      expect(srOnly).toHaveTextContent('Loading')
    })

    it('should hide decorative pulse element from screen readers', () => {
      const { container } = render(<CustomSpinner />)
      const decorative = container.querySelector('[aria-hidden="true"]')
      expect(decorative).toBeInTheDocument()
    })
  })

  describe('Composition of Size and Tone', () => {
    it('should combine small size with neutral tone', () => {
      const { container } = render(<CustomSpinner size="sm" tone="neutral" />)
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toHaveClass('h-6', 'w-6', 'border-neutral-200')
    })

    it('should combine large size with success tone', () => {
      const { container } = render(<CustomSpinner size="lg" tone="success" />)
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toHaveClass('h-14', 'w-14', 'border-t-accessibility-success')
    })

    it('should combine medium size with synapse tone and custom class', () => {
      render(<CustomSpinner size="md" tone="synapse" className="my-custom" />)
      const status = screen.getByRole('status')
      expect(status).toHaveClass('my-custom')

      const { container } = render(<CustomSpinner size="md" tone="synapse" />)
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toHaveClass('h-10', 'border-synapse-200')
    })
  })

  describe('Structure', () => {
    it('should have correct DOM structure', () => {
      const { container } = render(<CustomSpinner />)
      const status = screen.getByRole('status')

      // Should have relative positioning
      expect(status).toHaveClass('relative')

      // Should contain spinner div
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toBeInTheDocument()

      // Should contain pulse background
      const pulse = container.querySelector('.animate-pulse-slow')
      expect(pulse).toBeInTheDocument()
    })

    it('should position pulse element absolutely', () => {
      const { container } = render(<CustomSpinner />)
      const pulse = container.querySelector('.animate-pulse-slow')
      expect(pulse).toHaveClass('absolute', 'inset-0')
    })
  })
})
