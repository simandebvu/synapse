import { Link } from 'react-router-dom'

export const AppFooter = () => {
  const year = new Date().getFullYear()

  return (
<<<<<<< HEAD
    <footer className="border-t border-neutral-200 bg-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-neutral-500 sm:px-6 lg:px-8">
        {/* Top row: Copyright and Privacy Badge */}
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p className="text-center sm:text-left">
            © {year} Synapse. Built for the Chrome Built-in AI Challenge.
          </p>
          <div className="flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs text-green-700">
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
            <span className="font-medium">No tracking • No analytics • Privacy-first</span>
          </div>
        </div>

        {/* Bottom row: Links */}
        <div className="flex flex-wrap justify-center gap-4 sm:justify-end">
          <Link to="/privacy" className="transition hover:text-primary-600">
            Privacy Policy
          </Link>
          <Link to="/data" className="transition hover:text-primary-600">
            Data & Privacy
          </Link>
          <a
            href="https://chrome.dev/blog/built-in-ai"
            target="_blank"
            rel="noreferrer"
            className="transition hover:text-primary-600"
          >
            Chrome AI Updates
          </a>
          <a
            href="https://developer.chrome.com/docs/ai"
            target="_blank"
            rel="noreferrer"
            className="transition hover:text-primary-600"
          >
            Developer Docs
          </a>
        </div>
=======
    <footer className="border-t border-neutral-200/70 bg-white/70 backdrop-blur transition dark:border-neutral-800/70 dark:bg-neutral-950/70">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-neutral-500 transition sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 dark:text-neutral-400">
        <p className="text-center sm:text-left">
          {year} Synapse. Built for the Chrome Built-in AI Challenge.
        </p>
>>>>>>> main
      </div>
    </footer>
  )
}
