import { useCallback, useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Logo } from '@/components/common/Logo'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { HelpButton } from '@/components/help/HelpButton'
import { useHelpPanelContext } from '@/components/help/HelpPanelContext'
import { primaryNavigation, secondaryNavigation, type NavItem } from '@/config/navigation'

const desktopNavClassName = ({ isActive }: { isActive: boolean }) =>
  [
    'flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500',
    isActive
      ? 'bg-synapse-50 text-synapse-700 shadow-soft dark:bg-synapse-500/15 dark:text-synapse-100'
      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white',
  ].join(' ')

const renderDesktopNav = (item: NavItem) => {
  if (item.external) {
    return (
      <a
        key={item.to}
        href={item.to}
        target="_blank"
        rel="noreferrer"
        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-white"
      >
        {item.label}
        <svg
          className="h-4 w-4 text-neutral-400"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          fill="none"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 6h8m0 0v8m0-8L6 18" />
        </svg>
      </a>
    )
  }

  return (
    <NavLink key={item.to} to={item.to} className={desktopNavClassName}>
      {item.label}
    </NavLink>
  )
}

const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'block rounded-xl px-4 py-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500',
    isActive
      ? 'bg-synapse-100 text-synapse-700 dark:bg-synapse-500/20 dark:text-synapse-100'
      : 'text-neutral-800 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800 dark:hover:text-neutral-50',
  ].join(' ')

export const AppHeader = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { openHelp } = useHelpPanelContext()
  const menuTriggerRef = useRef<HTMLButtonElement>(null)
  const mobileMenuRef = useRef<HTMLDivElement>(null)

  const closeMobileMenu = useCallback((focusTrigger = false) => {
    setIsMobileMenuOpen(false)
    if (focusTrigger) {
      menuTriggerRef.current?.focus()
    }
  }, [])

  useEffect(() => {
    if (!isMobileMenuOpen) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeMobileMenu(true)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isMobileMenuOpen, closeMobileMenu])

  useEffect(() => {
    if (!isMobileMenuOpen) {
      return
    }

    const menuEl = mobileMenuRef.current
    if (!menuEl) {
      return
    }

    const focusableSelector = [
      'a[href]',
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])',
    ].join(',')

    const getFocusableElements = () => {
      const focusable = Array.from(menuEl.querySelectorAll<HTMLElement>(focusableSelector))
      return focusable.filter(
        (element) => !element.hasAttribute('data-focus-guard') && element.offsetParent !== null,
      )
    }

    const focusableElements = getFocusableElements()
    if (focusableElements.length > 0) {
      focusableElements[0].focus()
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') {
        return
      }

      if (!menuEl.contains(document.activeElement)) {
        return
      }

      const elements = getFocusableElements()
      if (elements.length === 0) {
        event.preventDefault()
        return
      }

      const first = elements[0]
      const last = elements[elements.length - 1]

      if (event.shiftKey) {
        if (document.activeElement === first) {
          event.preventDefault()
          last.focus()
        }
      } else if (document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isMobileMenuOpen])

  const renderMobileNav = (item: NavItem) => {
    if (item.external) {
      return (
        <a
          key={item.to}
          href={item.to}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
          onClick={() => closeMobileMenu(true)}
        >
          <span>{item.label}</span>
          <svg
            className="h-4 w-4 text-neutral-400"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            fill="none"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 6h8m0 0v8m0-8L6 18" />
          </svg>
        </a>
      )
    }

    return (
      <NavLink
        key={item.to}
        to={item.to}
        className={mobileNavLinkClass}
        onClick={() => closeMobileMenu(true)}
      >
        {item.label}
      </NavLink>
    )
  }

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200/70 bg-white/80 backdrop-blur-md transition dark:border-neutral-800/80 dark:bg-neutral-950/70">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            ref={menuTriggerRef}
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 transition hover:border-neutral-400 hover:text-neutral-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-neutral-500 dark:hover:text-white lg:hidden"
            aria-label="Open navigation"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              fill="none"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <NavLink to="/" aria-label="Go to home" className="flex items-center">
            <Logo />
          </NavLink>
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 lg:flex lg:pl-2"
          >
            {primaryNavigation.map(renderDesktopNav)}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <NavLink
            to="/workspace"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-synapse-600 text-white shadow-brand transition hover:bg-synapse-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500 lg:hidden"
            aria-label="Open workspace"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              fill="none"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </NavLink>
          <HelpButton variant="icon" onClick={openHelp} />
          <ThemeToggle />
          <NavLink
            to="/workspace"
            className="hidden items-center gap-2 rounded-xl bg-synapse-600 px-4 py-2 text-sm font-semibold text-white shadow-brand transition hover:bg-synapse-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500 lg:inline-flex"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              fill="none"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M13 7H7a4 4 0 00-4 4v5a4 4 0 004 4h10a4 4 0 004-4v-3"
              />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 3h6v6M10 14l11-11" />
            </svg>
            Open workspace
          </NavLink>
        </div>
      </div>
      {isMobileMenuOpen && (
        <div className="lg:hidden">
          <div
            className="fixed inset-0 z-40 bg-neutral-900/50 backdrop-blur-sm dark:bg-black/70"
            onClick={() => closeMobileMenu(true)}
            role="presentation"
          />
          <div
            ref={mobileMenuRef}
            className="fixed inset-x-0 top-[72px] z-50 mx-4 rounded-3xl border border-neutral-200 bg-white/95 p-4 shadow-xl dark:border-neutral-700 dark:bg-neutral-900/95"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-menu-title"
          >
            <h2 id="mobile-menu-title" className="sr-only">
              Navigation menu
            </h2>
            <div className="space-y-3">
              <nav aria-label="Primary">
                <div className="space-y-2">{primaryNavigation.map(renderMobileNav)}</div>
              </nav>
              <nav aria-label="Secondary" className="space-y-2">
                {secondaryNavigation.map((item) => (
                  <a
                    key={item.to}
                    href={item.to}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800 dark:hover:text-neutral-50"
                    onClick={() => closeMobileMenu(true)}
                  >
                    <span>{item.label}</span>
                    <svg
                      className="h-4 w-4 text-neutral-400"
                      viewBox="0 0 24 24"
                      strokeWidth={1.5}
                      stroke="currentColor"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6h8m0 0v8m0-8L6 18" />
                    </svg>
                  </a>
                ))}
              </nav>
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-700 dark:bg-neutral-800">
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                  Theme
                </p>
                <div className="mt-2">
                  <ThemeToggle />
                </div>
              </div>
              <button
                type="button"
                onClick={() => closeMobileMenu(true)}
                className="w-full rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:border-neutral-500 dark:hover:bg-neutral-800"
              >
                Close menu
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
