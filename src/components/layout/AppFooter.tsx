export const AppFooter = () => {
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-neutral-200 bg-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-neutral-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p className="text-center sm:text-left">
          © {year} Synapse. Built for the Chrome Built-in AI Challenge.
        </p>
        <div className="flex flex-wrap justify-center gap-4 sm:justify-end">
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
      </div>
    </footer>
  )
}
