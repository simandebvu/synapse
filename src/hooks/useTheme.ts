import { useState, useEffect, useRef } from 'react'
import { loadPreferences, persistPreferences, PreferenceKey } from '@/lib/storage/preferences'

type Theme = 'light' | 'dark' | 'system'

export const useTheme = () => {
  const [theme, setThemeState] = useState<Theme>('system')
  const themeRef = useRef<Theme>(theme)

  // Keep ref in sync with state
  useEffect(() => {
    themeRef.current = theme
  }, [theme])

  useEffect(() => {
    const prefs = loadPreferences()
    const savedTheme = prefs.theme ?? 'system'
    setThemeState(savedTheme)
    applyTheme(savedTheme)

    // Listen for system theme changes when in system mode
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = () => {
      // Use ref to avoid stale closure
      if (themeRef.current === 'system') {
        applyTheme('system')
      }
    }

    mediaQuery.addEventListener('change', handler)
    return () => mediaQuery.removeEventListener('change', handler)
  }, [])

  const applyTheme = (newTheme: Theme) => {
    const root = document.documentElement

    if (newTheme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      root.setAttribute('data-theme', prefersDark ? 'dark' : 'light')
    } else {
      root.setAttribute('data-theme', newTheme)
    }
  }

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme)
    applyTheme(newTheme)
    persistPreferences({
      [PreferenceKey.Theme]: newTheme,
    })
  }

  return { theme, setTheme }
}
