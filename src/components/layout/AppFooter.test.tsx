import { describe, it, expect } from 'vitest'
import { render, screen } from '@/test-utils/render'
import { AppFooter } from './AppFooter'

describe('AppFooter', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      render(<AppFooter />)
      expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    })

    it('should display copyright with current year', () => {
      render(<AppFooter />)
      const currentYear = new Date().getFullYear()
      expect(screen.getByText(new RegExp(`© ${currentYear} Synapse`))).toBeInTheDocument()
    })

    it('should display privacy-first badge', () => {
      render(<AppFooter />)
      expect(screen.getByText(/No tracking • No analytics • Privacy-first/)).toBeInTheDocument()
    })
  })

  describe('Navigation Links', () => {
    it('should display Privacy Policy link', () => {
      render(<AppFooter />)
      const link = screen.getByRole('link', { name: /privacy policy/i })
      expect(link).toBeInTheDocument()
      expect(link).toHaveAttribute('href', '/privacy')
    })

    it('should display Data & Privacy link', () => {
      render(<AppFooter />)
      const link = screen.getByRole('link', { name: /data & privacy/i })
      expect(link).toBeInTheDocument()
      expect(link).toHaveAttribute('href', '/data')
    })

    it('should display Chrome AI Updates external link', () => {
      render(<AppFooter />)
      const link = screen.getByRole('link', { name: /chrome ai updates/i })
      expect(link).toBeInTheDocument()
      expect(link).toHaveAttribute('href', 'https://chrome.dev/blog/built-in-ai')
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noreferrer')
    })

    it('should display Developer Docs external link', () => {
      render(<AppFooter />)
      const link = screen.getByRole('link', { name: /developer docs/i })
      expect(link).toBeInTheDocument()
      expect(link).toHaveAttribute('href', 'https://developer.chrome.com/docs/ai')
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noreferrer')
    })
  })

  describe('Security', () => {
    it('should use noreferrer for external links', () => {
      render(<AppFooter />)
      const externalLinks = screen.getAllByRole('link').filter((link) => link.getAttribute('target') === '_blank')

      externalLinks.forEach((link) => {
        expect(link).toHaveAttribute('rel', 'noreferrer')
      })
    })
  })

  describe('Accessibility', () => {
    it('should have footer semantic element', () => {
      render(<AppFooter />)
      expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    })

    it('should have accessible links', () => {
      render(<AppFooter />)
      const links = screen.getAllByRole('link')
      expect(links.length).toBeGreaterThan(0)

      links.forEach((link) => {
        expect(link).toHaveAccessibleName()
      })
    })
  })
})
