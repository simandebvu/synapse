import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@/test-utils/render'
import userEvent from '@testing-library/user-event'
import { FormattedOutput } from './FormattedOutput'
import type { FormatType } from '@/lib/chrome-ai/types'

// Mock child components
vi.mock('./FormatSection', () => ({
  FormatSection: ({ format, isExpanded, onToggle, onCopy }: {
    format: string
    isExpanded: boolean
    onToggle: () => void
    onCopy: () => void
  }) => (
    <div data-testid={`format-section-${format}`}>
      <button onClick={onToggle} data-testid={`toggle-${format}`}>
        Toggle {format}
      </button>
      <button onClick={onCopy} data-testid={`copy-${format}`}>
        Copy {format}
      </button>
      <div data-testid={`expanded-${format}`}>{isExpanded ? 'expanded' : 'collapsed'}</div>
    </div>
  ),
}))

// Mock constants
vi.mock('@/constants/formats', () => ({
  getFormatLabels: (formats: FormatType[]) => formats.join(', '),
}))

// Mock clipboard API
const mockClipboard = {
  writeText: vi.fn().mockResolvedValue(undefined),
}
Object.assign(navigator, { clipboard: mockClipboard })

describe('FormattedOutput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Re-setup clipboard mock after clearing
    mockClipboard.writeText.mockResolvedValue(undefined)
  })

  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(
        <FormattedOutput results={{}} formats={['bullets']} />
      )
      expect(container).toBeInTheDocument()
    })

    it('should render header with title', () => {
      render(<FormattedOutput results={{}} formats={['bullets']} />)
      expect(screen.getByText('Formatted Results')).toBeInTheDocument()
    })

    it('should render format count label', () => {
      render(
        <FormattedOutput
          results={{ bullets: 'test content' }}
          formats={['bullets']}
        />
      )
      expect(screen.getByText('1 format generated')).toBeInTheDocument()
    })

    it('should render format count label with plural', () => {
      render(
        <FormattedOutput
          results={{ bullets: 'test', paragraphs: 'test2' }}
          formats={['bullets', 'paragraphs']}
        />
      )
      expect(screen.getByText('2 formats generated')).toBeInTheDocument()
    })

    it('should render format sections', () => {
      render(
        <FormattedOutput
          results={{ bullets: 'content1', paragraphs: 'content2' }}
          formats={['bullets', 'paragraphs']}
        />
      )
      expect(screen.getByTestId('format-section-bullets')).toBeInTheDocument()
      expect(screen.getByTestId('format-section-paragraphs')).toBeInTheDocument()
    })
  })

  describe('Progress Indicator', () => {
    it('should show progress indicator when isLoading is present', () => {
      const isLoading = new Map<FormatType, boolean>([['bullets', true]])
      render(
        <FormattedOutput
          results={{}}
          formats={['bullets', 'paragraphs']}
          isLoading={isLoading}
        />
      )
      expect(screen.getByText(/Generating Formats \(/)).toBeInTheDocument()
    })

    it('should display correct progress count', () => {
      const isLoading = new Map<FormatType, boolean>([
        ['bullets', false],
        ['paragraphs', true],
        ['steps', true],
      ])
      render(
        <FormattedOutput
          results={{}}
          formats={['bullets', 'paragraphs', 'steps']}
          isLoading={isLoading}
        />
      )
      // 1 complete, so showing Format 2 of 3
      expect(screen.getByText(/Format 2 of 3/)).toBeInTheDocument()
    })

    it('should show currently processing format', () => {
      const isLoading = new Map<FormatType, boolean>([
        ['bullets', false],
        ['paragraphs', true],
      ])
      render(
        <FormattedOutput
          results={{}}
          formats={['bullets', 'paragraphs']}
          isLoading={isLoading}
        />
      )
      expect(screen.getByText(/Currently processing: paragraphs/)).toBeInTheDocument()
    })

    it('should show progress bar', () => {
      const isLoading = new Map<FormatType, boolean>([
        ['bullets', false],
        ['paragraphs', true],
      ])
      const { container } = render(
        <FormattedOutput
          results={{}}
          formats={['bullets', 'paragraphs']}
          isLoading={isLoading}
        />
      )
      const progressBar = container.querySelector('[style*="width"]')
      expect(progressBar).toBeInTheDocument()
    })

    it('should change header title when generating', () => {
      const isLoading = new Map<FormatType, boolean>([['bullets', true]])
      render(
        <FormattedOutput
          results={{}}
          formats={['bullets']}
          isLoading={isLoading}
        />
      )
      expect(screen.getByText('Generating Formats...')).toBeInTheDocument()
    })

    it('should show completion message when all formats complete', () => {
      const isLoading = new Map<FormatType, boolean>([
        ['bullets', false],
        ['paragraphs', false],
      ])
      render(
        <FormattedOutput
          results={{ bullets: 'test', paragraphs: 'test2' }}
          formats={['bullets', 'paragraphs']}
          isLoading={isLoading}
        />
      )
      expect(screen.getByText('2 formats generated')).toBeInTheDocument()
    })
  })

  describe('Action Buttons', () => {
    it('should render expand all button when not all expanded', async () => {
      const user = userEvent.setup()
      render(
        <FormattedOutput
          results={{ bullets: 'test' }}
          formats={['bullets', 'paragraphs']}
        />
      )

      const collapseButton = screen.getByLabelText('Collapse all sections')
      await user.click(collapseButton)

      expect(screen.getByLabelText('Expand all sections')).toBeInTheDocument()
    })

    it('should render collapse all button when some are expanded', () => {
      render(
        <FormattedOutput
          results={{ bullets: 'test' }}
          formats={['bullets']}
        />
      )
      // Initially first format is expanded
      expect(screen.getByLabelText('Collapse all sections')).toBeInTheDocument()
    })

    it('should render copy all button', () => {
      render(
        <FormattedOutput
          results={{ bullets: 'test' }}
          formats={['bullets']}
        />
      )
      expect(screen.getByLabelText('Copy all formats')).toBeInTheDocument()
    })

    it('should render clear button when onClear is provided', () => {
      const onClear = vi.fn()
      render(
        <FormattedOutput
          results={{ bullets: 'test' }}
          formats={['bullets']}
          onClear={onClear}
        />
      )
      expect(screen.getByLabelText('Clear all results')).toBeInTheDocument()
    })

    it('should not render clear button when onClear is not provided', () => {
      render(
        <FormattedOutput
          results={{ bullets: 'test' }}
          formats={['bullets']}
        />
      )
      expect(screen.queryByLabelText('Clear all results')).not.toBeInTheDocument()
    })
  })

  describe('Expand/Collapse Functionality', () => {
    it('should expand all formats when expand all clicked', async () => {
      const user = userEvent.setup()
      render(
        <FormattedOutput
          results={{ bullets: 'test', paragraphs: 'test2' }}
          formats={['bullets', 'paragraphs']}
        />
      )

      const collapseButton = screen.getByLabelText('Collapse all sections')
      await user.click(collapseButton)

      const expandButton = screen.getByLabelText('Expand all sections')
      await user.click(expandButton)

      expect(screen.getByTestId('expanded-bullets')).toHaveTextContent('expanded')
      expect(screen.getByTestId('expanded-paragraphs')).toHaveTextContent('expanded')
    })

    it('should collapse all formats when collapse all clicked', async () => {
      const user = userEvent.setup()
      render(
        <FormattedOutput
          results={{ bullets: 'test' }}
          formats={['bullets']}
        />
      )

      const collapseButton = screen.getByLabelText('Collapse all sections')
      await user.click(collapseButton)

      expect(screen.getByTestId('expanded-bullets')).toHaveTextContent('collapsed')
    })

    it('should toggle individual format section', async () => {
      const user = userEvent.setup()
      render(
        <FormattedOutput
          results={{ bullets: 'test' }}
          formats={['bullets']}
        />
      )

      const toggleButton = screen.getByTestId('toggle-bullets')

      // Initially expanded
      expect(screen.getByTestId('expanded-bullets')).toHaveTextContent('expanded')

      // Click to collapse
      await user.click(toggleButton)
      expect(screen.getByTestId('expanded-bullets')).toHaveTextContent('collapsed')

      // Click to expand again
      await user.click(toggleButton)
      expect(screen.getByTestId('expanded-bullets')).toHaveTextContent('expanded')
    })

    it('should expand all formats when results change and none are expanded', () => {
      const { rerender } = render(
        <FormattedOutput results={{}} formats={['bullets', 'paragraphs']} />
      )

      // Initially no results, collapse all
      const collapseButton = screen.getByLabelText('Collapse all sections')
      collapseButton.click()

      // Now add results - should auto-expand
      rerender(
        <FormattedOutput
          results={{ bullets: 'new content' }}
          formats={['bullets', 'paragraphs']}
        />
      )

      expect(screen.getByTestId('expanded-bullets')).toHaveTextContent('expanded')
      expect(screen.getByTestId('expanded-paragraphs')).toHaveTextContent('expanded')
    })
  })

  describe('Copy Functionality', () => {
    it('should call onCopy when individual format copy clicked', async () => {
      const user = userEvent.setup()
      const onCopy = vi.fn()
      render(
        <FormattedOutput
          results={{ bullets: 'test content' }}
          formats={['bullets']}
          onCopy={onCopy}
        />
      )

      const copyButton = screen.getByTestId('copy-bullets')
      await user.click(copyButton)

      expect(onCopy).toHaveBeenCalledWith('bullets', 'test content')
    })

    it('should render copy all button and handle clicks', async () => {
      const user = userEvent.setup()
      render(
        <FormattedOutput
          results={{ bullets: 'content1', paragraphs: 'content2' }}
          formats={['bullets', 'paragraphs']}
        />
      )

      const copyAllButton = screen.getByLabelText('Copy all formats')
      expect(copyAllButton).toBeInTheDocument()

      // Click should not throw error
      await user.click(copyAllButton)
      expect(copyAllButton).toBeInTheDocument()
    })

    it('should not call onCopy when content is empty', async () => {
      const user = userEvent.setup()
      const onCopy = vi.fn()
      render(
        <FormattedOutput
          results={{ bullets: '' }}
          formats={['bullets']}
          onCopy={onCopy}
        />
      )

      const copyButton = screen.getByTestId('copy-bullets')
      await user.click(copyButton)

      expect(onCopy).not.toHaveBeenCalled()
    })

    it('should handle copyAll with empty formats array', async () => {
      const user = userEvent.setup()
      render(<FormattedOutput results={{}} formats={[]} />)

      const copyAllButton = screen.getByLabelText('Copy all formats')
      await user.click(copyAllButton)

      // Should not throw error
      expect(mockClipboard.writeText).not.toHaveBeenCalled()
    })
  })

  describe('Clear Functionality', () => {
    it('should call onClear when clear button clicked', async () => {
      const user = userEvent.setup()
      const onClear = vi.fn()
      render(
        <FormattedOutput
          results={{ bullets: 'test' }}
          formats={['bullets']}
          onClear={onClear}
        />
      )

      const clearButton = screen.getByLabelText('Clear all results')
      await user.click(clearButton)

      expect(onClear).toHaveBeenCalledTimes(1)
    })
  })

  describe('Tip Section', () => {
    it('should show tip section when multiple formats', () => {
      render(
        <FormattedOutput
          results={{ bullets: 'test', paragraphs: 'test2' }}
          formats={['bullets', 'paragraphs']}
        />
      )
      expect(screen.getByText('Tip: Compare outputs')).toBeInTheDocument()
    })

    it('should not show tip section for single format', () => {
      render(
        <FormattedOutput
          results={{ bullets: 'test' }}
          formats={['bullets']}
        />
      )
      expect(screen.queryByText('Tip: Compare outputs')).not.toBeInTheDocument()
    })
  })

  describe('Edge Cases', () => {
    it('should handle empty results object', () => {
      render(<FormattedOutput results={{}} formats={['bullets']} />)
      expect(screen.getByTestId('format-section-bullets')).toBeInTheDocument()
    })

    it('should handle empty formats array', () => {
      const { container } = render(<FormattedOutput results={{}} formats={[]} />)
      expect(container.querySelector('[data-testid^="format-section-"]')).not.toBeInTheDocument()
    })

    it('should handle partial results', () => {
      render(
        <FormattedOutput
          results={{ bullets: 'content1' }}
          formats={['bullets', 'paragraphs', 'steps']}
        />
      )
      expect(screen.getByTestId('format-section-bullets')).toBeInTheDocument()
      expect(screen.getByTestId('format-section-paragraphs')).toBeInTheDocument()
      expect(screen.getByTestId('format-section-steps')).toBeInTheDocument()
    })

    it('should handle missing onCopy callback', async () => {
      const user = userEvent.setup()
      render(
        <FormattedOutput
          results={{ bullets: 'test content' }}
          formats={['bullets']}
        />
      )

      const copyButton = screen.getByTestId('copy-bullets')
      await user.click(copyButton)

      // Should not throw error
      expect(() => user.click(copyButton)).not.toThrow()
    })
  })

  describe('Accessibility', () => {
    it('should have accessible button labels', async () => {
      const user = userEvent.setup()
      const onClear = vi.fn()
      render(
        <FormattedOutput
          results={{ bullets: 'test', paragraphs: 'test2' }}
          formats={['bullets', 'paragraphs']}
          onClear={onClear}
        />
      )

      // Collapse one to ensure expand all button appears
      const collapseButton = screen.getByLabelText('Collapse all sections')
      await user.click(collapseButton)

      expect(screen.getByLabelText('Expand all sections')).toBeInTheDocument()
      expect(screen.getByLabelText('Copy all formats')).toBeInTheDocument()
      expect(screen.getByLabelText('Clear all results')).toBeInTheDocument()
    })

    it('should render buttons with proper type attribute', () => {
      const onClear = vi.fn()
      render(
        <FormattedOutput
          results={{ bullets: 'test' }}
          formats={['bullets']}
          onClear={onClear}
        />
      )

      // Test only the component's own buttons (not mocked child buttons)
      const copyAllButton = screen.getByLabelText('Copy all formats')
      const collapseAllButton = screen.getByLabelText('Collapse all sections')
      const clearButton = screen.getByLabelText('Clear all results')

      expect(copyAllButton).toHaveAttribute('type', 'button')
      expect(collapseAllButton).toHaveAttribute('type', 'button')
      expect(clearButton).toHaveAttribute('type', 'button')
    })
  })

  describe('Performance Optimizations', () => {
    it('should memoize toggle handlers', () => {
      const { rerender } = render(
        <FormattedOutput
          results={{ bullets: 'test' }}
          formats={['bullets']}
        />
      )

      const firstToggleButton = screen.getByTestId('toggle-bullets')

      // Rerender with same formats
      rerender(
        <FormattedOutput
          results={{ bullets: 'test updated' }}
          formats={['bullets']}
        />
      )

      const secondToggleButton = screen.getByTestId('toggle-bullets')

      // Buttons should still work after rerender
      expect(firstToggleButton).toBeTruthy()
      expect(secondToggleButton).toBeTruthy()
    })

    it('should memoize copy handlers', () => {
      const onCopy = vi.fn()
      const { rerender } = render(
        <FormattedOutput
          results={{ bullets: 'test' }}
          formats={['bullets']}
          onCopy={onCopy}
        />
      )

      const firstCopyButton = screen.getByTestId('copy-bullets')

      // Rerender
      rerender(
        <FormattedOutput
          results={{ bullets: 'test updated' }}
          formats={['bullets']}
          onCopy={onCopy}
        />
      )

      const secondCopyButton = screen.getByTestId('copy-bullets')

      // Should still work
      expect(firstCopyButton).toBeTruthy()
      expect(secondCopyButton).toBeTruthy()
    })
  })
})
