export const AppFooter = () => {
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-neutral-200/70 bg-white/70 backdrop-blur transition dark:border-neutral-800/70 dark:bg-neutral-950/70">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-8 text-sm text-neutral-500 transition sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 dark:text-neutral-400">
        <p className="text-center sm:text-left">
          {year} Synapse. Built for the Chrome Built-in AI Challenge.
        </p>
      </div>
    </footer>
  )
}
