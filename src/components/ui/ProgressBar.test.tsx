import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@/test-utils/render'
import {
  ProgressBar,
  DetailedProgressBar,
  StepProgress,
  CircularProgress,
} from './ProgressBar'

// Mock framer-motion to avoid animation issues in tests
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, className, ...props }: React.ComponentPropsWithoutRef<'div'>) => (
      <div className={className} {...props}>
        {children}
      </div>
    ),
  },
}))

describe('ProgressBar', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<ProgressBar value={50} />)
      expect(container).toBeInTheDocument()
    })

    it('should have progressbar role', () => {
      render(<ProgressBar value={50} />)
      expect(screen.getByRole('progressbar')).toBeInTheDocument()
    })

    it('should have correct aria attributes', () => {
      render(<ProgressBar value={30} max={100} />)
      const progressbar = screen.getByRole('progressbar')
      expect(progressbar).toHaveAttribute('aria-valuenow', '30')
      expect(progressbar).toHaveAttribute('aria-valuemin', '0')
      expect(progressbar).toHaveAttribute('aria-valuemax', '100')
    })
  })

  describe('Percentage Calculation', () => {
    it('should calculate percentage correctly', () => {
      render(<ProgressBar value={50} max={100} showLabel />)
      expect(screen.getAllByText('50%')).toHaveLength(2)
    })

    it('should handle custom max value', () => {
      render(<ProgressBar value={25} max={50} showLabel />)
      expect(screen.getAllByText('50%')).toHaveLength(2)
    })

    it('should cap percentage at 100%', () => {
      render(<ProgressBar value={150} max={100} showLabel />)
      expect(screen.getAllByText('100%')).toHaveLength(2)
    })

    it('should floor negative percentages to 0', () => {
      render(<ProgressBar value={-10} max={100} showLabel />)
      expect(screen.getAllByText('0%')).toHaveLength(2)
    })
  })

  describe('Size Variants', () => {
    it('should apply small size class', () => {
      const { container } = render(<ProgressBar value={50} size="sm" />)
      const track = container.querySelector('.h-1')
      expect(track).toBeInTheDocument()
    })

    it('should apply medium size class (default)', () => {
      const { container } = render(<ProgressBar value={50} />)
      const track = container.querySelector('.h-2')
      expect(track).toBeInTheDocument()
    })

    it('should apply large size class', () => {
      const { container } = render(<ProgressBar value={50} size="lg" />)
      const track = container.querySelector('.h-3')
      expect(track).toBeInTheDocument()
    })
  })

  describe('Color Variants', () => {
    it('should apply primary variant (default)', () => {
      const { container } = render(<ProgressBar value={50} />)
      const fill = container.querySelector('.bg-synapse-600')
      expect(fill).toBeInTheDocument()
    })

    it('should apply success variant', () => {
      const { container } = render(<ProgressBar value={50} variant="success" />)
      const fill = container.querySelector('.bg-accessibility-success')
      expect(fill).toBeInTheDocument()
    })

    it('should apply warning variant', () => {
      const { container } = render(<ProgressBar value={50} variant="warning" />)
      const fill = container.querySelector('.bg-accessibility-warning')
      expect(fill).toBeInTheDocument()
    })

    it('should apply error variant', () => {
      const { container} = render(<ProgressBar value={50} variant="error" />)
      const fill = container.querySelector('.bg-accessibility-error')
      expect(fill).toBeInTheDocument()
    })
  })

  describe('Label Display', () => {
    it('should not show label by default', () => {
      const { container } = render(<ProgressBar value={50} />)
      expect(container.querySelector('.text-sm.font-medium')).not.toBeInTheDocument()
    })

    it('should show percentage label when showLabel is true', () => {
      render(<ProgressBar value={50} showLabel />)
      expect(screen.getAllByText('50%')).toHaveLength(2)
    })

    it('should show custom label', () => {
      render(<ProgressBar value={50} showLabel label="Loading files" />)
      expect(screen.getByText('Loading files')).toBeInTheDocument()
    })

    it('should display both custom label and percentage', () => {
      render(<ProgressBar value={75} showLabel label="Processing" />)
      expect(screen.getByText('Processing')).toBeInTheDocument()
      expect(screen.getByText('75%')).toBeInTheDocument()
    })
  })

  describe('Animation', () => {
    it('should not have animation class by default', () => {
      const { container } = render(<ProgressBar value={50} />)
      const fill = container.querySelector('.progress-bar-fill')
      expect(fill).not.toHaveClass('progress-bar-fill--animated')
    })

    it('should have animation class when animated prop is true', () => {
      const { container } = render(<ProgressBar value={50} animated />)
      const fill = container.querySelector('.progress-bar-fill')
      expect(fill).toHaveClass('progress-bar-fill--animated')
    })
  })

  describe('Custom className', () => {
    it('should accept custom className', () => {
      const { container } = render(<ProgressBar value={50} className="custom-progress" />)
      expect(container.querySelector('.custom-progress')).toBeInTheDocument()
    })
  })
})

