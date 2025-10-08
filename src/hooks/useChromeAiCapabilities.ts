import { useEffect, useState } from 'react'
import { detectChromeAiCapabilities, type ChromeAiCapabilities } from '@/lib/chrome-ai/capabilities'

export const useChromeAiCapabilities = () => {
  const [capabilities, setCapabilities] = useState<ChromeAiCapabilities>(() => detectChromeAiCapabilities())

  useEffect(() => {
    if (typeof window === 'undefined') return

    const handleVisibility = () => {
      setCapabilities(detectChromeAiCapabilities())
    }

    window.addEventListener('focus', handleVisibility)
    window.addEventListener('visibilitychange', handleVisibility)

    return () => {
      window.removeEventListener('focus', handleVisibility)
      window.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  return capabilities
}
