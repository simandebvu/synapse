import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@/test-utils/render'
import {
  ModelDownloadProgress,
  CompactDownloadProgress,
  DownloadStatus,
} from './ModelDownloadProgress'

// Mock child components
vi.mock('./ProgressBar', () => ({
  DetailedProgressBar: ({
    value,
    max,
    size,
    variant,
    currentLabel,
    totalLabel,
    subtitle,
    animated,
  }: {
    value: number
    max: number
    size: string
    variant: string
    currentLabel: string
    totalLabel: string
    subtitle: string
    animated: boolean
  }) => (
    <div data-testid="detailed-progress-bar">
      <div data-testid="progress-value">{value}</div>
      <div data-testid="progress-max">{max}</div>
      <div data-testid="progress-size">{size}</div>
      <div data-testid="progress-variant">{variant}</div>
      <div data-testid="progress-current-label">{currentLabel}</div>
      <div data-testid="progress-total-label">{totalLabel}</div>
      <div data-testid="progress-subtitle">{subtitle}</div>
      <div data-testid="progress-animated">{animated.toString()}</div>
    </div>
  ),
}))

vi.mock('./LoadingSpinner', () => ({
  InlineSpinner: ({ size, variant }: { size: string; variant: string }) => (
    <div data-testid="inline-spinner" data-size={size} data-variant={variant}>
      Spinner
    </div>
  ),
}))

