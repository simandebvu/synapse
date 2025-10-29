import { describe, it, expect } from 'vitest'
import { render, screen } from '@/test-utils/render'
import { EmptyState } from './EmptyState'

describe('EmptyState', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<EmptyState title="Test Title" />)
      expect(container).toBeInTheDocument()
    })

    it('should render title', () => {
      render(<EmptyState title="Empty State Title" />)
      expect(screen.getByText('Empty State Title')).toBeInTheDocument()
    })

    it('should render description when provided', () => {
      render(
        <EmptyState
          title="Title"
          description="This is a description"
        />
      )
      expect(screen.getByText('This is a description')).toBeInTheDocument()
    })

    it('should not render description when not provided', () => {
      const { container } = render(<EmptyState title="Title" />)
      const description = container.querySelector('p')
      expect(description).not.toBeInTheDocument()
    })

    it('should render icon when provided', () => {
      render(
        <EmptyState
          title="Title"
          icon={<span data-testid="custom-icon">📄</span>}
        />
      )
      expect(screen.getByTestId('custom-icon')).toBeInTheDocument()
    })

    it('should not render icon when not provided', () => {
      const { container } = render(<EmptyState title="Title" />)
      const iconContainer = container.querySelector('.text-3xl')
      expect(iconContainer).not.toBeInTheDocument()
    })

    it('should render action button when provided', () => {
      render(
        <EmptyState
          title="Title"
          action={<button data-testid="action-button">Click me</button>}
        />
      )
      expect(screen.getByTestId('action-button')).toBeInTheDocument()
    })

    it('should not render action when not provided', () => {
      render(<EmptyState title="Title" />)
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })
  })

  describe('Tone Variants', () => {
    it('should apply default tone classes by default', () => {
      const { container } = render(<EmptyState title="Title" />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('border-neutral-200')
      expect(wrapper).toHaveClass('bg-white/80')
    })

    it('should apply workspace tone classes', () => {
      const { container } = render(<EmptyState title="Title" tone="workspace" />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('border-synapse-200')
      expect(wrapper).toHaveClass('bg-synapse-50/70')
    })

    it('should apply history tone classes', () => {
      const { container } = render(<EmptyState title="Title" tone="history" />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('border-neutral-200')
      expect(wrapper).toHaveClass('bg-neutral-50')
    })
  })

  describe('Layout and Styling', () => {
    it('should have proper container structure', () => {
      const { container } = render(<EmptyState title="Title" />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('flex', 'flex-col', 'items-center')
      expect(wrapper).toHaveClass('rounded-2xl', 'border', 'p-8')
      expect(wrapper).toHaveClass('text-center', 'shadow-soft', 'transition')
    })

    it('should apply proper heading styles', () => {
      render(<EmptyState title="Test Title" />)
      const heading = screen.getByText('Test Title')
      expect(heading.tagName).toBe('H3')
      expect(heading).toHaveClass('text-base', 'font-semibold')
    })

    it('should apply proper description styles', () => {
      render(<EmptyState title="Title" description="Description text" />)
      const description = screen.getByText('Description text')
      expect(description.tagName).toBe('P')
      expect(description).toHaveClass('text-sm')
    })
  })

  describe('Composition', () => {
    it('should render all elements together', () => {
      render(
        <EmptyState
          title="Complete State"
          description="With all props"
          icon={<span data-testid="icon">🎯</span>}
          action={<button data-testid="action">Action</button>}
          tone="workspace"
        />
      )

      expect(screen.getByText('Complete State')).toBeInTheDocument()
      expect(screen.getByText('With all props')).toBeInTheDocument()
      expect(screen.getByTestId('icon')).toBeInTheDocument()
      expect(screen.getByTestId('action')).toBeInTheDocument()
    })

    it('should maintain proper order of elements', () => {
      const { container } = render(
        <EmptyState
          title="Title"
          description="Description"
          icon={<span>Icon</span>}
          action={<button>Action</button>}
        />
      )

      const wrapper = container.firstChild as HTMLElement
      const children = Array.from(wrapper.children)

      // Order should be: icon, content div (title + description), action
      expect(children[0].className).toContain('text-3xl') // icon
      expect(children[1].className).toContain('space-y-1') // content div
      expect(children[2].tagName).toBe('BUTTON') // action
    })
  })

  describe('Accessibility', () => {
    it('should have semantic heading for title', () => {
      render(<EmptyState title="Accessible Title" />)
      const heading = screen.getByRole('heading', { name: 'Accessible Title' })
      expect(heading).toBeInTheDocument()
    })

    it('should be keyboard accessible when action provided', () => {
      render(
        <EmptyState
          title="Title"
          action={<button>Click me</button>}
        />
      )
      const button = screen.getByRole('button')
      expect(button).toBeInTheDocument()
    })

    it('should support complex action elements', () => {
      render(
        <EmptyState
          title="Title"
          action={
            <div>
              <button>Primary</button>
              <button>Secondary</button>
            </div>
          }
        />
      )
      const buttons = screen.getAllByRole('button')
      expect(buttons).toHaveLength(2)
    })
  })

  describe('Edge Cases', () => {
    it('should handle very long titles', () => {
      const longTitle = 'This is a very long title that might wrap to multiple lines in the UI'
      render(<EmptyState title={longTitle} />)
      expect(screen.getByText(longTitle)).toBeInTheDocument()
    })

    it('should handle very long descriptions', () => {
      const longDescription = 'This is a very long description that contains a lot of text and might need to wrap across multiple lines to display properly in the user interface'
      render(<EmptyState title="Title" description={longDescription} />)
      expect(screen.getByText(longDescription)).toBeInTheDocument()
    })

    it('should handle special characters in title', () => {
      render(<EmptyState title="Title with <special> & characters!" />)
      expect(screen.getByText('Title with <special> & characters!')).toBeInTheDocument()
    })

    it('should handle JSX icon content', () => {
      render(
        <EmptyState
          title="Title"
          icon={
            <svg data-testid="svg-icon">
              <circle cx="10" cy="10" r="5" />
            </svg>
          }
        />
      )
      expect(screen.getByTestId('svg-icon')).toBeInTheDocument()
    })
  })
})