describe('DetailedProgressBar', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<DetailedProgressBar value={50} />)
      expect(container).toBeInTheDocument()
    })

    it('should have progressbar role', () => {
      render(<DetailedProgressBar value={50} />)
      expect(screen.getByRole('progressbar')).toBeInTheDocument()
    })
  })

  describe('Labels Display', () => {
    it('should display current label', () => {
      render(<DetailedProgressBar value={50} currentLabel="1.5 MB" />)
      expect(screen.getByText('1.5 MB')).toBeInTheDocument()
    })

    it('should display total label', () => {
      render(<DetailedProgressBar value={50} totalLabel="3.0 MB" />)
      expect(screen.getByText('3.0 MB')).toBeInTheDocument()
    })

    it('should display separator between labels', () => {
      render(<DetailedProgressBar value={50} currentLabel="1 MB" totalLabel="2 MB" />)
      expect(screen.getByText('/')).toBeInTheDocument()
    })

    it('should not show separator with only current label', () => {
      render(<DetailedProgressBar value={50} currentLabel="1 MB" />)
      expect(screen.queryByText('/')).not.toBeInTheDocument()
    })

    it('should not show separator with only total label', () => {
      render(<DetailedProgressBar value={50} totalLabel="2 MB" />)
      expect(screen.queryByText('/')).not.toBeInTheDocument()
    })

    it('should display subtitle', () => {
      render(<DetailedProgressBar value={50} subtitle="Downloading model..." />)
      expect(screen.getByText('Downloading model...')).toBeInTheDocument()
    })
  })

  describe('Percentage Display', () => {
    it('should display rounded percentage', () => {
      render(<DetailedProgressBar value={33} max={100} />)
      expect(screen.getByText('33%')).toBeInTheDocument()
    })

    it('should display 100% for completed progress', () => {
      render(<DetailedProgressBar value={100} max={100} />)
      expect(screen.getByText('100%')).toBeInTheDocument()
    })
  })

  describe('Layout', () => {
    it('should have proper layout structure', () => {
      const { container } = render(
        <DetailedProgressBar
          value={50}
          subtitle="Loading"
          currentLabel="50 MB"
          totalLabel="100 MB"
        />
      )
      expect(container.querySelector('.flex.items-start.justify-between')).toBeInTheDocument()
    })
  })
})

