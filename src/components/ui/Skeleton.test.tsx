import { describe, it, expect } from 'vitest'
import { render, screen } from '@/test-utils/render'
import {
  Skeleton,
  SkeletonText,
  SkeletonCard,
  SkeletonMessage,
  SkeletonListItem,
  SkeletonTable,
  SkeletonForm,
  SkeletonDiagnostics,
} from './Skeleton'

describe('Skeleton', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<Skeleton />)
      expect(container).toBeInTheDocument()
    })

    it('should have status role for accessibility', () => {
      render(<Skeleton />)
      expect(screen.getByRole('status')).toBeInTheDocument()
    })

    it('should have loading aria-label', () => {
      render(<Skeleton />)
      const skeleton = screen.getByRole('status')
      expect(skeleton).toHaveAttribute('aria-label', 'Loading')
    })
  })

  describe('Dimensions', () => {
    it('should default to 100% width', () => {
      const { container } = render(<Skeleton />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton.style.width).toBe('100%')
    })

    it('should default to 1rem height', () => {
      const { container } = render(<Skeleton />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton.style.height).toBe('1rem')
    })

    it('should accept string width', () => {
      const { container } = render(<Skeleton width="50%" />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton.style.width).toBe('50%')
    })

    it('should accept number width (converted to px)', () => {
      const { container } = render(<Skeleton width={200} />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton.style.width).toBe('200px')
    })

    it('should accept string height', () => {
      const { container } = render(<Skeleton height="2rem" />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton.style.height).toBe('2rem')
    })

    it('should accept number height (converted to px)', () => {
      const { container } = render(<Skeleton height={100} />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton.style.height).toBe('100px')
    })
  })

  describe('Border Radius Variants', () => {
    it('should default to md rounded', () => {
      const { container } = render(<Skeleton />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton).toHaveClass('rounded-md')
    })

    it('should apply no rounding', () => {
      const { container } = render(<Skeleton rounded="none" />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton).toHaveClass('rounded-none')
    })

    it('should apply sm rounding', () => {
      const { container } = render(<Skeleton rounded="sm" />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton).toHaveClass('rounded-sm')
    })

    it('should apply lg rounding', () => {
      const { container } = render(<Skeleton rounded="lg" />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton).toHaveClass('rounded-lg')
    })

    it('should apply full rounding', () => {
      const { container } = render(<Skeleton rounded="full" />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton).toHaveClass('rounded-full')
    })
  })

  describe('Animation Variants', () => {
    it('should default to pulse animation', () => {
      const { container } = render(<Skeleton />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton).toHaveClass('animate-pulse')
    })

    it('should apply wave animation', () => {
      const { container } = render(<Skeleton animation="wave" />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton).toHaveClass('animate-shimmer')
    })

    it('should have no animation when none is specified', () => {
      const { container } = render(<Skeleton animation="none" />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton).not.toHaveClass('animate-pulse')
      expect(skeleton).not.toHaveClass('animate-shimmer')
    })
  })

  describe('Background Color', () => {
    it('should have neutral-200 background', () => {
      const { container } = render(<Skeleton />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton).toHaveClass('bg-neutral-200')
    })
  })

  describe('Custom className', () => {
    it('should accept custom className', () => {
      const { container } = render(<Skeleton className="custom-skeleton" />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton).toHaveClass('custom-skeleton')
    })

    it('should merge custom className with default classes', () => {
      const { container } = render(<Skeleton className="my-class" />)
      const skeleton = container.firstChild as HTMLElement
      expect(skeleton).toHaveClass('my-class', 'bg-neutral-200', 'animate-pulse')
    })
  })
})

