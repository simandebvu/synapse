export const PreferencesPage = () => {
  return (
    <div className="grid gap-4 rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft sm:p-12">
      <header className="grid gap-2">
        <h1 className="font-display text-3xl font-semibold text-neutral-900">Preferences</h1>
        <p className="max-w-2xl text-sm text-neutral-600">
          Configure default reading levels, language preferences, and output formats. This surface
          will connect to the local storage utilities planned for the MVP.
        </p>
      </header>
      <div className="grid gap-6 text-sm text-neutral-600">
        <p>
          We&apos;ll populate this workspace with settings cards for reading level defaults,
          translation targets, and accessibility affordances in Sprint 1. It is scaffolded here so
          routing and layout can evolve in parallel with data persistence.
        </p>
      </div>
    </div>
  )
}
