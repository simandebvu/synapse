import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@/test-utils/render'
import userEvent from '@testing-library/user-event'
import { AppHeader } from './AppHeader'

// Mock child components
vi.mock('@/components/common/Logo', () => ({
  Logo: () => <div data-testid="logo">Logo</div>,
}))

vi.mock('@/components/common/ThemeToggle', () => ({
  ThemeToggle: () => <button data-testid="theme-toggle">Theme Toggle</button>,
}))

// Mock navigation config
vi.mock('@/config/navigation', () => ({
  primaryNavigation: [
    { to: '/features', label: 'Features', external: false },
    { to: 'https://github.com/test', label: 'GitHub', external: true },
  ],
  secondaryNavigation: [
    { to: 'https://docs.example.com', label: 'Documentation', external: true },
  ],
}))

describe('AppHeader', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Basic Rendering', () => {
    it('should render without crashing', () => {
      render(<AppHeader />)
      expect(screen.getByRole('banner')).toBeInTheDocument()
    })

    it('should render Logo component', () => {
      render(<AppHeader />)
      expect(screen.getByTestId('logo')).toBeInTheDocument()
    })

    it('should render ThemeToggle components', () => {
      render(<AppHeader />)
      const themeToggles = screen.getAllByTestId('theme-toggle')
      expect(themeToggles.length).toBeGreaterThan(0)
    })

    it('should render workspace button', () => {
      render(<AppHeader />)
      const workspaceLinks = screen.getAllByRole('link', { name: /workspace/i })
      expect(workspaceLinks.length).toBeGreaterThan(0)
    })
  })

  describe('Mobile Menu', () => {
    it('should render mobile menu toggle button', () => {
      render(<AppHeader />)
      expect(screen.getByLabelText(/open navigation/i)).toBeInTheDocument()
    })

    it('should not show mobile menu by default', () => {
      render(<AppHeader />)
      expect(screen.queryByRole('presentation')).not.toBeInTheDocument()
    })

    it('should open mobile menu when toggle button clicked', async () => {
      const user = userEvent.setup()
      render(<AppHeader />)

      const toggleButton = screen.getByLabelText(/open navigation/i)
      await user.click(toggleButton)

      expect(screen.getByRole('presentation')).toBeInTheDocument()
    })

    it('should close mobile menu when backdrop clicked', async () => {
      const user = userEvent.setup()
      render(<AppHeader />)

      // Open menu
      const toggleButton = screen.getByLabelText(/open navigation/i)
      await user.click(toggleButton)

      // Click backdrop
      const backdrop = screen.getByRole('presentation')
      await user.click(backdrop)

      expect(screen.queryByRole('presentation')).not.toBeInTheDocument()
    })

    it('should close mobile menu when close button clicked', async () => {
      const user = userEvent.setup()
      render(<AppHeader />)

      // Open menu
      await user.click(screen.getByLabelText(/open navigation/i))

      // Click close button
      const closeButton = screen.getByRole('button', { name: /close menu/i })
      await user.click(closeButton)

      expect(screen.queryByRole('presentation')).not.toBeInTheDocument()
    })

    it('should close mobile menu on Escape key', async () => {
      const user = userEvent.setup()
      render(<AppHeader />)

      // Open menu
      await user.click(screen.getByLabelText(/open navigation/i))
      expect(screen.getByRole('presentation')).toBeInTheDocument()

      // Press Escape
      await user.keyboard('{Escape}')

      expect(screen.queryByRole('presentation')).not.toBeInTheDocument()
    })
  })

  describe('Navigation', () => {
    it('should render primary navigation in desktop view', () => {
      render(<AppHeader />)
      expect(screen.getByRole('navigation', { name: /primary/i })).toBeInTheDocument()
    })

    it('should render internal navigation links', () => {
      render(<AppHeader />)
      const featuresLink = screen.getAllByRole('link', { name: /features/i })[0]
      expect(featuresLink).toBeInTheDocument()
      expect(featuresLink).toHaveAttribute('href', '/features')
    })

    it('should render external links with proper attributes', () => {
      render(<AppHeader />)
      const githubLinks = screen.getAllByRole('link', { name: /github/i })

      githubLinks.forEach((link) => {
        expect(link).toHaveAttribute('href', 'https://github.com/test')
        expect(link).toHaveAttribute('target', '_blank')
        expect(link).toHaveAttribute('rel', 'noreferrer')
      })
    })

    it('should close mobile menu when navigation link clicked', async () => {
      const user = userEvent.setup()
      render(<AppHeader />)

      // Open menu
      await user.click(screen.getByLabelText(/open navigation/i))

      // Click a navigation link in mobile menu
      const mobileLinks = screen.getAllByRole('link', { name: /features/i })
      const mobileLink = mobileLinks[mobileLinks.length - 1] // Get mobile version
      await user.click(mobileLink)

      expect(screen.queryByRole('presentation')).not.toBeInTheDocument()
    })
  })

  describe('Workspace Button', () => {
    it('should render mobile workspace button', () => {
      render(<AppHeader />)
      const mobileButton = screen.getByLabelText(/open workspace/i)
      expect(mobileButton).toBeInTheDocument()
      expect(mobileButton).toHaveAttribute('href', '/workspace')
    })

    it('should render desktop workspace button', () => {
      render(<AppHeader />)
      const workspaceButtons = screen.getAllByRole('link', { name: /open workspace/i })
      // Should have both mobile and desktop buttons
      expect(workspaceButtons.length).toBeGreaterThan(0)
      workspaceButtons.forEach((button) => {
        expect(button).toHaveAttribute('href', '/workspace')
      })
    })
  })

  describe('Accessibility', () => {
    it('should have banner landmark', () => {
      render(<AppHeader />)
      expect(screen.getByRole('banner')).toBeInTheDocument()
    })

    it('should have accessible navigation labels', () => {
      render(<AppHeader />)
      expect(screen.getByLabelText(/open navigation/i)).toBeInTheDocument()
    })

    it('should have properly labeled workspace buttons', () => {
      render(<AppHeader />)
      expect(screen.getByLabelText(/open workspace/i)).toBeInTheDocument()
    })

    it('should hide decorative icons from screen readers', () => {
      const { container } = render(<AppHeader />)
      const decorativeIcons = container.querySelectorAll('svg[aria-hidden="true"]')
      expect(decorativeIcons.length).toBeGreaterThan(0)
    })

    it('should have accessible home link', () => {
      render(<AppHeader />)
      const homeLink = screen.getByLabelText(/go to home/i)
      expect(homeLink).toBeInTheDocument()
      expect(homeLink).toHaveAttribute('href', '/')
    })
  })

  describe('Security', () => {
    it('should use noreferrer for all external links', () => {
      render(<AppHeader />)
      const externalLinks = screen.getAllByRole('link').filter((link) => link.getAttribute('target') === '_blank')

      externalLinks.forEach((link) => {
        expect(link).toHaveAttribute('rel', 'noreferrer')
      })
    })
  })

  describe('Responsive Behavior', () => {
    it('should have mobile-only elements', () => {
      const { container } = render(<AppHeader />)
      const mobileElements = container.querySelectorAll('.lg\\:hidden')
      expect(mobileElements.length).toBeGreaterThan(0)
    })

    it('should have desktop-only elements', () => {
      const { container } = render(<AppHeader />)
      const desktopElements = container.querySelectorAll('.hidden.lg\\:flex, .hidden.lg\\:inline-flex')
      expect(desktopElements.length).toBeGreaterThan(0)
    })
  })

  describe('Keyboard Navigation', () => {
    it('should not close menu on non-Escape key press', async () => {
      const user = userEvent.setup()
      render(<AppHeader />)

      // Open menu
      await user.click(screen.getByLabelText(/open navigation/i))
      expect(screen.getByRole('presentation')).toBeInTheDocument()

      // Press another key
      await user.keyboard('a')

      // Menu should still be open
      expect(screen.getByRole('presentation')).toBeInTheDocument()
    })
  })

  describe('Styling', () => {
    it('should have sticky positioning', () => {
      render(<AppHeader />)
      const header = screen.getByRole('banner')
      expect(header).toHaveClass('sticky', 'top-0')
    })

    it('should have backdrop blur effect', () => {
      render(<AppHeader />)
      const header = screen.getByRole('banner')
      expect(header).toHaveClass('backdrop-blur-md')
    })
  })
})
