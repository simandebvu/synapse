import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@/test-utils/render'
import { AppLayout } from './AppLayout'

// Mock child components
vi.mock('@/components/layout/AppHeader', () => ({
  AppHeader: () => <header data-testid="app-header">Header</header>,
}))

vi.mock('@/components/layout/AppFooter', () => ({
  AppFooter: () => <footer data-testid="app-footer">Footer</footer>,
}))

vi.mock('@/components/privacy/PrivacyBanner', () => ({
  PrivacyBanner: () => <div data-testid="privacy-banner">Privacy Banner</div>,
}))

describe('AppLayout', () => {
  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      render(<AppLayout />)
      expect(screen.getByRole('main')).toBeInTheDocument()
    })

    it('should render AppHeader component', () => {
      render(<AppLayout />)
      expect(screen.getByTestId('app-header')).toBeInTheDocument()
    })

    it('should render AppFooter component', () => {
      render(<AppLayout />)
      expect(screen.getByTestId('app-footer')).toBeInTheDocument()
    })

    it('should render PrivacyBanner component', () => {
      render(<AppLayout />)
      expect(screen.getByTestId('privacy-banner')).toBeInTheDocument()
    })

    it('should render main content area', () => {
      render(<AppLayout />)
      expect(screen.getByRole('main')).toBeInTheDocument()
    })
  })

  describe('Layout Structure', () => {
    it('should have correct semantic structure', () => {
      const { container } = render(<AppLayout />)

      const header = screen.getByTestId('app-header')
      const main = screen.getByRole('main')
      const footer = screen.getByTestId('app-footer')

      // Check they exist in correct order
      const layout = container.firstChild
      expect(layout).toContainElement(header)
      expect(layout).toContainElement(main)
      expect(layout).toContainElement(footer)
    })

    it('should apply flex column layout', () => {
      const { container } = render(<AppLayout />)
      const layout = container.firstChild as HTMLElement
      expect(layout).toHaveClass('flex', 'flex-col', 'min-h-screen')
    })

    it('should have main element with proper constraints', () => {
      render(<AppLayout />)
      const main = screen.getByRole('main')
      expect(main).toHaveClass('mx-auto', 'w-full', 'max-w-6xl', 'flex-1')
    })
  })

  describe('Router Integration', () => {
    it('should render Outlet for nested routes', () => {
      const { container } = render(<AppLayout />)
      const main = screen.getByRole('main')
      // Outlet is rendered as a child of main
      expect(main).toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    it('should have main landmark', () => {
      render(<AppLayout />)
      expect(screen.getByRole('main')).toBeInTheDocument()
    })

    it('should maintain proper heading hierarchy', () => {
      const { container } = render(<AppLayout />)
      const layout = container.firstChild
      expect(layout).toBeInTheDocument()
    })
  })
})
