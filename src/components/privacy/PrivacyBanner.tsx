import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'

const PRIVACY_NOTICE_KEY = 'synapse.privacy:notice-accepted'

export const PrivacyBanner = () => {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const accepted = localStorage.getItem(PRIVACY_NOTICE_KEY)
    setIsVisible(!accepted)
  }, [])

  const handleAccept = () => {
    localStorage.setItem(PRIVACY_NOTICE_KEY, 'true')
    setIsVisible(false)
  }

  if (!isVisible) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-neutral-200 bg-white shadow-2xl">
      <div className="mx-auto max-w-6xl p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <h3 className="font-semibold text-neutral-900">
              Privacy-First, Local Processing
            </h3>
            <p className="mt-1 text-sm text-neutral-600">
              Synapse processes all content locally using Chrome's built-in AI.
              Your data stays on your device and is stored only in your
              browser's localStorage. No tracking, no servers, no data
              collection.
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              to="/privacy"
              className="rounded-xl border border-primary-600 px-6 py-3 text-sm font-semibold text-primary-600 transition hover:bg-primary-50"
            >
              Learn More
            </Link>
            <button
              onClick={handleAccept}
              className="rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-700"
            >
              Got it
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
