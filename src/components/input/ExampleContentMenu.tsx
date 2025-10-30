import { useEffect, useId, useRef, useState } from 'react'
import { exampleContents, type ExampleContent } from '@/constants/exampleContent'

interface ExampleContentMenuProps {
  onSelectExample: (example: ExampleContent) => void
  disabled?: boolean
}

export const ExampleContentMenu = ({
  onSelectExample,
  disabled = false,
}: ExampleContentMenuProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const [focusedIndex, setFocusedIndex] = useState(0)
  const menuRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuItemsRef = useRef<Array<HTMLButtonElement | null>>([])
  const menuId = useId()
  const itemsCount = exampleContents.length
  menuItemsRef.current.length = itemsCount

  const getCategoryColor = (category: ExampleContent['category']) => {
    const colors = {
      technical: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-200',
      academic: 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-200',
      news: 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-200',
      legal: 'bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-200',
    }
    return colors[category]
  }

  const focusItem = (index: number) => {
    if (!itemsCount) {
      return
    }
    const clampedIndex = (index + itemsCount) % itemsCount
    setFocusedIndex(clampedIndex)
    const target = menuItemsRef.current[clampedIndex]
    target?.focus()
  }

  const closeMenu = (focusTrigger = false) => {
    setIsOpen(false)
    if (focusTrigger) {
      triggerRef.current?.focus()
    }
  }

  // Close menu when clicking outside
  useEffect(() => {
    if (!isOpen) {
      return
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        closeMenu(true)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  // Close menu on escape key
  useEffect(() => {
    if (!isOpen) {
      return
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeMenu(true)
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen])

  // Focus first item when the menu opens
  useEffect(() => {
    if (!isOpen || !itemsCount) {
      return
    }

    setFocusedIndex(0)
    // Delay focus slightly so DOM updates are reflected
    const frame = requestAnimationFrame(() => {
      menuItemsRef.current[0]?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [isOpen, itemsCount])

  const handleSelectExample = (example: ExampleContent) => {
    onSelectExample(example)
    setIsOpen(false)
  }

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isOpen || !itemsCount) {
      return
    }

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight': {
        event.preventDefault()
        focusItem(focusedIndex + 1)
        break
      }
      case 'ArrowUp':
      case 'ArrowLeft': {
        event.preventDefault()
        focusItem(focusedIndex - 1)
        break
      }
      case 'Home': {
        event.preventDefault()
        focusItem(0)
        break
      }
      case 'End': {
        event.preventDefault()
        focusItem(itemsCount - 1)
        break
      }
      case 'Escape': {
        event.preventDefault()
        closeMenu(true)
        break
      }
      default:
        break
    }
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        disabled={disabled}
        className="flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-neutral-300 disabled:hover:bg-white disabled:hover:text-neutral-700 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-primary-400 dark:hover:bg-primary-400/10 dark:hover:text-primary-200"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
      >
        <svg
          className="h-5 w-5 text-current"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <span className="text-current">Load example</span>
        <svg
          className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div
          id={menuId}
          className="absolute left-0 right-0 z-10 mt-2 min-w-[320px] rounded-xl border border-neutral-200 bg-white shadow-soft dark:border-neutral-700 dark:bg-neutral-950"
          role="menu"
          aria-orientation="vertical"
          onKeyDown={handleMenuKeyDown}
        >
          <div className="border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              Example content
            </p>
          </div>

          <div className="max-h-[400px] overflow-y-auto py-2">
            {exampleContents.map((example, index) => (
              <button
                key={example.id}
                ref={(el) => {
                  menuItemsRef.current[index] = el
                }}
                type="button"
                tabIndex={focusedIndex === index ? 0 : -1}
                onClick={() => handleSelectExample(example)}
                onFocus={() => setFocusedIndex(index)}
                className="w-full px-4 py-3 text-left transition hover:bg-neutral-50 focus:bg-neutral-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:hover:bg-neutral-800/70 dark:focus:bg-neutral-800/70"
                role="menuitem"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-1 rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${getCategoryColor(example.category)}`}
                  >
                    {example.category}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-neutral-900 dark:text-neutral-100">{example.title}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-neutral-600 dark:text-neutral-400">
                      {example.description}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
