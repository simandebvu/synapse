import { describe, it, expect } from 'vitest'
import { render, screen } from '@/test-utils/render'
import {
  LoadingSpinner,
  InlineSpinner,
  LoadingOverlay,
  PulsingDot,
} from './LoadingSpinner'

describe('LoadingSpinner', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<LoadingSpinner />)
      expect(container).toBeInTheDocument()
    })

    it('should have status role for accessibility', () => {
      render(<LoadingSpinner />)
      expect(screen.getByRole('status')).toBeInTheDocument()
    })

    it('should have loading aria-label', () => {
      render(<LoadingSpinner />)
      const spinner = screen.getByRole('status')
      expect(spinner).toHaveAttribute('aria-label', 'Loading')
    })
  })

  describe('Size Variants', () => {
    it('should apply small size classes', () => {
      const { container } = render(<LoadingSpinner size="sm" />)
      const spinner = container.querySelector('.h-4')
      expect(spinner).toBeInTheDocument()
      expect(spinner).toHaveClass('w-4', 'border-2')
    })

    it('should apply medium size classes (default)', () => {
      const { container } = render(<LoadingSpinner />)
      const spinner = container.querySelector('.h-6')
      expect(spinner).toBeInTheDocument()
      expect(spinner).toHaveClass('w-6', 'border-2')
    })

    it('should apply large size classes', () => {
      const { container } = render(<LoadingSpinner size="lg" />)
      const spinner = container.querySelector('.h-8')
      expect(spinner).toBeInTheDocument()
      expect(spinner).toHaveClass('w-8', 'border-3')
    })

    it('should apply xl size classes', () => {
      const { container } = render(<LoadingSpinner size="xl" />)
      const spinner = container.querySelector('.h-12')
      expect(spinner).toBeInTheDocument()
      expect(spinner).toHaveClass('w-12', 'border-4')
    })
  })

  describe('Variant Colors', () => {
    it('should apply primary variant classes (default)', () => {
      const { container } = render(<LoadingSpinner />)
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toHaveClass('border-primary-200', 'border-t-primary-600')
    })

    it('should apply neutral variant classes', () => {
      const { container } = render(<LoadingSpinner variant="neutral" />)
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toHaveClass('border-neutral-200', 'border-t-neutral-600')
    })

    it('should apply white variant classes', () => {
      const { container } = render(<LoadingSpinner variant="white" />)
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toHaveClass('border-white/20', 'border-t-white')
    })
  })

  describe('Label Display', () => {
    it('should not render label when not provided', () => {
      const { container } = render(<LoadingSpinner />)
      expect(container.querySelector('p')).not.toBeInTheDocument()
    })

    it('should render label when provided', () => {
      render(<LoadingSpinner label="Loading content..." />)
      expect(screen.getByText('Loading content...')).toBeInTheDocument()
    })

    it('should have polite aria-live for label', () => {
      render(<LoadingSpinner label="Processing" />)
      const label = screen.getByText('Processing')
      expect(label).toHaveAttribute('aria-live', 'polite')
    })

    it('should apply correct text size for small spinner', () => {
      render(<LoadingSpinner size="sm" label="Loading" />)
      const label = screen.getByText('Loading')
      expect(label).toHaveClass('text-xs')
    })

    it('should apply correct text size for medium spinner', () => {
      render(<LoadingSpinner size="md" label="Loading" />)
      const label = screen.getByText('Loading')
      expect(label).toHaveClass('text-sm')
    })

    it('should apply correct text size for large spinner', () => {
      render(<LoadingSpinner size="lg" label="Loading" />)
      const label = screen.getByText('Loading')
      expect(label).toHaveClass('text-base')
    })

    it('should apply correct text size for xl spinner', () => {
      render(<LoadingSpinner size="xl" label="Loading" />)
      const label = screen.getByText('Loading')
      expect(label).toHaveClass('text-lg')
    })
  })

  describe('Layout Modes', () => {
    it('should use default flex layout', () => {
      const { container } = render(<LoadingSpinner />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('flex', 'flex-col', 'items-center')
    })

    it('should center spinner when center prop is true', () => {
      const { container } = render(<LoadingSpinner center />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('flex', 'min-h-[200px]', 'items-center', 'justify-center')
    })

    it('should use inline layout when inline prop is true', () => {
      const { container } = render(<LoadingSpinner inline />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper.tagName).toBe('SPAN')
      expect(wrapper).toHaveClass('inline-flex', 'items-center', 'gap-2')
    })
  })

  describe('Animation', () => {
    it('should have spin animation', () => {
      const { container } = render(<LoadingSpinner />)
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toBeInTheDocument()
    })

    it('should be rounded-full', () => {
      const { container } = render(<LoadingSpinner />)
      const spinner = container.querySelector('.rounded-full')
      expect(spinner).toBeInTheDocument()
    })
  })
})

