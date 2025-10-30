import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@/test-utils/render'
import userEvent from '@testing-library/user-event'
import { ExtractedContent } from './ExtractedContent'
import type { ExtractedContent as ExtractedContentType } from '@/lib/content-extraction'

describe('ExtractedContent', () => {
  const mockContent: ExtractedContentType = {
    title: 'Test Article Title',
    content: '<p>This is the HTML content from the article.</p>'.repeat(50),
    url: 'https://example.com/test-article',
    metadata: {
      byline: 'John Doe',
      excerpt: 'This is a test excerpt describing the article content.',
      wordCount: 1500,
      readingTimeMinutes: 7,
      length: 7500,
    },
    images: [
      { src: 'https://example.com/image1.jpg', alt: 'Test image 1', title: 'Image 1 title' },
      { src: 'https://example.com/image2.jpg', alt: 'Test image 2' },
      { src: 'https://example.com/image3.jpg', alt: '' },
    ],
    textContent: 'This is the extracted text content from the article. '.repeat(50),
  }

  const mockOnClear = vi.fn()
  const mockOnProcessWithAI = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<ExtractedContent content={mockContent} />)
      expect(container).toBeInTheDocument()
    })

    it('should display "Article extracted" badge', () => {
      render(<ExtractedContent content={mockContent} />)
      expect(screen.getByText('Article extracted')).toBeInTheDocument()
    })

    it('should display article title', () => {
      render(<ExtractedContent content={mockContent} />)
      expect(screen.getByText('Test Article Title')).toBeInTheDocument()
    })
  })

  describe('Metadata Display', () => {
    it('should display byline', () => {
      render(<ExtractedContent content={mockContent} />)
      expect(screen.getByText(/By John Doe/)).toBeInTheDocument()
    })

    it('should not display byline if not provided', () => {
      const contentWithoutByline: ExtractedContentType = {
        ...mockContent,
        metadata: { ...mockContent.metadata, byline: undefined },
      }
      render(<ExtractedContent content={contentWithoutByline} />)
      expect(screen.queryByText(/By/)).not.toBeInTheDocument()
    })

    it('should display excerpt', () => {
      render(<ExtractedContent content={mockContent} />)
      expect(
        screen.getByText('This is a test excerpt describing the article content.')
      ).toBeInTheDocument()
    })

    it('should not display excerpt if not provided', () => {
      const contentWithoutExcerpt: ExtractedContentType = {
        ...mockContent,
        metadata: { ...mockContent.metadata, excerpt: undefined },
      }
      render(<ExtractedContent content={contentWithoutExcerpt} />)
      expect(
        screen.queryByText('This is a test excerpt describing the article content.')
      ).not.toBeInTheDocument()
    })

    it('should display word count', () => {
      render(<ExtractedContent content={mockContent} />)
      expect(screen.getByText(/1,500 words/)).toBeInTheDocument()
    })

    it('should display reading time', () => {
      render(<ExtractedContent content={mockContent} />)
      expect(screen.getByText(/7 min read/)).toBeInTheDocument()
    })

    it('should display image count when images exist', () => {
      render(<ExtractedContent content={mockContent} />)
      expect(screen.getByText(/3 images/)).toBeInTheDocument()
    })

    it('should use singular "image" for single image', () => {
      const contentWithOneImage: ExtractedContentType = {
        ...mockContent,
        images: [{ src: 'https://example.com/image1.jpg', alt: 'Test image' }],
      }
      render(<ExtractedContent content={contentWithOneImage} />)
      expect(screen.getByText(/1 image/)).toBeInTheDocument()
      expect(screen.queryByText(/1 images/)).not.toBeInTheDocument()
    })

    it('should not display image count when no images', () => {
      const contentWithoutImages: ExtractedContentType = {
        ...mockContent,
        images: [],
      }
      render(<ExtractedContent content={contentWithoutImages} />)
      expect(screen.queryByText(/image/)).not.toBeInTheDocument()
    })
  })

  describe('Images Section', () => {
    it('should render images section when images exist', () => {
      render(<ExtractedContent content={mockContent} />)
      expect(screen.getByText('Extracted Images')).toBeInTheDocument()
    })

    it('should not render images section when no images', () => {
      const contentWithoutImages: ExtractedContentType = {
        ...mockContent,
        images: [],
      }
      render(<ExtractedContent content={contentWithoutImages} />)
      expect(screen.queryByText('Extracted Images')).not.toBeInTheDocument()
    })

    it('should show images by default', () => {
      render(<ExtractedContent content={mockContent} />)
      const image = screen.getByAltText('Test image 1')
      expect(image).toBeInTheDocument()
    })

    it('should toggle images visibility when Show/Hide button clicked', async () => {
      const user = userEvent.setup()
      render(<ExtractedContent content={mockContent} />)

      // Initially visible - button should say "Hide"
      expect(screen.getByText('Hide')).toBeInTheDocument()
      expect(screen.getByAltText('Test image 1')).toBeInTheDocument()

      // Click to hide
      await user.click(screen.getByText('Hide'))
      expect(screen.queryByAltText('Test image 1')).not.toBeInTheDocument()
      expect(screen.getByText('Show')).toBeInTheDocument()

      // Click to show again
      await user.click(screen.getByText('Show'))
      expect(screen.getByAltText('Test image 1')).toBeInTheDocument()
      expect(screen.getByText('Hide')).toBeInTheDocument()
    })

    it('should render image with src and alt attributes', () => {
      render(<ExtractedContent content={mockContent} />)
      const image = screen.getByAltText('Test image 1') as HTMLImageElement
      expect(image).toHaveAttribute('src', 'https://example.com/image1.jpg')
      expect(image).toHaveAttribute('alt', 'Test image 1')
    })

    it('should render image title attribute', () => {
      render(<ExtractedContent content={mockContent} />)
      const image = screen.getByAltText('Test image 1') as HTMLImageElement
      expect(image).toHaveAttribute('title', 'Image 1 title')
    })

    it('should use fallback alt text for images without alt', () => {
      render(<ExtractedContent content={mockContent} />)
      expect(screen.getByAltText('Image 3')).toBeInTheDocument()
    })

    it('should display alt text caption when alt is provided', () => {
      render(<ExtractedContent content={mockContent} />)
      expect(screen.getByText('Test image 1')).toBeInTheDocument()
    })

    it('should limit images to first 6', () => {
      const contentWithManyImages: ExtractedContentType = {
        ...mockContent,
        images: Array.from({ length: 10 }, (_, i) => ({
          src: `https://example.com/image${i}.jpg`,
          alt: `Image ${i}`,
        })),
      }
      render(<ExtractedContent content={contentWithManyImages} />)

      // Should show first 6 images
      expect(screen.getByAltText('Image 0')).toBeInTheDocument()
      expect(screen.getByAltText('Image 5')).toBeInTheDocument()

      // Should not show 7th+ images
      expect(screen.queryByAltText('Image 6')).not.toBeInTheDocument()

      // Should show "+4 more images" message
      expect(screen.getByText(/\+4 more images/)).toBeInTheDocument()
    })

    it('should use singular "more image" for 7 total images', () => {
      const contentWith7Images: ExtractedContentType = {
        ...mockContent,
        images: Array.from({ length: 7 }, (_, i) => ({
          src: `https://example.com/image${i}.jpg`,
          alt: `Image ${i}`,
        })),
      }
      render(<ExtractedContent content={contentWith7Images} />)
      expect(screen.getByText(/\+1 more image$/)).toBeInTheDocument()
    })

    it('should use lazy loading for images', () => {
      render(<ExtractedContent content={mockContent} />)
      const image = screen.getByAltText('Test image 1') as HTMLImageElement
      expect(image).toHaveAttribute('loading', 'lazy')
    })
  })

  describe('Text Content Section', () => {
    it('should render text content section', () => {
      render(<ExtractedContent content={mockContent} />)
      expect(screen.getByText('Text Content')).toBeInTheDocument()
    })

    it('should display text content', () => {
      const shortContent: ExtractedContentType = {
        ...mockContent,
        textContent: 'Short test content',
      }
      render(<ExtractedContent content={shortContent} />)
      expect(screen.getByText('Short test content')).toBeInTheDocument()
    })

    it('should truncate long text to 2000 characters', () => {
      const longText = 'a'.repeat(3000)
      const contentWithLongText: ExtractedContentType = {
        ...mockContent,
        textContent: longText,
      }
      const { container } = render(<ExtractedContent content={contentWithLongText} />)

      const textElement = container.querySelector('.whitespace-pre-wrap')
      expect(textElement?.textContent).toContain('...')
      expect(textElement?.textContent?.length).toBeLessThan(longText.length)
    })

    it('should show character count indicator for truncated text', () => {
      const longText = 'a'.repeat(3000)
      const contentWithLongText: ExtractedContentType = {
        ...mockContent,
        textContent: longText,
      }
      render(<ExtractedContent content={contentWithLongText} />)
      expect(screen.getByText(/Showing first 2000 characters of 3,000 total/)).toBeInTheDocument()
    })

    it('should not show character count indicator for short text', () => {
      const shortContent: ExtractedContentType = {
        ...mockContent,
        textContent: 'Short content',
      }
      render(<ExtractedContent content={shortContent} />)
      expect(screen.queryByText(/Showing first/)).not.toBeInTheDocument()
    })
  })

  describe('Action Buttons', () => {
    it('should render clear button when onClear provided', () => {
      render(<ExtractedContent content={mockContent} onClear={mockOnClear} />)
      expect(screen.getByRole('button', { name: 'Clear content' })).toBeInTheDocument()
    })

    it('should not render clear button when onClear not provided', () => {
      render(<ExtractedContent content={mockContent} />)
      expect(screen.queryByRole('button', { name: 'Clear content' })).not.toBeInTheDocument()
    })

    it('should call onClear when clear button clicked', async () => {
      const user = userEvent.setup()
      render(<ExtractedContent content={mockContent} onClear={mockOnClear} />)

      await user.click(screen.getByRole('button', { name: 'Clear content' }))
      expect(mockOnClear).toHaveBeenCalledTimes(1)
    })

    it('should render process button when onProcessWithAI provided', () => {
      render(<ExtractedContent content={mockContent} onProcessWithAI={mockOnProcessWithAI} />)
      expect(screen.getByRole('button', { name: 'Transform with Chrome AI' })).toBeInTheDocument()
    })

    it('should not render process button when onProcessWithAI not provided', () => {
      render(<ExtractedContent content={mockContent} />)
      expect(
        screen.queryByRole('button', { name: 'Transform with Chrome AI' })
      ).not.toBeInTheDocument()
    })

    it('should call onProcessWithAI when process button clicked', async () => {
      const user = userEvent.setup()
      render(<ExtractedContent content={mockContent} onProcessWithAI={mockOnProcessWithAI} />)

      await user.click(screen.getByRole('button', { name: 'Transform with Chrome AI' }))
      expect(mockOnProcessWithAI).toHaveBeenCalledTimes(1)
    })
  })

  describe('Layout and Styling', () => {
    it('should have flex column layout', () => {
      const { container } = render(<ExtractedContent content={mockContent} />)
      const wrapper = container.firstChild as HTMLElement
      expect(wrapper).toHaveClass('flex', 'flex-col', 'gap-6')
    })

    it('should have rounded card styling for metadata', () => {
      const { container } = render(<ExtractedContent content={mockContent} />)
      const metadataCard = container.querySelector('.rounded-2xl.bg-white')
      expect(metadataCard).toBeInTheDocument()
    })

    it('should have badge styling for "Article extracted"', () => {
      const { container } = render(<ExtractedContent content={mockContent} />)
      const badge = container.querySelector('.rounded-full.bg-primary-100')
      expect(badge).toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    it('should have proper button labels', () => {
      render(
        <ExtractedContent
          content={mockContent}
          onClear={mockOnClear}
          onProcessWithAI={mockOnProcessWithAI}
        />
      )

      expect(screen.getByRole('button', { name: 'Clear content' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Transform with Chrome AI' })).toBeInTheDocument()
    })

    it('should use semantic heading elements', () => {
      const { container } = render(<ExtractedContent content={mockContent} />)

      // Title should be h2
      const h2 = container.querySelector('h2')
      expect(h2?.textContent).toBe('Test Article Title')

      // Section titles should be h3
      const h3Elements = container.querySelectorAll('h3')
      expect(h3Elements.length).toBeGreaterThan(0)
    })

    it('should have proper image alt attributes', () => {
      render(<ExtractedContent content={mockContent} />)
      expect(screen.getByAltText('Test image 1')).toBeInTheDocument()
      expect(screen.getByAltText('Test image 2')).toBeInTheDocument()
      expect(screen.getByAltText('Image 3')).toBeInTheDocument()
    })
  })

  describe('Edge Cases', () => {
    it('should handle zero word count', () => {
      const contentWithZeroWords: ExtractedContentType = {
        ...mockContent,
        metadata: { ...mockContent.metadata, wordCount: 0 },
      }
      render(<ExtractedContent content={contentWithZeroWords} />)
      expect(screen.getByText(/0 words/)).toBeInTheDocument()
    })

    it('should handle empty text content', () => {
      const contentWithEmptyText: ExtractedContentType = {
        ...mockContent,
        textContent: '',
      }
      render(<ExtractedContent content={contentWithEmptyText} />)
      expect(screen.getByText('Text Content')).toBeInTheDocument()
    })

    it('should handle exactly 2000 characters', () => {
      const exactText = 'a'.repeat(2000)
      const contentWithExactText: ExtractedContentType = {
        ...mockContent,
        textContent: exactText,
      }
      const { container } = render(<ExtractedContent content={contentWithExactText} />)

      const textElement = container.querySelector('.whitespace-pre-wrap')
      expect(textElement?.textContent).not.toContain('...')
      expect(screen.queryByText(/Showing first/)).not.toBeInTheDocument()
    })

    it('should handle 2001 characters (just over limit)', () => {
      const slightlyLongText = 'a'.repeat(2001)
      const contentWithSlightlyLongText: ExtractedContentType = {
        ...mockContent,
        textContent: slightlyLongText,
      }
      const { container } = render(<ExtractedContent content={contentWithSlightlyLongText} />)

      const textElement = container.querySelector('.whitespace-pre-wrap')
      expect(textElement?.textContent).toContain('...')
      expect(screen.getByText(/Showing first 2000 characters of 2,001 total/)).toBeInTheDocument()
    })
  })
})
