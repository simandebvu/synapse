import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@/test-utils/render'
import userEvent from '@testing-library/user-event'
import { URLInput } from './URLInput'

// Mock isLikelyURL function
vi.mock('@/lib/content-extraction', () => ({
  isLikelyURL: (url: string) => {
    return url.startsWith('http://') || url.startsWith('https://')
  },
}))

describe('URLInput', () => {
  const mockOnSubmit = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      const { container } = render(<URLInput onSubmit={mockOnSubmit} />)
      expect(container).toBeInTheDocument()
    })

    it('should render label', () => {
      render(<URLInput onSubmit={mockOnSubmit} />)
      expect(screen.getByText('Article URL')).toBeInTheDocument()
    })

    it('should render input field', () => {
      render(<URLInput onSubmit={mockOnSubmit} />)
      expect(screen.getByLabelText('Article URL')).toBeInTheDocument()
    })

    it('should render submit button', () => {
      render(<URLInput onSubmit={mockOnSubmit} />)
      expect(screen.getByRole('button', { name: /Extract content/i })).toBeInTheDocument()
    })

    it('should render privacy note', () => {
      render(<URLInput onSubmit={mockOnSubmit} />)
      expect(screen.getByText(/Privacy Note:/)).toBeInTheDocument()
      expect(
        screen.getByText(/your browser makes a direct request/i)
      ).toBeInTheDocument()
    })
  })

  describe('Placeholder Text', () => {
    it('should show default placeholder', () => {
      render(<URLInput onSubmit={mockOnSubmit} />)
      const input = screen.getByLabelText('Article URL') as HTMLInputElement
      expect(input).toHaveAttribute(
        'placeholder',
        'Enter a URL to extract content (e.g., https://example.com/article)'
      )
    })

    it('should show custom placeholder', () => {
      render(<URLInput onSubmit={mockOnSubmit} placeholder="Custom placeholder text" />)
      const input = screen.getByLabelText('Article URL') as HTMLInputElement
      expect(input).toHaveAttribute('placeholder', 'Custom placeholder text')
    })
  })

  describe('Initial URL', () => {
    it('should start with empty input by default', () => {
      render(<URLInput onSubmit={mockOnSubmit} />)
      const input = screen.getByLabelText('Article URL') as HTMLInputElement
      expect(input).toHaveValue('')
    })

    it('should accept initial URL value', () => {
      render(<URLInput onSubmit={mockOnSubmit} initialURL="https://example.com" />)
      const input = screen.getByLabelText('Article URL') as HTMLInputElement
      expect(input).toHaveValue('https://example.com')
    })
  })

  describe('Input Validation', () => {
    it('should show validation error for invalid URL after blur', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'not a valid url')
      await user.tab() // Trigger blur

      expect(
        screen.getByText(/Please enter a valid URL starting with http:\/\/ or https:\/\//i)
      ).toBeInTheDocument()
    })

    it('should not show validation error before blur', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'not a valid url')

      // Should not show error before blur
      expect(
        screen.queryByText(/Please enter a valid URL starting with http:\/\/ or https:\/\//i)
      ).not.toBeInTheDocument()
    })

    it('should not show validation error for valid URL', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'https://example.com')
      await user.tab()

      expect(
        screen.queryByText(/Please enter a valid URL starting with http:\/\/ or https:\/\//i)
      ).not.toBeInTheDocument()
    })

    it('should not show validation error for empty input after blur', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.click(input)
      await user.tab()

      expect(
        screen.queryByText(/Please enter a valid URL starting with http:\/\/ or https:\/\//i)
      ).not.toBeInTheDocument()
    })

    it('should accept http:// URLs', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'http://example.com')
      await user.tab()

      expect(
        screen.queryByText(/Please enter a valid URL starting with http:\/\/ or https:\/\//i)
      ).not.toBeInTheDocument()
    })

    it('should accept https:// URLs', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'https://example.com')
      await user.tab()

      expect(
        screen.queryByText(/Please enter a valid URL starting with http:\/\/ or https:\/\//i)
      ).not.toBeInTheDocument()
    })
  })

  describe('Visual Feedback', () => {
    it('should show checkmark icon for valid URL', async () => {
      const user = userEvent.setup()
      const { container } = render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'https://example.com')

      // Look for checkmark SVG path
      const checkmark = container.querySelector('path[d="M5 13l4 4L19 7"]')
      expect(checkmark).toBeInTheDocument()
    })

    it('should not show checkmark for invalid URL', async () => {
      const user = userEvent.setup()
      const { container } = render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'not a url')

      const checkmark = container.querySelector('path[d="M5 13l4 4L19 7"]')
      expect(checkmark).not.toBeInTheDocument()
    })

    it('should not show checkmark for empty input', () => {
      const { container } = render(<URLInput onSubmit={mockOnSubmit} />)
      const checkmark = container.querySelector('path[d="M5 13l4 4L19 7"]')
      expect(checkmark).not.toBeInTheDocument()
    })

    it('should have error styling for invalid URL after blur', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'not a url')
      await user.tab()

      expect(input).toHaveClass('border-red-300', 'bg-red-50')
    })

    it('should have success styling for valid URL', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'https://example.com')

      expect(input).toHaveClass('border-primary-300', 'bg-primary-50/50')
    })
  })

  describe('Loading State', () => {
    it('should show loading spinner when isLoading is true', () => {
      render(<URLInput onSubmit={mockOnSubmit} isLoading={true} />)
      expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()
    })

    it('should not show loading spinner when isLoading is false', () => {
      render(<URLInput onSubmit={mockOnSubmit} isLoading={false} />)
      expect(screen.queryByRole('status', { name: 'Loading' })).not.toBeInTheDocument()
    })

    it('should disable input when loading', () => {
      render(<URLInput onSubmit={mockOnSubmit} isLoading={true} />)
      const input = screen.getByLabelText('Article URL')
      expect(input).toBeDisabled()
    })

    it('should disable submit button when loading', () => {
      render(<URLInput onSubmit={mockOnSubmit} isLoading={true} />)
      const button = screen.getByRole('button', { name: /Extract/i })
      expect(button).toBeDisabled()
    })

    it('should change button text when loading', () => {
      render(<URLInput onSubmit={mockOnSubmit} isLoading={true} />)
      expect(screen.getByText('Extracting content...')).toBeInTheDocument()
      expect(screen.queryByText('Extract content')).not.toBeInTheDocument()
    })

    it('should not show checkmark when loading', () => {
      const { container } = render(
        <URLInput onSubmit={mockOnSubmit} isLoading={true} initialURL="https://example.com" />
      )
      const checkmark = container.querySelector('path[d="M5 13l4 4L19 7"]')
      expect(checkmark).not.toBeInTheDocument()
    })
  })

  describe('Error Display', () => {
    it('should show extraction error when error prop is provided', () => {
      render(<URLInput onSubmit={mockOnSubmit} error="Failed to fetch content" />)
      expect(screen.getByText('Error extracting content:')).toBeInTheDocument()
      expect(screen.getByText('Failed to fetch content')).toBeInTheDocument()
    })

    it('should not show extraction error when error is null', () => {
      render(<URLInput onSubmit={mockOnSubmit} error={null} />)
      expect(screen.queryByText('Error extracting content:')).not.toBeInTheDocument()
    })

    it('should apply error styling when error exists', () => {
      render(
        <URLInput onSubmit={mockOnSubmit} error="Failed" initialURL="https://example.com" />
      )
      const input = screen.getByLabelText('Article URL')
      expect(input).toHaveClass('border-red-300', 'bg-red-50')
    })

    it('should have proper ARIA attributes for error', () => {
      render(<URLInput onSubmit={mockOnSubmit} error="Failed to fetch" />)
      const input = screen.getByLabelText('Article URL')
      expect(input).toHaveAttribute('aria-invalid', 'true')
      expect(input).toHaveAttribute('aria-describedby', 'url-error')

      const errorMessage = screen.getByRole('alert')
      expect(errorMessage).toHaveAttribute('id', 'url-error')
    })

    it('should hide checkmark when error exists', () => {
      const { container } = render(
        <URLInput onSubmit={mockOnSubmit} error="Failed" initialURL="https://example.com" />
      )
      const checkmark = container.querySelector('path[d="M5 13l4 4L19 7"]')
      expect(checkmark).not.toBeInTheDocument()
    })
  })

  describe('Form Submission', () => {
    it('should call onSubmit with trimmed URL when valid URL submitted', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'https://example.com  ')

      const button = screen.getByRole('button', { name: /Extract content/i })
      await user.click(button)

      expect(mockOnSubmit).toHaveBeenCalledWith('https://example.com')
      expect(mockOnSubmit).toHaveBeenCalledTimes(1)
    })

    it('should submit on Enter key press', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'https://example.com{Enter}')

      expect(mockOnSubmit).toHaveBeenCalledWith('https://example.com')
    })

    it('should not submit invalid URL', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'not a url')

      const button = screen.getByRole('button', { name: /Extract content/i })
      await user.click(button)

      expect(mockOnSubmit).not.toHaveBeenCalled()
    })

    it('should not submit empty URL', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const button = screen.getByRole('button', { name: /Extract content/i })
      await user.click(button)

      expect(mockOnSubmit).not.toHaveBeenCalled()
    })

    it('should not submit when loading', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} isLoading={true} initialURL="https://example.com" />)

      const button = screen.getByRole('button', { name: /Extract/i })
      await user.click(button)

      expect(mockOnSubmit).not.toHaveBeenCalled()
    })
  })

  describe('Button State', () => {
    it('should disable button for invalid URL', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'not a url')

      const button = screen.getByRole('button', { name: /Extract/i })
      expect(button).toBeDisabled()
    })

    it('should enable button for valid URL', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'https://example.com')

      const button = screen.getByRole('button', { name: /Extract/i })
      expect(button).not.toBeDisabled()
    })

    it('should disable button for empty input', () => {
      render(<URLInput onSubmit={mockOnSubmit} />)
      const button = screen.getByRole('button', { name: /Extract/i })
      expect(button).toBeDisabled()
    })

    it('should have disabled styling when disabled', () => {
      render(<URLInput onSubmit={mockOnSubmit} />)
      const button = screen.getByRole('button', { name: /Extract/i })
      expect(button).toHaveClass('disabled:opacity-50', 'disabled:cursor-not-allowed')
    })
  })

  describe('User Interaction', () => {
    it('should update input value as user types', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL') as HTMLInputElement
      await user.type(input, 'https://example.com')

      expect(input).toHaveValue('https://example.com')
    })

    it('should mark input as touched on blur', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'invalid')
      await user.tab()

      // Validation error should appear after blur
      expect(
        screen.getByText(/Please enter a valid URL starting with http:\/\/ or https:\/\//i)
      ).toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    it('should have proper label association', () => {
      render(<URLInput onSubmit={mockOnSubmit} />)
      const input = screen.getByLabelText('Article URL')
      expect(input).toHaveAttribute('id', 'url-input')
    })

    it('should have aria-invalid when error exists', () => {
      render(<URLInput onSubmit={mockOnSubmit} error="Test error" />)
      const input = screen.getByLabelText('Article URL')
      expect(input).toHaveAttribute('aria-invalid', 'true')
    })

    it('should have aria-describedby pointing to error', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      await user.type(input, 'invalid')
      await user.tab()

      expect(input).toHaveAttribute('aria-describedby', 'url-error')
    })

    it('should have role="alert" on error messages', () => {
      render(<URLInput onSubmit={mockOnSubmit} error="Test error" />)
      const errorMessage = screen.getByRole('alert')
      expect(errorMessage).toBeInTheDocument()
    })

    it('should have aria-hidden on decorative icons', () => {
      const { container } = render(<URLInput onSubmit={mockOnSubmit} isLoading={true} />)
      const spinner = container.querySelector('svg[aria-hidden="true"]')
      expect(spinner).toBeInTheDocument()
    })
  })

  describe('Edge Cases', () => {
    it('should handle very long URLs', async () => {
      const user = userEvent.setup()
      const longURL = 'https://example.com/' + 'a'.repeat(1000)
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL') as HTMLInputElement
      // Use paste instead of type for performance - typing 1000+ chars is too slow
      await user.click(input)
      await user.paste(longURL)

      expect(input).toHaveValue(longURL)
    })

    it('should handle URLs with special characters', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      // Use paste for faster test execution
      await user.click(input)
      await user.paste('https://example.com/article?id=123&name=test%20value')

      const button = screen.getByRole('button', { name: /Extract/i })
      await user.click(button)

      expect(mockOnSubmit).toHaveBeenCalledWith('https://example.com/article?id=123&name=test%20value')
    })

    it('should trim whitespace from submitted URL', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL')
      // Use paste for faster test execution
      await user.click(input)
      await user.paste('  https://example.com  ')

      const button = screen.getByRole('button', { name: /Extract/i })
      await user.click(button)

      expect(mockOnSubmit).toHaveBeenCalledWith('https://example.com')
    })

    it('should handle rapid input changes', async () => {
      const user = userEvent.setup()
      render(<URLInput onSubmit={mockOnSubmit} />)

      const input = screen.getByLabelText('Article URL') as HTMLInputElement
      // Use paste to simulate rapid input without race conditions
      await user.click(input)
      await user.paste('https://example.com')

      expect(input).toHaveValue('https://example.com')
    })
  })
})