describe('InlineSpinner', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<InlineSpinner />)
      expect(container).toBeInTheDocument()
    })

    it('should have status role', () => {
      render(<InlineSpinner />)
      expect(screen.getByRole('status')).toBeInTheDocument()
    })

    it('should be wrapped in inline-block span', () => {
      const { container } = render(<InlineSpinner />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper.tagName).toBe('SPAN')
      expect(wrapper).toHaveClass('inline-block')
    })
  })

  describe('Size and Variant', () => {
    it('should default to small size', () => {
      const { container } = render(<InlineSpinner />)
      const spinner = container.querySelector('.h-4')
      expect(spinner).toBeInTheDocument()
    })

    it('should accept different sizes', () => {
      const { container } = render(<InlineSpinner size="md" />)
      const spinner = container.querySelector('.h-6')
      expect(spinner).toBeInTheDocument()
    })

    it('should accept different variants', () => {
      const { container } = render(<InlineSpinner variant="neutral" />)
      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toHaveClass('border-neutral-200')
    })
  })
})

describe('LoadingOverlay', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<LoadingOverlay />)
      expect(container).toBeInTheDocument()
    })

    it('should be fixed and cover full screen', () => {
      const { container } = render(<LoadingOverlay />)
      const overlay = container.firstChild as HTMLElement
      expect(overlay).toHaveClass('fixed', 'inset-0', 'z-50')
    })

    it('should center content', () => {
      const { container } = render(<LoadingOverlay />)
      const overlay = container.firstChild as HTMLElement
      expect(overlay).toHaveClass('flex', 'items-center', 'justify-center')
    })

    it('should have white modal box', () => {
      const { container } = render(<LoadingOverlay />)
      const modal = container.querySelector('.rounded-lg.bg-white')
      expect(modal).toBeInTheDocument()
      expect(modal).toHaveClass('p-8', 'shadow-lg')
    })
  })

  describe('Background Variants', () => {
    it('should have semi-opaque white background by default', () => {
      const { container } = render(<LoadingOverlay />)
      const overlay = container.firstChild as HTMLElement
      expect(overlay).toHaveClass('bg-white/90')
    })

    it('should have transparent black background when transparent prop is true', () => {
      const { container } = render(<LoadingOverlay transparent />)
      const overlay = container.firstChild as HTMLElement
      expect(overlay).toHaveClass('bg-black/20')
    })
  })

  describe('Label Prop', () => {
    it('should render with label', () => {
      render(<LoadingOverlay label="Processing..." />)
      expect(screen.getByText('Processing...')).toBeInTheDocument()
    })

    it('should render without label', () => {
      const { container } = render(<LoadingOverlay />)
      expect(container.querySelector('p')).not.toBeInTheDocument()
    })
  })

  describe('Spinner Integration', () => {
    it('should render xl spinner', () => {
      const { container } = render(<LoadingOverlay />)
      const spinner = container.querySelector('.h-12')
      expect(spinner).toBeInTheDocument()
    })
  })
})

describe('PulsingDot', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<PulsingDot />)
      expect(container).toBeInTheDocument()
    })

    it('should render three dots', () => {
      const { container } = render(<PulsingDot />)
      const dots = container.querySelectorAll('.animate-pulse')
      expect(dots).toHaveLength(3)
    })

    it('should wrap dots in inline-flex span', () => {
      const { container } = render(<PulsingDot />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper.tagName).toBe('SPAN')
      expect(wrapper).toHaveClass('inline-flex', 'items-center', 'gap-1')
    })
  })

  describe('Dot Styling', () => {
    it('should have small circular dots', () => {
      const { container } = render(<PulsingDot />)
      const dots = container.querySelectorAll('.h-1\\.5.w-1\\.5.rounded-full')
      expect(dots).toHaveLength(3)
    })

    it('should use primary color by default', () => {
      const { container } = render(<PulsingDot />)
      const dots = container.querySelectorAll('.bg-primary-600')
      expect(dots).toHaveLength(3)
    })

    it('should use neutral color when variant is neutral', () => {
      const { container } = render(<PulsingDot variant="neutral" />)
      const dots = container.querySelectorAll('.bg-neutral-600')
      expect(dots).toHaveLength(3)
    })
  })

  describe('Animation', () => {
    it('should have pulse animation on all dots', () => {
      const { container } = render(<PulsingDot />)
      const dots = container.querySelectorAll('.animate-pulse')
      expect(dots).toHaveLength(3)
    })
  })
})

describe('Accessibility', () => {
  it('LoadingSpinner should be accessible to screen readers', () => {
    render(<LoadingSpinner label="Loading data" />)
    const spinner = screen.getByRole('status')
    expect(spinner).toHaveAttribute('aria-label', 'Loading')
    const label = screen.getByText('Loading data')
    expect(label).toHaveAttribute('aria-live', 'polite')
  })

  it('InlineSpinner should be accessible', () => {
    render(<InlineSpinner />)
    const spinner = screen.getByRole('status')
    expect(spinner).toHaveAttribute('aria-label', 'Loading')
  })

  it('LoadingOverlay should contain accessible spinner', () => {
    render(<LoadingOverlay label="Please wait" />)
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.getByText('Please wait')).toBeInTheDocument()
  })
})