describe('StepProgress', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<StepProgress currentStep={0} totalSteps={3} />)
      expect(container).toBeInTheDocument()
    })

    it('should render correct number of steps', () => {
      const { container } = render(<StepProgress currentStep={0} totalSteps={4} />)
      const dots = container.querySelectorAll('.rounded-full')
      expect(dots.length).toBeGreaterThanOrEqual(4)
    })
  })

  describe('Step States', () => {
    it('should mark completed steps with primary color', () => {
      const { container } = render(<StepProgress currentStep={2} totalSteps={5} />)
      const completedDots = container.querySelectorAll('.bg-primary-600')
      expect(completedDots.length).toBeGreaterThanOrEqual(3) // steps 0, 1, 2
    })

    it('should mark incomplete steps differently', () => {
      const { container } = render(<StepProgress currentStep={1} totalSteps={4} />)
      const incompleteDots = container.querySelectorAll('.border-2.border-neutral-300')
      expect(incompleteDots.length).toBeGreaterThanOrEqual(2) // steps 2, 3
    })
  })

  describe('Step Labels', () => {
    it('should render step labels when provided', () => {
      const steps = ['Start', 'Process', 'Complete']
      render(<StepProgress currentStep={1} totalSteps={3} steps={steps} />)
      expect(screen.getByText('Start')).toBeInTheDocument()
      expect(screen.getByText('Process')).toBeInTheDocument()
      expect(screen.getByText('Complete')).toBeInTheDocument()
    })

    it('should not render labels when not provided', () => {
      const { container } = render(<StepProgress currentStep={0} totalSteps={3} />)
      expect(container.querySelector('span.text-center')).not.toBeInTheDocument()
    })

    it('should highlight current and past step labels', () => {
      const steps = ['One', 'Two', 'Three']
      const { container } = render(<StepProgress currentStep={1} totalSteps={3} steps={steps} />)
      const highlighted = container.querySelectorAll('.text-primary-600')
      expect(highlighted.length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('Size Variants', () => {
    it('should apply small size classes', () => {
      const { container } = render(<StepProgress currentStep={0} totalSteps={3} size="sm" />)
      const dots = container.querySelectorAll('.h-2.w-2')
      expect(dots).toHaveLength(3)
    })

    it('should apply medium size classes (default)', () => {
      const { container } = render(<StepProgress currentStep={0} totalSteps={3} />)
      const dots = container.querySelectorAll('.h-3.w-3')
      expect(dots).toHaveLength(3)
    })

    it('should apply large size classes', () => {
      const { container } = render(<StepProgress currentStep={0} totalSteps={3} size="lg" />)
      const dots = container.querySelectorAll('.h-4.w-4')
      expect(dots).toHaveLength(3)
    })
  })

  describe('Connecting Lines', () => {
    it('should render connecting lines between steps', () => {
      const { container } = render(<StepProgress currentStep={0} totalSteps={3} />)
      const lines = container.querySelectorAll('.h-0\\.5.flex-1')
      expect(lines).toHaveLength(2) // n-1 lines for n steps
    })
  })
})

describe('CircularProgress', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<CircularProgress value={50} />)
      expect(container).toBeInTheDocument()
    })

    it('should render SVG element', () => {
      const { container } = render(<CircularProgress value={50} />)
      const svg = container.querySelector('svg')
      expect(svg).toBeInTheDocument()
    })

    it('should render two circles (track and fill)', () => {
      const { container } = render(<CircularProgress value={50} />)
      const circles = container.querySelectorAll('circle')
      expect(circles).toHaveLength(2)
    })
  })

  describe('Size Configuration', () => {
    it('should use default size of 48px', () => {
      const { container } = render(<CircularProgress value={50} />)
      const svg = container.querySelector('svg')
      expect(svg).toHaveAttribute('width', '48')
      expect(svg).toHaveAttribute('height', '48')
    })

    it('should accept custom size', () => {
      const { container } = render(<CircularProgress value={50} size={64} />)
      const svg = container.querySelector('svg')
      expect(svg).toHaveAttribute('width', '64')
      expect(svg).toHaveAttribute('height', '64')
    })
  })

  describe('Percentage Display', () => {
    it('should show percentage label by default', () => {
      render(<CircularProgress value={75} />)
      expect(screen.getByText('75%')).toBeInTheDocument()
    })

    it('should not show label when showLabel is false', () => {
      render(<CircularProgress value={75} showLabel={false} />)
      expect(screen.queryByText('75%')).not.toBeInTheDocument()
    })

    it('should show custom label', () => {
      render(<CircularProgress value={50} label="1/2" />)
      expect(screen.getByText('1/2')).toBeInTheDocument()
    })

    it('should cap percentage at 100', () => {
      render(<CircularProgress value={150} />)
      expect(screen.getByText('100%')).toBeInTheDocument()
    })

    it('should floor negative values to 0', () => {
      render(<CircularProgress value={-10} />)
      expect(screen.getByText('0%')).toBeInTheDocument()
    })
  })

  describe('Color Variants', () => {
    it('should apply primary variant (default)', () => {
      const { container } = render(<CircularProgress value={50} />)
      const fill = container.querySelectorAll('.text-primary-600')
      expect(fill.length).toBeGreaterThan(0)
    })

    it('should apply success variant', () => {
      const { container } = render(<CircularProgress value={50} variant="success" />)
      const fill = container.querySelectorAll('.text-green-600')
      expect(fill.length).toBeGreaterThan(0)
    })

    it('should apply warning variant', () => {
      const { container } = render(<CircularProgress value={50} variant="warning" />)
      const fill = container.querySelectorAll('.text-yellow-600')
      expect(fill.length).toBeGreaterThan(0)
    })

    it('should apply error variant', () => {
      const { container } = render(<CircularProgress value={50} variant="error" />)
      const fill = container.querySelectorAll('.text-red-600')
      expect(fill.length).toBeGreaterThan(0)
    })
  })

  describe('SVG Properties', () => {
    it('should rotate SVG for correct starting position', () => {
      const { container } = render(<CircularProgress value={50} />)
      const svg = container.querySelector('svg')
      expect(svg).toHaveClass('rotate-[-90deg]')
    })

    it('should have proper circle attributes', () => {
      const { container } = render(<CircularProgress value={50} size={48} strokeWidth={4} />)
      const circles = container.querySelectorAll('circle')

      circles.forEach((circle) => {
        expect(circle).toHaveAttribute('r')
        expect(circle).toHaveAttribute('cx', '24')
        expect(circle).toHaveAttribute('cy', '24')
        expect(circle).toHaveAttribute('stroke-width', '4')
      })
    })
  })

  describe('Label Positioning', () => {
    it('should center label absolutely', () => {
      const { container } = render(<CircularProgress value={50} />)
      const label = container.querySelector('.absolute.text-center')
      expect(label).toBeInTheDocument()
    })
  })
})

describe('Accessibility', () => {
  it('ProgressBar should have proper ARIA attributes', () => {
    render(<ProgressBar value={60} max={100} label="Download progress" />)
    const progressbar = screen.getByRole('progressbar')
    expect(progressbar).toHaveAttribute('aria-valuenow', '60')
    expect(progressbar).toHaveAttribute('aria-valuemin', '0')
    expect(progressbar).toHaveAttribute('aria-valuemax', '100')
    expect(progressbar).toHaveAttribute('aria-label', 'Download progress')
  })

  it('DetailedProgressBar should have proper ARIA attributes', () => {
    render(<DetailedProgressBar value={50} max={100} />)
    const progressbar = screen.getByRole('progressbar')
    expect(progressbar).toHaveAttribute('aria-valuenow', '50')
    expect(progressbar).toHaveAttribute('aria-valuemin', '0')
    expect(progressbar).toHaveAttribute('aria-valuemax', '100')
  })
})