describe('ModelDownloadProgress', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<ModelDownloadProgress loaded={1000} total={5000} />)
      expect(container).toBeInTheDocument()
    })

    it('should render DetailedProgressBar', () => {
      render(<ModelDownloadProgress loaded={1000} total={5000} />)
      expect(screen.getByTestId('detailed-progress-bar')).toBeInTheDocument()
    })

    it('should pass loaded value to progress bar', () => {
      render(<ModelDownloadProgress loaded={2500} total={5000} />)
      expect(screen.getByTestId('progress-value')).toHaveTextContent('2500')
    })

    it('should pass total value to progress bar', () => {
      render(<ModelDownloadProgress loaded={2500} total={10000} />)
      expect(screen.getByTestId('progress-max')).toHaveTextContent('10000')
    })
  })

  describe('Byte Formatting', () => {
    it('should format bytes (B)', () => {
      render(<ModelDownloadProgress loaded={500} total={1000} />)
      expect(screen.getByTestId('progress-current-label')).toHaveTextContent('500.0 B')
    })

    it('should format kilobytes (KB)', () => {
      render(<ModelDownloadProgress loaded={5120} total={10240} />)
      expect(screen.getByTestId('progress-current-label')).toHaveTextContent('5.00 KB')
      expect(screen.getByTestId('progress-total-label')).toHaveTextContent('10.0 KB')
    })

    it('should format megabytes (MB)', () => {
      render(<ModelDownloadProgress loaded={1500000} total={5000000} />)
      expect(screen.getByTestId('progress-current-label')).toHaveTextContent('1.43 MB')
      expect(screen.getByTestId('progress-total-label')).toHaveTextContent('4.77 MB')
    })

    it('should format gigabytes (GB)', () => {
      render(<ModelDownloadProgress loaded={1500000000} total={3000000000} />)
      expect(screen.getByTestId('progress-current-label')).toHaveTextContent('1.40 GB')
      expect(screen.getByTestId('progress-total-label')).toHaveTextContent('2.79 GB')
    })

    it('should handle zero bytes', () => {
      render(<ModelDownloadProgress loaded={0} total={1000} />)
      expect(screen.getByTestId('progress-current-label')).toHaveTextContent('0 B')
    })

    it('should use 2 decimal places for values < 10', () => {
      render(<ModelDownloadProgress loaded={5000} total={10000} />)
      // 5KB - should show as 4.88 KB
      const currentLabel = screen.getByTestId('progress-current-label').textContent
      expect(currentLabel).toMatch(/\d+\.\d{2} KB/)
    })

    it('should use 1 decimal place for values >= 10', () => {
      render(<ModelDownloadProgress loaded={15000000} total={20000000} />)
      // Should show as 14.3 MB (1 decimal)
      const currentLabel = screen.getByTestId('progress-current-label').textContent
      expect(currentLabel).toMatch(/\d+\.\d{1} MB/)
    })
  })

  describe('Status Message', () => {
    it('should display default status message', () => {
      render(<ModelDownloadProgress loaded={1000} total={5000} />)
      expect(screen.getByTestId('progress-subtitle')).toHaveTextContent('Downloading model...')
    })

    it('should display custom status message', () => {
      render(
        <ModelDownloadProgress loaded={1000} total={5000} status="Initializing download..." />
      )
      expect(screen.getByTestId('progress-subtitle')).toHaveTextContent('Initializing download...')
    })
  })

  describe('Size Variants', () => {
    it('should default to medium size', () => {
      render(<ModelDownloadProgress loaded={1000} total={5000} />)
      expect(screen.getByTestId('progress-size')).toHaveTextContent('md')
    })

    it('should accept small size', () => {
      render(<ModelDownloadProgress loaded={1000} total={5000} size="sm" />)
      expect(screen.getByTestId('progress-size')).toHaveTextContent('sm')
    })

    it('should accept large size', () => {
      render(<ModelDownloadProgress loaded={1000} total={5000} size="lg" />)
      expect(screen.getByTestId('progress-size')).toHaveTextContent('lg')
    })
  })

  describe('Color Variants', () => {
    it('should default to primary variant', () => {
      render(<ModelDownloadProgress loaded={1000} total={5000} />)
      expect(screen.getByTestId('progress-variant')).toHaveTextContent('primary')
    })

    it('should accept success variant', () => {
      render(<ModelDownloadProgress loaded={1000} total={5000} variant="success" />)
      expect(screen.getByTestId('progress-variant')).toHaveTextContent('success')
    })

    it('should accept warning variant', () => {
      render(<ModelDownloadProgress loaded={1000} total={5000} variant="warning" />)
      expect(screen.getByTestId('progress-variant')).toHaveTextContent('warning')
    })

    it('should accept error variant', () => {
      render(<ModelDownloadProgress loaded={1000} total={5000} variant="error" />)
      expect(screen.getByTestId('progress-variant')).toHaveTextContent('error')
    })
  })

  describe('Animation', () => {
    it('should be animated by default', () => {
      render(<ModelDownloadProgress loaded={1000} total={5000} />)
      expect(screen.getByTestId('progress-animated')).toHaveTextContent('true')
    })

    it('should accept animated=false', () => {
      render(<ModelDownloadProgress loaded={1000} total={5000} animated={false} />)
      expect(screen.getByTestId('progress-animated')).toHaveTextContent('false')
    })
  })

  describe('Custom className', () => {
    it('should accept custom className', () => {
      const { container } = render(
        <ModelDownloadProgress loaded={1000} total={5000} className="custom-progress" />
      )
      expect(container.querySelector('.custom-progress')).toBeInTheDocument()
    })

    it('should have w-full class by default', () => {
      const { container } = render(<ModelDownloadProgress loaded={1000} total={5000} />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('w-full')
    })
  })

  describe('Complete Progress', () => {
    it('should handle 100% completion', () => {
      render(<ModelDownloadProgress loaded={5000} total={5000} variant="success" />)
      expect(screen.getByTestId('progress-value')).toHaveTextContent('5000')
      expect(screen.getByTestId('progress-max')).toHaveTextContent('5000')
      expect(screen.getByTestId('progress-variant')).toHaveTextContent('success')
    })

    it('should handle partial progress', () => {
      render(<ModelDownloadProgress loaded={2500} total={5000} />)
      expect(screen.getByTestId('progress-value')).toHaveTextContent('2500')
      expect(screen.getByTestId('progress-max')).toHaveTextContent('5000')
    })
  })
})