describe('SkeletonText', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<SkeletonText />)
      expect(container).toBeInTheDocument()
    })

    it('should render 3 lines by default', () => {
      render(<SkeletonText />)
      const skeletons = screen.getAllByRole('status')
      expect(skeletons).toHaveLength(3)
    })

    it('should render custom number of lines', () => {
      render(<SkeletonText lines={5} />)
      const skeletons = screen.getAllByRole('status')
      expect(skeletons).toHaveLength(5)
    })
  })

  describe('Line Widths', () => {
    it('should render last line at 80% width by default', () => {
      const { container } = render(<SkeletonText lines={3} />)
      const lines = container.querySelectorAll('[role="status"]')
      const lastLine = lines[lines.length - 1] as HTMLElement
      expect(lastLine.style.width).toBe('80%')
    })

    it('should accept custom last line width', () => {
      const { container } = render(<SkeletonText lines={2} lastLineWidth="60%" />)
      const lines = container.querySelectorAll('[role="status"]')
      const lastLine = lines[lines.length - 1] as HTMLElement
      expect(lastLine.style.width).toBe('60%')
    })

    it('should render non-last lines at 100% width', () => {
      const { container } = render(<SkeletonText lines={3} />)
      const lines = container.querySelectorAll('[role="status"]')
      const firstLine = lines[0] as HTMLElement
      expect(firstLine.style.width).toBe('100%')
    })
  })

  describe('Layout', () => {
    it('should have space-y-2 for gap between lines', () => {
      const { container } = render(<SkeletonText />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('space-y-2')
    })
  })
})

describe('SkeletonCard', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<SkeletonCard />)
      expect(container).toBeInTheDocument()
    })

    it('should have card styling', () => {
      const { container } = render(<SkeletonCard />)
      const card = container.firstChild as HTMLElement
      expect(card).toHaveClass('rounded-lg', 'border', 'bg-white', 'p-6', 'shadow-sm')
    })
  })

  describe('Image Placeholder', () => {
    it('should not render image skeleton by default', () => {
      const { container } = render(<SkeletonCard />)
      const images = Array.from(container.querySelectorAll('[role="status"]')).filter((el) => {
        return (el as HTMLElement).style.height === '12rem'
      })
      expect(images).toHaveLength(0)
    })

    it('should render image skeleton when hasImage is true', () => {
      const { container } = render(<SkeletonCard hasImage />)
      const images = Array.from(container.querySelectorAll('[role="status"]')).filter((el) => {
        return (el as HTMLElement).style.height === '12rem'
      })
      expect(images.length).toBeGreaterThan(0)
    })
  })

  describe('Content Structure', () => {
    it('should render title skeleton', () => {
      const { container } = render(<SkeletonCard />)
      const skeletons = Array.from(container.querySelectorAll('[role="status"]'))
      const titleSkeleton = skeletons.find((el) => {
        return (el as HTMLElement).style.height === '1.5rem'
      })
      expect(titleSkeleton).toBeDefined()
    })

    it('should render text lines', () => {
      render(<SkeletonCard />)
      // Should have title (1) + text lines (3) = 4 total
      const skeletons = screen.getAllByRole('status')
      expect(skeletons.length).toBeGreaterThanOrEqual(3)
    })
  })
})

describe('SkeletonMessage', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<SkeletonMessage />)
      expect(container).toBeInTheDocument()
    })

    it('should render text lines', () => {
      render(<SkeletonMessage />)
      const skeletons = screen.getAllByRole('status')
      expect(skeletons).toHaveLength(2) // SkeletonText with 2 lines
    })
  })

  describe('Alignment', () => {
    it('should align to start by default (not user message)', () => {
      const { container } = render(<SkeletonMessage />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('justify-start')
    })

    it('should align to end for user messages', () => {
      const { container } = render(<SkeletonMessage isUser />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('justify-end')
    })
  })

  describe('Message Bubble Styling', () => {
    it('should have neutral background for non-user', () => {
      const { container } = render(<SkeletonMessage />)
      const bubble = container.querySelector('.bg-neutral-100')
      expect(bubble).toBeInTheDocument()
    })

    it('should have primary background for user', () => {
      const { container } = render(<SkeletonMessage isUser />)
      const bubble = container.querySelector('.bg-primary-100')
      expect(bubble).toBeInTheDocument()
    })
  })
})

describe('SkeletonListItem', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<SkeletonListItem />)
      expect(container).toBeInTheDocument()
    })

    it('should have list item styling', () => {
      const { container } = render(<SkeletonListItem />)
      const item = container.firstChild as HTMLElement
      expect(item).toHaveClass('flex', 'items-center', 'gap-3', 'rounded-lg', 'border')
    })
  })

  describe('Avatar Skeleton', () => {
    it('should render circular avatar skeleton', () => {
      const { container } = render(<SkeletonListItem />)
      const skeletons = container.querySelectorAll('[role="status"]')
      const avatar = Array.from(skeletons).find((el) => {
        return (el as HTMLElement).style.width === '40px'
      })
      expect(avatar).toBeDefined()
    })
  })

  describe('Text Content', () => {
    it('should render two text line skeletons', () => {
      render(<SkeletonListItem />)
      const skeletons = screen.getAllByRole('status')
      expect(skeletons.length).toBeGreaterThanOrEqual(3) // avatar + 2 text lines
    })
  })
})

