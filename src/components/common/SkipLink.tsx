import type { ComponentPropsWithoutRef } from 'react'

type SkipLinkProps = ComponentPropsWithoutRef<'a'>

/**
 * Accessible skip navigation link that becomes visible when focused.
 * Placing this as the first focusable element lets keyboard users jump
 * straight to the main content area.
 */
export const SkipLink = ({ href = '#main-content', className = '', ...rest }: SkipLinkProps) => {
  return (
    <a
      {...rest}
      href={href}
      className={[
        'skip-link',
        'absolute left-[-999px] top-0 z-[1000] inline-flex items-center rounded-b-xl px-4 py-2 text-sm font-semibold text-[rgb(var(--text-on-accent))] transition-transform focus:left-4 focus:translate-y-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-[rgba(var(--accent-rgb),0.45)] focus-visible:ring-offset-4 focus-visible:ring-offset-[rgb(var(--bg-primary))]',
        'bg-[rgb(var(--accent-rgb))]',
        'shadow-lg',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      Skip to main content
    </a>
  )
}