describe('CompactDownloadProgress', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<CompactDownloadProgress loaded={1000} total={5000} />)
      expect(container).toBeInTheDocument()
    })

    it('should display percentage', () => {
      render(<CompactDownloadProgress loaded={2500} total={5000} />)
      expect(screen.getByText(/50%/)).toBeInTheDocument()
    })

    it('should display download message', () => {
      render(<CompactDownloadProgress loaded={1000} total={5000} />)
      expect(screen.getByText(/Downloading model\.\.\./)).toBeInTheDocument()
    })

    it('should show spinner by default', () => {
      render(<CompactDownloadProgress loaded={1000} total={5000} />)
      expect(screen.getByTestId('inline-spinner')).toBeInTheDocument()
    })

    it('should not show spinner when showSpinner=false', () => {
      render(<CompactDownloadProgress loaded={1000} total={5000} showSpinner={false} />)
      expect(screen.queryByTestId('inline-spinner')).not.toBeInTheDocument()
    })
  })

  describe('Percentage Calculation', () => {
    it('should calculate percentage correctly', () => {
      render(<CompactDownloadProgress loaded={2500} total={10000} />)
      expect(screen.getByText(/25%/)).toBeInTheDocument()
    })

    it('should round percentage to nearest integer', () => {
      render(<CompactDownloadProgress loaded={3333} total={10000} />)
      expect(screen.getByText(/33%/)).toBeInTheDocument()
    })

    it('should handle 0% progress', () => {
      render(<CompactDownloadProgress loaded={0} total={5000} />)
      expect(screen.getByText(/0%/)).toBeInTheDocument()
    })

    it('should handle 100% progress', () => {
      render(<CompactDownloadProgress loaded={5000} total={5000} />)
      expect(screen.getByText(/100%/)).toBeInTheDocument()
    })

    it('should cap percentage at 100%', () => {
      render(<CompactDownloadProgress loaded={6000} total={5000} />)
      expect(screen.getByText(/100%/)).toBeInTheDocument()
    })

    it('should handle zero total gracefully', () => {
      render(<CompactDownloadProgress loaded={0} total={0} />)
      expect(screen.getByText(/0%/)).toBeInTheDocument()
    })

    it('should floor negative percentages to 0', () => {
      render(<CompactDownloadProgress loaded={-100} total={5000} />)
      expect(screen.getByText(/0%/)).toBeInTheDocument()
    })
  })

  describe('Spinner Props', () => {
    it('should pass small size to spinner', () => {
      render(<CompactDownloadProgress loaded={1000} total={5000} />)
      const spinner = screen.getByTestId('inline-spinner')
      expect(spinner).toHaveAttribute('data-size', 'sm')
    })

    it('should pass primary variant to spinner', () => {
      render(<CompactDownloadProgress loaded={1000} total={5000} />)
      const spinner = screen.getByTestId('inline-spinner')
      expect(spinner).toHaveAttribute('data-variant', 'primary')
    })
  })

  describe('Custom className', () => {
    it('should accept custom className', () => {
      const { container } = render(
        <CompactDownloadProgress loaded={1000} total={5000} className="custom-compact" />
      )
      expect(container.querySelector('.custom-compact')).toBeInTheDocument()
    })

    it('should have default flex layout classes', () => {
      const { container } = render(<CompactDownloadProgress loaded={1000} total={5000} />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('flex', 'items-center', 'gap-2')
    })
  })
})

describe('DownloadStatus Constants', () => {
  it('should have CHECKING status', () => {
    expect(DownloadStatus.CHECKING).toBe('Checking model availability...')
  })

  it('should have DOWNLOADING status', () => {
    expect(DownloadStatus.DOWNLOADING).toBe('Downloading model...')
  })

  it('should have INITIALIZING status', () => {
    expect(DownloadStatus.INITIALIZING).toBe('Download complete, initializing...')
  })

  it('should have READY status', () => {
    expect(DownloadStatus.READY).toBe('Model ready')
  })

  it('should have FAILED status', () => {
    expect(DownloadStatus.FAILED).toBe('Download failed')
  })
})

describe('Integration Tests', () => {
  it('should work with DownloadStatus constants', () => {
    render(
      <ModelDownloadProgress
        loaded={1000}
        total={5000}
        status={DownloadStatus.INITIALIZING}
      />
    )
    expect(screen.getByTestId('progress-subtitle')).toHaveTextContent(
      'Download complete, initializing...'
    )
  })

  it('should display all props together', () => {
    render(
      <ModelDownloadProgress
        loaded={3500000}
        total={10000000}
        status="Processing model..."
        size="lg"
        variant="warning"
        animated={true}
        className="my-progress"
      />
    )

    expect(screen.getByTestId('progress-value')).toHaveTextContent('3500000')
    expect(screen.getByTestId('progress-max')).toHaveTextContent('10000000')
    expect(screen.getByTestId('progress-subtitle')).toHaveTextContent('Processing model...')
    expect(screen.getByTestId('progress-size')).toHaveTextContent('lg')
    expect(screen.getByTestId('progress-variant')).toHaveTextContent('warning')
    expect(screen.getByTestId('progress-animated')).toHaveTextContent('true')
  })
})
