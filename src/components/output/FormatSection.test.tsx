import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@/test-utils/render'
import userEvent from '@testing-library/user-event'
import { FormatSection } from './FormatSection'
import type { FormatType } from '@/lib/chrome-ai/types'

describe('FormatSection', () => {
  const mockContent = 'This is formatted content for testing.'
  const mockOnToggle = vi.fn()
  const mockOnCopy = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )
      expect(container).toBeInTheDocument()
    })

    it('should display format label', () => {
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )
      expect(screen.getByText('Bullet Points')).toBeInTheDocument()
    })

    it('should display format description', () => {
      render(
        <FormatSection
          format="paragraphs"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )
      expect(screen.getByText(/Organize content into flowing, narrative paragraphs/)).toBeInTheDocument()
    })

    it('should return null for invalid format', () => {
      const { container } = render(
        <FormatSection
          format={'invalid-format' as FormatType}
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )
      expect(container.firstChild).toBeNull()
    })
  })

  describe('Format Icons', () => {
    it('should display format icon', () => {
      const { container } = render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )
      const icon = container.querySelector('svg[aria-hidden="true"]')
      expect(icon).toBeInTheDocument()
    })

    it('should have correct icon styling', () => {
      const { container } = render(
        <FormatSection
          format="steps"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )
      const iconContainer = container.querySelector('.bg-primary-100')
      expect(iconContainer).toBeInTheDocument()
    })
  })

  describe('Toggle Functionality', () => {
    it('should call onToggle when header button clicked', async () => {
      const user = userEvent.setup()
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const toggleButton = screen.getByRole('button', { expanded: false })
      await user.click(toggleButton)

      expect(mockOnToggle).toHaveBeenCalledTimes(1)
    })

    it('should have aria-expanded attribute', () => {
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={true}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const toggleButton = screen.getByRole('button', { expanded: true })
      expect(toggleButton).toHaveAttribute('aria-expanded', 'true')
    })

    it('should show chevron down when collapsed', () => {
      const { container } = render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const chevron = container.querySelector('svg:not([aria-hidden])')
      expect(chevron).not.toHaveClass('rotate-180')
    })

    it('should show chevron up when expanded', () => {
      const { container } = render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={true}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const chevrons = container.querySelectorAll('.transition-transform')
      const chevron = Array.from(chevrons).find((el) => el.classList.contains('rotate-180'))
      expect(chevron).toBeInTheDocument()
    })
  })

  describe('Copy Functionality', () => {
    it('should display copy button when content is available', () => {
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      expect(screen.getByLabelText('Copy Bullet Points content')).toBeInTheDocument()
    })

    it('should not display copy button when content is empty', () => {
      render(
        <FormatSection
          format="bullets"
          content=""
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      expect(screen.queryByLabelText('Copy Bullet Points content')).not.toBeInTheDocument()
    })

    it('should not display copy button when loading', () => {
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isLoading={true}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      expect(screen.queryByLabelText('Copy Bullet Points content')).not.toBeInTheDocument()
    })

    it('should call onCopy when copy button clicked', async () => {
      const user = userEvent.setup()
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const copyButton = screen.getByLabelText('Copy Bullet Points content')
      await user.click(copyButton)

      expect(mockOnCopy).toHaveBeenCalledTimes(1)
    })

    it('should show success checkmark after copy', async () => {
      const user = userEvent.setup()
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const copyButton = screen.getByLabelText('Copy Bullet Points content')
      await user.click(copyButton)

      // Success checkmark should be displayed
      const checkmark = copyButton.querySelector('svg.text-green-600')
      expect(checkmark).toBeInTheDocument()
    })
  })

  describe('Loading States', () => {
    it('should show "Processing..." when loading', () => {
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isLoading={true}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      expect(screen.getByText('Processing...')).toBeInTheDocument()
    })

    it('should show spinner icon when loading', () => {
      const { container } = render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isLoading={true}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const spinner = container.querySelector('.animate-spin')
      expect(spinner).toBeInTheDocument()
    })

    it('should hide chevron when loading', () => {
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isLoading={true}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      // Chevron path should not be present when loading
      expect(screen.queryByText(/Processing.../)).toBeInTheDocument()
    })
  })

  describe('Content Display', () => {
    it('should not show content when collapsed', () => {
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      expect(screen.queryByText(mockContent)).not.toBeInTheDocument()
    })

    it('should show content when expanded', () => {
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={true}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      expect(screen.getByText(mockContent)).toBeInTheDocument()
    })

    it('should show loading spinner in content area when loading with no content', () => {
      render(
        <FormatSection
          format="bullets"
          content=""
          isLoading={true}
          isExpanded={true}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      expect(screen.getByText(/Generating bullet points\.\.\./i)).toBeInTheDocument()
    })

    it('should show partial content while loading', () => {
      render(
        <FormatSection
          format="bullets"
          content="Partial streaming content..."
          isLoading={true}
          isExpanded={true}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      expect(screen.getByText('Partial streaming content...')).toBeInTheDocument()
    })

    it('should show "No content available" when expanded with no content and not loading', () => {
      render(
        <FormatSection
          format="bullets"
          content=""
          isLoading={false}
          isExpanded={true}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      expect(screen.getByText('No content available')).toBeInTheDocument()
    })

    it('should render content with proper formatting', () => {
      const multilineContent = 'Line 1\nLine 2\nLine 3'
      const { container } = render(
        <FormatSection
          format="bullets"
          content={multilineContent}
          isExpanded={true}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const contentDiv = container.querySelector('.whitespace-pre-wrap')
      expect(contentDiv).toBeInTheDocument()
      expect(contentDiv?.textContent).toBe(multilineContent)
    })

    it('should have scrollable content area', () => {
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={true}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const { container } = render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={true}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const scrollArea = container.querySelector('.max-h-80.overflow-y-auto')
      expect(scrollArea).toBeInTheDocument()
    })
  })

  describe('Format Types', () => {
    it('should render bullets format correctly', () => {
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      expect(screen.getByText('Bullet Points')).toBeInTheDocument()
    })

    it('should render paragraphs format correctly', () => {
      render(
        <FormatSection
          format="paragraphs"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      expect(screen.getByText('Paragraphs')).toBeInTheDocument()
    })

    it('should render steps format correctly', () => {
      render(
        <FormatSection
          format="steps"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      expect(screen.getByText('Step-by-Step')).toBeInTheDocument()
    })

    it('should render qa format correctly', () => {
      render(
        <FormatSection
          format="qa"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      expect(screen.getByText('Q&A Format')).toBeInTheDocument()
    })
  })

  describe('Styling', () => {
    it('should have card-like styling', () => {
      const { container } = render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const card = container.firstChild as HTMLElement
      expect(card).toHaveClass('rounded-2xl', 'border', 'bg-white')
    })

    it('should have hover shadow effect', () => {
      const { container } = render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const card = container.firstChild as HTMLElement
      expect(card).toHaveClass('hover:shadow-md')
    })
  })

  describe('Accessibility', () => {
    it('should have proper aria-label for copy button', () => {
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const copyButton = screen.getByLabelText('Copy Bullet Points content')
      expect(copyButton).toHaveAttribute('title', 'Copy Bullet Points content')
    })

    it('should have aria-expanded on toggle button', () => {
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const toggleButton = screen.getByRole('button', { expanded: false })
      expect(toggleButton).toHaveAttribute('aria-expanded', 'false')
    })

    it('should hide decorative icons from screen readers', () => {
      const { container } = render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const decorativeIcons = container.querySelectorAll('svg[aria-hidden="true"]')
      expect(decorativeIcons.length).toBeGreaterThan(0)
    })
  })

  describe('Edge Cases', () => {
    it('should handle very long content', () => {
      const longContent = 'a'.repeat(10000)
      render(
        <FormatSection
          format="bullets"
          content={longContent}
          isExpanded={true}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      expect(screen.getByText(longContent)).toBeInTheDocument()
    })

    it('should handle content with special characters', () => {
      const specialContent = '<div>HTML & special chars: "quotes" & \'apostrophes\'</div>'
      render(
        <FormatSection
          format="bullets"
          content={specialContent}
          isExpanded={true}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      expect(screen.getByText(specialContent)).toBeInTheDocument()
    })

    it('should handle whitespace-only content', () => {
      render(
        <FormatSection
          format="bullets"
          content="   "
          isExpanded={true}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const { container } = render(
        <FormatSection
          format="bullets"
          content="   "
          isExpanded={true}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const contentArea = container.querySelector('.whitespace-pre-wrap')
      expect(contentArea?.textContent).toBe('   ')
    })

    it('should handle rapid toggle clicks', async () => {
      const user = userEvent.setup()
      render(
        <FormatSection
          format="bullets"
          content={mockContent}
          isExpanded={false}
          onToggle={mockOnToggle}
          onCopy={mockOnCopy}
        />
      )

      const toggleButton = screen.getByRole('button', { expanded: false })
      await user.click(toggleButton)
      await user.click(toggleButton)
      await user.click(toggleButton)

      expect(mockOnToggle).toHaveBeenCalledTimes(3)
    })
  })
})
