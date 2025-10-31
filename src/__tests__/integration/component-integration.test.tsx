import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@/test-utils/render'
import userEvent from '@testing-library/user-event'
import { FormattedOutput } from '@/components/output/FormattedOutput'
import { URLInput } from '@/components/content/URLInput'
import { ExtractedContent } from '@/components/content/ExtractedContent'
import type { FormatType } from '@/lib/chrome-ai/types'
import type { ExtractedContent as ExtractedContentType } from '@/lib/content-extraction'

// Mock FormattedOutput's child components to simplify testing
vi.mock('@/components/output/FormatSection', () => ({
  FormatSection: ({
    format,
    content,
    isExpanded,
  }: {
    format: FormatType
    content: string
    isExpanded: boolean
  }) => (
    <div data-testid={`format-section-${format}`}>
      <div data-testid={`format-content-${format}`}>{content}</div>
      <div data-testid={`format-expanded-${format}`}>{isExpanded ? 'expanded' : 'collapsed'}</div>
    </div>
  ),
}))

vi.mock('@/constants/formats', () => ({
  getFormatLabels: (formats: FormatType[]) => formats.join(', '),
}))

describe('Component Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('FormattedOutput - Multi-format Display Integration', () => {
    it('should display multiple formats with expand/collapse functionality', async () => {
      const user = userEvent.setup()
      const mockResults = {
        bullets: '• Point 1\n• Point 2\n• Point 3',
        paragraphs: 'This is a paragraph version of the content.',
        steps: '1. First step\n2. Second step\n3. Third step',
      }

      render(
        <FormattedOutput
          results={mockResults}
          formats={['bullets', 'paragraphs', 'steps']}
        />
      )

      // All formats should be rendered
      expect(screen.getByTestId('format-section-bullets')).toBeInTheDocument()
      expect(screen.getByTestId('format-section-paragraphs')).toBeInTheDocument()
      expect(screen.getByTestId('format-section-steps')).toBeInTheDocument()

      // Content should be displayed
      expect(screen.getByTestId('format-content-bullets')).toHaveTextContent('• Point 1')
      expect(screen.getByTestId('format-content-paragraphs')).toHaveTextContent('paragraph version')
      expect(screen.getByTestId('format-content-steps')).toHaveTextContent('First step')

      // Test collapse all
      const collapseButton = screen.getByLabelText('Collapse all sections')
      await user.click(collapseButton)

      expect(screen.getByTestId('format-expanded-bullets')).toHaveTextContent('collapsed')
      expect(screen.getByTestId('format-expanded-paragraphs')).toHaveTextContent('collapsed')
      expect(screen.getByTestId('format-expanded-steps')).toHaveTextContent('collapsed')

      // Test expand all
      const expandButton = screen.getByLabelText('Expand all sections')
      await user.click(expandButton)

      expect(screen.getByTestId('format-expanded-bullets')).toHaveTextContent('expanded')
      expect(screen.getByTestId('format-expanded-paragraphs')).toHaveTextContent('expanded')
      expect(screen.getByTestId('format-expanded-steps')).toHaveTextContent('expanded')
    })

    it('should show progress during streaming generation', () => {
      const isLoading = new Map<FormatType, boolean>([
        ['bullets', false],
        ['paragraphs', true],
        ['steps', true],
      ])

      const partialResults = {
        bullets: '• Completed point',
      }

      render(
        <FormattedOutput
          results={partialResults}
          formats={['bullets', 'paragraphs', 'steps']}
          isLoading={isLoading}
        />
      )

      // Should show progress indicator
      expect(screen.getByText(/Generating Formats \(Format/)).toBeInTheDocument()
      expect(screen.getByText(/Format 1 of 3/)).toBeInTheDocument()

      // Should show currently processing format
      expect(screen.getByText(/Currently processing: paragraphs/)).toBeInTheDocument()
    })

    it('should handle clear functionality', async () => {
      const user = userEvent.setup()
      const mockOnClear = vi.fn()

      render(
        <FormattedOutput
          results={{ bullets: '• Test' }}
          formats={['bullets']}
          onClear={mockOnClear}
        />
      )

      const clearButton = screen.getByLabelText('Clear all results')
      await user.click(clearButton)

      expect(mockOnClear).toHaveBeenCalledTimes(1)
    })
  })

  describe('URL Input and Extracted Content Integration', () => {
    const mockExtractedContent: ExtractedContentType = {
      title: 'Sample Article Title',
      content: 'This is the extracted article content. '.repeat(20),
      url: 'https://example.com/article',
      textContent: 'This is the extracted article content. '.repeat(20),
      metadata: {
        byline: 'John Doe',
        excerpt: 'Brief excerpt of the article',
        siteName: 'Example Site',
        publishedTime: '2024-01-15',
        wordCount: 500,
        readingTimeMinutes: 3,
        length: 1000,
      },
      images: [
        {
          src: 'https://example.com/image1.jpg',
          alt: 'Test image 1',
        },
        {
          src: 'https://example.com/image2.jpg',
          alt: 'Test image 2',
        },
      ],
    }

    it('should display loading state in URLInput', () => {
      render(<URLInput onSubmit={vi.fn()} isLoading={true} />)

      // Input should be disabled
      const input = screen.getByRole('textbox')
      expect(input).toBeDisabled()

      // Loading spinner should be visible
      expect(screen.getByRole('status')).toBeInTheDocument()
    })

    it('should display error message in URLInput', () => {
      render(<URLInput onSubmit={vi.fn()} error="Failed to extract content" />)

      expect(screen.getByText(/failed to extract content/i)).toBeInTheDocument()
    })

    it('should display extracted content with all metadata', () => {
      render(<ExtractedContent content={mockExtractedContent} />)

      // Title
      expect(screen.getByText('Sample Article Title')).toBeInTheDocument()

      // Metadata with "By" prefix
      expect(screen.getByText(/By John Doe/)).toBeInTheDocument()
      expect(screen.getByText(/500 words/)).toBeInTheDocument()
      expect(screen.getByText(/3 min read/)).toBeInTheDocument()
      expect(screen.getByText(/2 images/)).toBeInTheDocument()

      // Text content
      expect(screen.getByText(/This is the extracted article content/)).toBeInTheDocument()
    })

    it('should toggle image visibility in ExtractedContent', async () => {
      const user = userEvent.setup()

      render(<ExtractedContent content={mockExtractedContent} />)

      // Images should be visible initially
      expect(screen.getByAltText('Test image 1')).toBeInTheDocument()
      expect(screen.getByAltText('Test image 2')).toBeInTheDocument()

      // Hide images
      const hideButton = screen.getByText('Hide')
      await user.click(hideButton)

      expect(screen.queryByAltText('Test image 1')).not.toBeInTheDocument()
      expect(screen.queryByAltText('Test image 2')).not.toBeInTheDocument()
      expect(screen.getByText('Show')).toBeInTheDocument()

      // Show images again
      const showButton = screen.getByText('Show')
      await user.click(showButton)

      expect(screen.getByAltText('Test image 1')).toBeInTheDocument()
      expect(screen.getByAltText('Test image 2')).toBeInTheDocument()
    })

    it('should trigger callbacks from ExtractedContent', async () => {
      const user = userEvent.setup()
      const mockOnClear = vi.fn()
      const mockOnProcess = vi.fn()

      render(
        <ExtractedContent
          content={mockExtractedContent}
          onClear={mockOnClear}
          onProcessWithAI={mockOnProcess}
        />
      )

      // Test clear
      const clearButton = screen.getByRole('button', { name: /clear content/i })
      await user.click(clearButton)
      expect(mockOnClear).toHaveBeenCalledTimes(1)

      // Test process
      const processButton = screen.getByRole('button', { name: /transform with chrome ai/i })
      await user.click(processButton)
      expect(mockOnProcess).toHaveBeenCalledTimes(1)
    })
  })

  describe('Format Selection and Output Integration', () => {
    it('should display correct format count', () => {
      render(
        <FormattedOutput
          results={{
            bullets: 'content1',
            paragraphs: 'content2',
            steps: 'content3',
          }}
          formats={['bullets', 'paragraphs', 'steps']}
        />
      )

      expect(screen.getByText('3 formats generated')).toBeInTheDocument()
    })

    it('should display single format correctly', () => {
      render(
        <FormattedOutput results={{ bullets: 'test content' }} formats={['bullets']} />
      )

      expect(screen.getByText('1 format generated')).toBeInTheDocument()
    })

    it('should display tip for multiple formats', () => {
      render(
        <FormattedOutput
          results={{ bullets: 'c1', paragraphs: 'c2' }}
          formats={['bullets', 'paragraphs']}
        />
      )

      expect(screen.getByText('Tip: Compare outputs')).toBeInTheDocument()
    })

    it('should not display tip for single format', () => {
      render(<FormattedOutput results={{ bullets: 'c1' }} formats={['bullets']} />)

      expect(screen.queryByText('Tip: Compare outputs')).not.toBeInTheDocument()
    })
  })

  describe('URL Submission Flow', () => {
    it('should call onSubmit when valid URL is entered and submitted', async () => {
      const user = userEvent.setup()
      const mockOnSubmit = vi.fn()

      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByRole('textbox')
      await user.type(input, 'https://example.com/article')

      const submitButton = screen.getByRole('button', { name: /extract/i })
      await user.click(submitButton)

      expect(mockOnSubmit).toHaveBeenCalledWith('https://example.com/article')
    })

    it('should not submit when input is empty', async () => {
      const user = userEvent.setup()
      const mockOnSubmit = vi.fn()

      render(<URLInput onSubmit={mockOnSubmit} />)

      const submitButton = screen.getByRole('button', { name: /extract/i })
      await user.click(submitButton)

      expect(mockOnSubmit).not.toHaveBeenCalled()
    })

    it('should not submit when loading', async () => {
      const user = userEvent.setup()
      const mockOnSubmit = vi.fn()

      render(<URLInput onSubmit={mockOnSubmit} isLoading={true} />)

      const submitButton = screen.getByRole('button', { name: /extract/i })
      expect(submitButton).toBeDisabled()

      // Try to click (should not work since button is disabled)
      await user.click(submitButton)

      // Should never be called when loading
      expect(mockOnSubmit).not.toHaveBeenCalled()
    })
  })

  describe('Empty State Handling', () => {
    it('should handle empty results gracefully', () => {
      const { container } = render(<FormattedOutput results={{}} formats={[]} />)

      expect(container.querySelector('[data-testid^="format-section-"]')).not.toBeInTheDocument()
    })

    it('should display zero formats message', () => {
      render(<FormattedOutput results={{}} formats={[]} />)

      expect(screen.getByText('0 formats generated')).toBeInTheDocument()
    })
  })
})
