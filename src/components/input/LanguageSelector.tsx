import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import type { LanguageOption } from '@/constants/languages'

export type LanguageSelectorValue = string | 'auto'

interface LanguageSelectorProps {
  label: string
  value: LanguageSelectorValue
  onChange: (value: LanguageSelectorValue) => void
  languages: LanguageOption[]
  allowAutoDetect?: boolean
  favorites?: string[]
  onToggleFavorite?: (code: string) => void
  disabled?: boolean
  helperText?: string
  placeholder?: string
}

export const LanguageSelector = ({
  label,
  value,
  onChange,
  languages,
  allowAutoDetect = false,
  favorites = [],
  onToggleFavorite,
  disabled = false,
  helperText,
  placeholder = 'Search languages...',
}: LanguageSelectorProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const listboxId = useId()

  const favoriteSet = useMemo(() => new Set(favorites), [favorites])

  const normalizedSearch = searchTerm.trim().toLowerCase()

  const matchingLanguages = useMemo(() => {
    if (!normalizedSearch) {
      return languages
    }

    return languages.filter((language) => {
      const codeMatch = language.code.toLowerCase().includes(normalizedSearch)
      const nameMatch = language.name.toLowerCase().includes(normalizedSearch)
      const nativeMatch = language.nativeLabel
        ? language.nativeLabel.toLowerCase().includes(normalizedSearch)
        : false

      return codeMatch || nameMatch || nativeMatch
    })
  }, [languages, normalizedSearch])

  const [favoriteMatches, otherMatches] = useMemo(() => {
    const favoritesList: LanguageOption[] = []
    const othersList: LanguageOption[] = []

    matchingLanguages.forEach((language) => {
      if (favoriteSet.has(language.code)) {
        favoritesList.push(language)
      } else {
        othersList.push(language)
      }
    })

    return [favoritesList, othersList]
  }, [favoriteSet, matchingLanguages])

  const selectedLanguage =
    value !== 'auto' ? languages.find((language) => language.code === value) : undefined

  const selectedLabel = value === 'auto' ? 'Auto Detect' : selectedLanguage?.name ?? 'Select'
  const selectedCode = value === 'auto' ? 'auto' : selectedLanguage?.code ?? ''

  const shouldShowAutoOption =
    allowAutoDetect &&
    (normalizedSearch.length === 0 ||
      'auto detect'.includes(normalizedSearch) ||
      'automatic'.includes(normalizedSearch) ||
      'auto'.startsWith(normalizedSearch))

  const closeDropdown = () => {
    setIsOpen(false)
    setSearchTerm('')
  }

  const handleSelect = (languageValue: LanguageSelectorValue) => {
    onChange(languageValue)
    closeDropdown()
  }

  // Close the dropdown when clicking outside
  useEffect(() => {
    if (!isOpen) {
      return
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        closeDropdown()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  // Close the dropdown on Escape key
  useEffect(() => {
    if (!isOpen) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeDropdown()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  // Focus search field when opening
  useEffect(() => {
    if (isOpen) {
      searchInputRef.current?.focus()
    }
  }, [isOpen])

  return (
    <div className="w-full" ref={containerRef}>
      <label className="block text-xs font-medium text-neutral-700">{label}</label>
      <div className="relative mt-1">
        <button
          type="button"
          className="flex w-full items-center justify-between rounded-lg border border-neutral-300 px-3 py-2 text-left text-sm shadow-sm hover:border-neutral-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200 disabled:cursor-not-allowed disabled:bg-neutral-100"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          onClick={() => {
            if (disabled) return
            setIsOpen((prev) => !prev)
          }}
          disabled={disabled}
        >
          <div className="flex flex-col text-neutral-900">
            <span className="font-medium">{selectedLabel}</span>
            <span className="text-xs uppercase text-neutral-500">{selectedCode}</span>
          </div>
          <svg
            className={`h-4 w-4 text-neutral-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {isOpen && (
          <div
            className="absolute left-0 right-0 top-full z-30 mt-2 max-h-80 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-2xl"
            role="presentation"
          >
            <div className="border-b border-neutral-200 p-3">
              <input
                ref={searchInputRef}
                type="text"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
                placeholder={placeholder}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                aria-label="Search languages"
              />
            </div>

            <div className="max-h-64 overflow-y-auto" id={listboxId} role="listbox">
              {shouldShowAutoOption && (
                <div className="border-b border-neutral-100 bg-neutral-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Automatic
                </div>
              )}

              {shouldShowAutoOption && (
                <div className="px-2">
                  <button
                    type="button"
                    onClick={() => handleSelect('auto')}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm transition ${
                      value === 'auto'
                        ? 'border-primary-400 bg-primary-50 text-primary-700'
                        : 'border-transparent text-neutral-700 hover:border-neutral-200 hover:bg-neutral-50'
                    }`}
                    role="option"
                    aria-selected={value === 'auto'}
                  >
                    <div className="flex flex-col text-left">
                      <span className="font-medium">Auto Detect</span>
                      <span className="text-xs text-neutral-500">
                        Let Chrome AI detect the language
                      </span>
                    </div>
                    <span className="text-xs uppercase text-neutral-400">AUTO</span>
                  </button>
                </div>
              )}

              {favoriteMatches.length > 0 && (
                <>
                  <div className="border-b border-neutral-100 bg-neutral-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                    Favorites
                  </div>
                  <div className="space-y-1 px-2 py-2">
                    {favoriteMatches.map((language) => {
                      const isSelected = value === language.code

                      return (
                        <LanguageListItem
                          key={language.code}
                          language={language}
                          isSelected={isSelected}
                          onSelect={() => handleSelect(language.code)}
                          onToggleFavorite={onToggleFavorite}
                          isFavorite
                        />
                      )
                    })}
                  </div>
                </>
              )}

              {(favoriteMatches.length > 0 || shouldShowAutoOption) && otherMatches.length > 0 && (
                <div className="border-b border-neutral-100 bg-neutral-50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  All Languages
                </div>
              )}

              <div className="space-y-1 px-2 py-2">
                {otherMatches.length === 0 && favoriteMatches.length === 0 && !shouldShowAutoOption ? (
                  <div className="rounded-lg border border-dashed border-neutral-200 bg-neutral-50 px-3 py-6 text-center text-sm text-neutral-500">
                    No languages match your search.
                  </div>
                ) : (
                  otherMatches.map((language) => {
                    const isSelected = value === language.code
                    const isFavorite = favoriteSet.has(language.code)

                    return (
                      <LanguageListItem
                        key={language.code}
                        language={language}
                        isSelected={isSelected}
                        onSelect={() => handleSelect(language.code)}
                        onToggleFavorite={onToggleFavorite}
                        isFavorite={isFavorite}
                      />
                    )
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {helperText && <p className="mt-1 text-xs text-neutral-500">{helperText}</p>}
    </div>
  )
}

interface LanguageListItemProps {
  language: LanguageOption
  isSelected: boolean
  onSelect: () => void
  onToggleFavorite?: (code: string) => void
  isFavorite?: boolean
}

const LanguageListItem = ({
  language,
  isSelected,
  onSelect,
  onToggleFavorite,
  isFavorite = false,
}: LanguageListItemProps) => {
  const handleFavoriteToggle = (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    event.preventDefault()
    onToggleFavorite?.(language.code)
  }

  return (
    <div className="group flex items-center gap-2">
      <button
        type="button"
        onClick={onSelect}
        className={`flex w-full flex-1 items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm transition ${
          isSelected
            ? 'border-primary-400 bg-primary-50 text-primary-700'
            : 'border-transparent text-neutral-700 hover:border-neutral-200 hover:bg-neutral-50'
        }`}
        role="option"
        aria-selected={isSelected}
      >
        <div className="flex flex-col">
          <span className="font-medium">{language.name}</span>
          {language.nativeLabel && (
            <span className="text-xs text-neutral-500">{language.nativeLabel}</span>
          )}
        </div>
        <span className="text-xs uppercase text-neutral-400">{language.code}</span>
      </button>
      {onToggleFavorite && (
        <button
          type="button"
          onClick={handleFavoriteToggle}
          className={`rounded-full border px-2 py-1 text-xs transition ${
            isFavorite
              ? 'border-yellow-300 bg-yellow-100 text-yellow-700'
              : 'border-transparent text-neutral-400 hover:border-neutral-200 hover:bg-neutral-50 hover:text-neutral-500'
          }`}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        >
          {isFavorite ? <StarFilledIcon /> : <StarOutlineIcon />}
        </button>
      )}
    </div>
  )
}

const StarOutlineIcon = () => (
  <svg
    className="h-4 w-4"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    strokeWidth={1.5}
    stroke="currentColor"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.368c.499.033.702.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385c.114.478-.398.86-.81.61l-4.813-2.946a.563.563 0 00-.586 0l-4.813 2.946c-.412.25-.924-.132-.81-.61l1.285-5.385a.563.563 0 00-.182-.557l-4.204-3.602c-.38-.325-.178-.955.321-.988l5.518-.368a.563.563 0 00.475-.345L11.48 3.5z"
    />
  </svg>
)

const StarFilledIcon = () => (
  <svg
    className="h-4 w-4"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.368c.499.033.702.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385c.114.478-.398.86-.81.61l-4.813-2.946a.563.563 0 00-.586 0l-4.813 2.946c-.412.25-.924-.132-.81-.61l1.285-5.385a.563.563 0 00-.182-.557l-4.204-3.602c-.38-.325-.178-.955.321-.988l5.518-.368a.563.563 0 00.475-.345L11.48 3.5z" />
  </svg>
)
