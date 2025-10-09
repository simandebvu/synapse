const ORIGIN_TRIAL_META_NAME = 'origin-trial'

export const injectChromeAiOriginTrial = () => {
  if (typeof document === 'undefined') return

  const token = import.meta.env.VITE_CHROME_AI_ORIGIN_TRIAL_TOKEN

  if (!token) {
    console.warn('[chrome-ai] Origin trial token missing. Add VITE_CHROME_AI_ORIGIN_TRIAL_TOKEN to your .env file.')
    return
  }

  const existingTag = document.querySelector(`meta[http-equiv="${ORIGIN_TRIAL_META_NAME}"]`)

  if (existingTag) {
    existingTag.setAttribute('content', token)
    return
  }

  const meta = document.createElement('meta')
  meta.httpEquiv = ORIGIN_TRIAL_META_NAME
  meta.content = token
  document.head.appendChild(meta)
}
