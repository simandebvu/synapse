import { NavLink } from 'react-router-dom'
import { Logo } from '@/components/common/Logo'
import {
  primaryNavigation,
  secondaryNavigation,
  type NavItem,
} from '@/config/navigation'

const navClassName = ({ isActive }: { isActive: boolean }) =>
  [
    'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-primary-100 text-primary-700 shadow-soft'
      : 'text-neutral-600 hover:bg-primary-50 hover:text-primary-600',
  ].join(' ')

const renderNavItem = (item: NavItem) => {
  if (item.external) {
    return (
      <a
        key={item.to}
        className="rounded-lg px-3 py-2 text-sm font-medium text-neutral-600 transition hover:bg-primary-50 hover:text-primary-600"
        href={item.to}
        target="_blank"
        rel="noreferrer"
      >
        {item.label}
      </a>
    )
  }

  return (
    <NavLink key={item.to} to={item.to} className={navClassName}>
      {item.label}
    </NavLink>
  )
}

export const AppHeader = () => {
  return (
    <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-6 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Logo />
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-2 overflow-x-auto pr-2 md:gap-3"
          >
            {primaryNavigation.map(renderNavItem)}
          </nav>
        </div>
        <nav
          aria-label="Secondary navigation"
          className="hidden items-center gap-2 text-neutral-500 sm:flex"
        >
          {secondaryNavigation.map(renderNavItem)}
        </nav>
      </div>
    </header>
  )
}
