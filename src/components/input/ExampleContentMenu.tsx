import { useState, useRef, useEffect } from 'react'
import { exampleContents, type ExampleContent } from '@/constants/exampleContent'

interface ExampleContentMenuProps {
  onSelectExample: (example: ExampleContent) => void
  disabled?: boolean
}

export const ExampleContentMenu = ({ onSelectExample, disabled = false }: ExampleContentMenuProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Close menu on escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      return () => document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

  const handleSelectExample = (example: ExampleContent) => {
    onSelectExample(example)
    setIsOpen(false)
  }

  const getCategoryColor = (category: ExampleContent['category']) => {
    const colors = {
      technical: 'bg-blue-100 text-blue-700',
      academic: 'bg-purple-100 text-purple-700',
      news: 'bg-green-100 text-green-700',
      legal: 'bg-amber-100 text-amber-700',
    }
    return colors[category]
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className="flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-neutral-300 disabled:hover:bg-white disabled:hover:text-neutral-700"
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <svg
          className="h-5 w-5"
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
        <span>Load example</span>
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

      {/* Dropdown menu */}
      {isOpen && (
        <div
          className="absolute left-0 right-0 z-10 mt-2 min-w-[320px] rounded-xl border border-neutral-200 bg-white shadow-soft"
          role="menu"
          aria-orientation="vertical"
        >
          <div className="px-4 py-3 border-b border-neutral-200">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Example content
            </p>
          </div>

          <div className="max-h-[400px] overflow-y-auto py-2">
            {exampleContents.map((example) => (
              <button
                key={example.id}
                type="button"
                onClick={() => handleSelectExample(example)}
                className="w-full px-4 py-3 text-left transition hover:bg-neutral-50 focus:bg-neutral-50 focus:outline-none"
                role="menuitem"
              >
                <div className="flex items-start gap-3">
                  {/* Category badge */}
                  <span
                    className={`mt-1 rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${getCategoryColor(example.category)}`}
                  >
                    {example.category}
                  </span>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-neutral-900 truncate">{example.title}</p>
                    <p className="mt-1 text-xs text-neutral-600 line-clamp-2">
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
