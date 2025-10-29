import { useCallback, useEffect, useRef, useState } from 'react'
import { loadPreferences, persistPreferences, PreferenceKey } from '@/lib/storage/preferences'

export type ThemeSetting = 'light' | 'dark' | 'system' | 'high-contrast'

const COLOR_SCHEME_QUERY = '(prefers-color-scheme: dark)'
const CONTRAST_QUERY = '(prefers-contrast: more)'

const resolveSystemTheme = (): Exclude<ThemeSetting, 'system'> => {
  if (typeof window === 'undefined') {
    return 'light'
  }

  const prefersHighContrast = window.matchMedia(CONTRAST_QUERY).matches
  if (prefersHighContrast) {
    return 'high-contrast'
  }

  const prefersDark = window.matchMedia(COLOR_SCHEME_QUERY).matches
  return prefersDark ? 'dark' : 'light'
}

export const useTheme = () => {
  const [theme, setThemeState] = useState<ThemeSetting>('system')
  const themeRef = useRef<ThemeSetting>('system')

  const applyTheme = useCallback((target: ThemeSetting) => {
    if (typeof document === 'undefined') {
      return
    }

    const root = document.documentElement
    const themeToApply = target === 'system' ? resolveSystemTheme() : target
    root.setAttribute('data-theme', themeToApply)
  }, [])

  // Keep ref in sync with state for event listeners
  useEffect(() => {
    themeRef.current = theme
  }, [theme])

  // Initial load + listen for system changes
  useEffect(() => {
    const prefs = loadPreferences()
    const savedTheme = (prefs.theme as ThemeSetting) ?? 'system'
    setThemeState(savedTheme)
    themeRef.current = savedTheme
    applyTheme(savedTheme)

    if (typeof window === 'undefined') {
      return
    }

    const colorSchemeQuery = window.matchMedia(COLOR_SCHEME_QUERY)
    const contrastQuery = window.matchMedia(CONTRAST_QUERY)

    const handleSystemPreferenceChange = () => {
      if (themeRef.current === 'system') {
        applyTheme('system')
        persistPreferences({
          [PreferenceKey.HighContrast]: resolveSystemTheme() === 'high-contrast',
        })
      }
    }

    colorSchemeQuery.addEventListener('change', handleSystemPreferenceChange)
    contrastQuery.addEventListener('change', handleSystemPreferenceChange)

    return () => {
      colorSchemeQuery.removeEventListener('change', handleSystemPreferenceChange)
      contrastQuery.removeEventListener('change', handleSystemPreferenceChange)
    }
  }, [applyTheme])

  const setTheme = (nextTheme: ThemeSetting) => {
    setThemeState(nextTheme)
    themeRef.current = nextTheme
    applyTheme(nextTheme)

    persistPreferences({
      [PreferenceKey.Theme]: nextTheme,
      [PreferenceKey.HighContrast]:
        nextTheme === 'high-contrast'
          ? true
          : nextTheme === 'system'
            ? resolveSystemTheme() === 'high-contrast'
            : false,
    })
  }

  return { theme, setTheme }
}