describe('SkeletonTable', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<SkeletonTable />)
      expect(container).toBeInTheDocument()
    })

    it('should render 5 rows by default', () => {
      render(<SkeletonTable />)
      const skeletons = screen.getAllByRole('status')
      // Header (4 cols) + 5 rows (4 cols each) = 24 total
      expect(skeletons).toHaveLength(24)
    })

    it('should render 4 columns by default', () => {
      render(<SkeletonTable />)
      const skeletons = screen.getAllByRole('status')
      // 4 cols header + 4 cols * 5 rows = 24 total
      expect(skeletons).toHaveLength(24)
    })

    it('should render custom number of rows', () => {
      render(<SkeletonTable rows={3} />)
      const skeletons = screen.getAllByRole('status')
      // 4 cols header + 4 cols * 3 rows = 16 total
      expect(skeletons).toHaveLength(16)
    })

    it('should render custom number of columns', () => {
      render(<SkeletonTable rows={2} columns={3} />)
      const skeletons = screen.getAllByRole('status')
      // 3 cols header + 3 cols * 2 rows = 9 total
      expect(skeletons).toHaveLength(9)
    })
  })

  describe('Layout', () => {
    it('should use grid layout', () => {
      const { container } = render(<SkeletonTable />)
      const grids = container.querySelectorAll('.grid')
      expect(grids.length).toBeGreaterThan(0)
    })
  })
})

describe('SkeletonForm', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<SkeletonForm />)
      expect(container).toBeInTheDocument()
    })

    it('should render 3 fields by default', () => {
      render(<SkeletonForm />)
      const skeletons = screen.getAllByRole('status')
      // 3 fields * (label + input) + button = 7 total
      expect(skeletons).toHaveLength(7)
    })

    it('should render custom number of fields', () => {
      render(<SkeletonForm fields={2} />)
      const skeletons = screen.getAllByRole('status')
      // 2 fields * (label + input) + button = 5 total
      expect(skeletons).toHaveLength(5)
    })
  })

  describe('Field Structure', () => {
    it('should have space-y-4 between fields', () => {
      const { container } = render(<SkeletonForm />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('space-y-4')
    })
  })

  describe('Submit Button Skeleton', () => {
    it('should render submit button skeleton', () => {
      const { container } = render(<SkeletonForm />)
      const skeletons = container.querySelectorAll('[role="status"]')
      const button = Array.from(skeletons).find((el) => {
        return (el as HTMLElement).style.width === '8rem'
      })
      expect(button).toBeDefined()
    })
  })
})

describe('SkeletonDiagnostics', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<SkeletonDiagnostics />)
      expect(container).toBeInTheDocument()
    })

    it('should have space-y-4 layout', () => {
      const { container } = render(<SkeletonDiagnostics />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('space-y-4')
    })
  })

  describe('Structure', () => {
    it('should render header skeletons', () => {
      const { container } = render(<SkeletonDiagnostics />)
      const skeletons = container.querySelectorAll('[role="status"]')
      // Should have multiple skeletons including header elements
      expect(skeletons.length).toBeGreaterThan(5)
    })

    it('should render list items', () => {
      const { container } = render(<SkeletonDiagnostics />)
      // Check for presence of list item structure (3 SkeletonListItems)
      const items = container.querySelectorAll('.flex.items-center.gap-3')
      expect(items.length).toBeGreaterThanOrEqual(3)
    })
  })
})

describe('Accessibility', () => {
  it('Skeleton should be accessible to screen readers', () => {
    render(<Skeleton />)
    const skeleton = screen.getByRole('status')
    expect(skeleton).toHaveAttribute('aria-label', 'Loading')
  })

  it('SkeletonText lines should all be accessible', () => {
    render(<SkeletonText lines={3} />)
    const skeletons = screen.getAllByRole('status')
    skeletons.forEach((skeleton) => {
      expect(skeleton).toHaveAttribute('aria-label', 'Loading')
    })
  })

  it('Complex skeletons should have accessible elements', () => {
    render(<SkeletonCard hasImage />)
    const skeletons = screen.getAllByRole('status')
    expect(skeletons.length).toBeGreaterThan(0)
    skeletons.forEach((skeleton) => {
      expect(skeleton).toHaveAttribute('aria-label', 'Loading')
    })
  })
})
