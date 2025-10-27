import { Link } from 'react-router-dom'
import { useChromeAiCapabilities } from '@/hooks/useChromeAiCapabilities'

export const HomePage = () => {
  const capabilities = useChromeAiCapabilities()

  return (
    <div className="space-y-16 pb-8">
      <section className="relative overflow-hidden rounded-3xl border border-neutral-200 bg-white/80 p-10 shadow-soft transition dark:border-neutral-700 dark:bg-neutral-900/70 sm:p-16">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.18),transparent_45%)] dark:bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.25),transparent_45%)]" />
        <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-6">
            <span className="inline-flex w-max items-center gap-2 rounded-full bg-primary-100/80 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-primary-700 dark:bg-primary-500/20 dark:text-primary-100">
              Built for accessibility teams
            </span>
            <div className="space-y-4">
              <h1 className="font-display text-4xl font-semibold leading-tight text-neutral-900 dark:text-neutral-50 sm:text-5xl">
                Launch a guided workspace that reshapes content for every reader.
              </h1>
              <p className="max-w-2xl text-base text-neutral-600 dark:text-neutral-300">
                Synapse gives product writers, localization teams, and accessibility champions a
                three-step assistant for restructuring dense material—right inside Chrome and fully on
                device.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <Link
                to="/workspace"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-primary-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:w-auto"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  fill="none"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                Enter workspace
              </Link>
              <Link
                to="/demos"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-neutral-300 px-6 py-3 text-sm font-semibold text-neutral-700 transition hover:border-primary-200 hover:text-primary-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:border-neutral-600 dark:text-neutral-200 dark:hover:border-primary-500/40 dark:hover:text-primary-200 sm:w-auto"
              >
                View Chrome AI demos
              </Link>
            </div>
            <dl className="grid gap-4 text-sm text-neutral-600 dark:text-neutral-300 sm:grid-cols-2 lg:grid-cols-3">
              {heroHighlights.map((highlight) => (
                <div
                  key={highlight.title}
                  className="rounded-2xl border border-neutral-200 bg-white/80 px-4 py-3 dark:border-neutral-700 dark:bg-neutral-900/70"
                >
                  <dt className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                    {highlight.title}
                  </dt>
                  <dd className="mt-1 flex items-baseline gap-2">
                    <span className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                      {highlight.value}
                    </span>
                    <span className="text-xs text-neutral-500 dark:text-neutral-400">
                      {highlight.caption}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="grid w-full max-w-md gap-3 rounded-3xl border border-neutral-200 bg-white/70 p-6 dark:border-neutral-700 dark:bg-neutral-900/50">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              Start in seconds
            </p>
            <ul className="space-y-3 text-sm text-neutral-600 dark:text-neutral-300">
              {quickStart.map((step) => (
                <li key={step.title} className="flex gap-3 rounded-2xl border border-neutral-200 bg-white/80 p-3 dark:border-neutral-700 dark:bg-neutral-900/60">
                  <span className="mt-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 text-xs font-semibold text-primary-700 dark:bg-primary-500/20 dark:text-primary-100">
                    {step.step}
                  </span>
                  <div>
                    <p className="font-semibold text-neutral-900 dark:text-neutral-100">{step.title}</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">{step.description}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Link
              to="/preferences"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:border-primary-200 hover:text-primary-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:border-neutral-600 dark:text-neutral-200 dark:hover:border-primary-500/40 dark:hover:text-primary-200"
            >
              Customize workspace defaults
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                fill="none"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8L5 23" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              How Synapse supports your team
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-300">
              Each workspace run is designed around the audiences you serve—provide the raw material,
              pick the tone and format, and ship inclusive content fast.
            </p>
          </div>
          <Link
            to="/workspace"
            className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:border-primary-200 hover:text-primary-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:border-neutral-600 dark:text-neutral-200 dark:hover:border-primary-500/40 dark:hover:text-primary-200"
          >
            Jump to workspace overview
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              fill="none"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8L5 23" />
            </svg>
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {audienceBenefits.map((item) => (
            <article
              key={item.title}
              className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white/80 p-6 transition hover:-translate-y-1 hover:border-primary-200 hover:shadow-soft dark:border-neutral-700 dark:bg-neutral-900/60"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-100 text-primary-700 dark:bg-primary-500/20 dark:text-primary-200">
                {item.icon}
              </span>
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                {item.title}
              </h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-300">{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-10 rounded-3xl border border-neutral-200 bg-white/80 p-10 shadow-soft transition dark:border-neutral-700 dark:bg-neutral-900/60">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              Your guided transformation flow
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-300">
              Stay within a three-click journey from raw content to beautifully adapted formats. No
              guesswork, no context switching.
            </p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {workflowSteps.map((step) => (
            <div
              key={step.title}
              className="flex flex-col gap-3 rounded-2xl border border-dashed border-neutral-300 bg-white/80 p-6 dark:border-neutral-600 dark:bg-neutral-900/50"
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 dark:border-neutral-600 dark:text-neutral-200">
                  {step.step}
                </span>
                {step.badge}
              </div>
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                {step.title}
              </h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-300">{step.description}</p>
              <ul className="space-y-2 text-xs text-neutral-500 dark:text-neutral-400">
                {step.actions.map((action) => (
                  <li key={action} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary-500 dark:bg-primary-300" />
                    {action}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-8 rounded-3xl border border-neutral-200 bg-white/80 p-10 shadow-soft transition dark:border-neutral-700 dark:bg-neutral-900/60">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              Ready-to-run workflows
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-300">
              Launch a preconfigured workspace tailored to common accessibility and localization
              scenarios. Each workflow opens with recommended formats and preferences.
            </p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {workflowCatalog.map((workflow) => (
            <div
              key={workflow.title}
              className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white/70 p-6 dark:border-neutral-700 dark:bg-neutral-900/50"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary-600 dark:text-primary-300">
                  {workflow.tag}
                </p>
                <h3 className="mt-2 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                  {workflow.title}
                </h3>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
                  {workflow.description}
                </p>
              </div>
              <div className="space-y-2 text-xs text-neutral-500 dark:text-neutral-400">
                <p className="font-semibold uppercase tracking-wide">Outputs</p>
                <div className="flex flex-wrap gap-2">
                  {workflow.outputs.map((output) => (
                    <span
                      key={output}
                      className="inline-flex items-center rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                    >
                      {output}
                    </span>
                  ))}
                </div>
              </div>
              <Link
                to="/workspace"
                className="inline-flex items-center gap-2 text-sm font-semibold text-primary-600 transition hover:text-primary-700 dark:text-primary-300 dark:hover:text-primary-200"
              >
                Open in workspace
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  fill="none"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8L5 23" />
                </svg>
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 rounded-3xl border border-dashed border-primary-200 bg-primary-50/60 p-8 transition dark:border-primary-400/40 dark:bg-primary-500/10 sm:p-10">
        <h2 className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
          Chrome Built-in AI readiness
        </h2>
        <p className="max-w-3xl text-sm text-neutral-600 dark:text-neutral-300">
          Synapse continuously checks the Prompt, Rewriter, and Translator APIs so you can verify
          whether Chrome is prepared to run content transformations locally.
        </p>
        <div className="grid gap-4 text-sm text-neutral-700 dark:text-neutral-300 sm:grid-cols-2">
          <ul className="grid gap-3 rounded-2xl border border-primary-200 bg-white/80 p-4 dark:border-primary-400/40 dark:bg-neutral-900/60">
            {readinessNotes.map((note) => (
              <li key={note} className="flex items-start gap-2">
                <span className="mt-1 h-2.5 w-2.5 rounded-full bg-primary-500 dark:bg-primary-300" aria-hidden />
                {note}
              </li>
            ))}
          </ul>
          <ul className="grid gap-2 rounded-2xl border border-neutral-200 bg-white/80 p-4 dark:border-neutral-700 dark:bg-neutral-900/60">
            {capabilityIndicators.map(({ label, key }) => (
              <li
                key={key}
                className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
              >
                <span>{label}</span>
                <span
                  className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wide ${
                    capabilities[key] ? 'text-primary-600 dark:text-primary-300' : 'text-neutral-400 dark:text-neutral-500'
                  }`}
                >
                  <span
                    aria-hidden
                    className={`h-2.5 w-2.5 rounded-full ${
                      capabilities[key] ? 'bg-primary-500 dark:bg-primary-300' : 'bg-neutral-300 dark:bg-neutral-600'
                    }`}
                  />
                  {capabilities[key] ? 'Ready' : 'Pending'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}

const heroHighlights = [
  {
    title: 'Teams onboarded',
    value: '12+',
    caption: 'Accessibility, localization, support, and docs partners',
  },
  {
    title: 'Formats generated',
    value: '30k+',
    caption: 'Summaries, guidance, plain language, and translations',
  },
  {
    title: 'On-device processing',
    value: '100%',
    caption: 'Keeps sensitive material in your browser session',
  },
] as const

const quickStart = [
  {
    step: 1,
    title: 'Set a goal',
    description: 'Pick the audience and reading level you want to optimize for.',
  },
  {
    step: 2,
    title: 'Capture source content',
    description: 'Paste text, upload a document, or pull a URL into the workspace.',
  },
  {
    step: 3,
    title: 'Run the AI pipeline',
    description: 'Select the outputs you need and let Chrome deliver new formats instantly.',
  },
] as const

const audienceBenefits = [
  {
    title: 'Clear for every reader',
    description:
      'Generate reading-level specific rewrites and simplify dense policies into digestible summaries without rewriting by hand.',
    icon: (
      <svg
        className="h-5 w-5"
        viewBox="0 0 24 24"
        strokeWidth={1.5}
        stroke="currentColor"
        fill="none"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 6v12m-6-6h12M4.5 19.5l15-15"
        />
      </svg>
    ),
  },
  {
    title: 'Localization-ready in minutes',
    description:
      'Translate content to your preferred languages with consistent tone guidance and quick adjustments before publishing.',
    icon: (
      <svg
        className="h-5 w-5"
        viewBox="0 0 24 24"
        strokeWidth={1.5}
        stroke="currentColor"
        fill="none"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 5h7M4 10h7m3 9l5-5-5-5m0 0l5 5"
        />
      </svg>
    ),
  },
  {
    title: 'Audit trails & history',
    description:
      'Capture every run with the processing history panel. Favorite work, export JSON, or jump back to a previous configuration.',
    icon: (
      <svg
        className="h-5 w-5"
        viewBox="0 0 24 24"
        strokeWidth={1.5}
        stroke="currentColor"
        fill="none"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 6v6l4 2m5-2a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
  },
] as const

const workflowSteps = [
  {
    step: 1,
    badge: 'Capture',
    title: 'Bring in the source material',
    description:
      'Paste excerpts, upload documents, or pull article URLs. Synapse cleans and normalizes the text for you.',
    actions: ['Adaptive paste with sanitization', 'Document extraction with progress tracking', 'URL article parsing with metadata'],
  },
  {
    step: 2,
    badge: 'Shape',
    title: 'Choose audience-ready formats',
    description:
      'Stay in one view while selecting summaries, glossaries, or translation targets that match your stakeholders.',
    actions: ['Quick presets tuned for accessibility', 'Live capability checks for Chrome AI', 'Streaming feedback for multi-format runs'],
  },
  {
    step: 3,
    badge: 'Share',
    title: 'Deliver inclusive outputs',
    description:
      'Copy, compare, or export results, then favorite high-impact runs for teammates to reuse later.',
    actions: ['Copy or export with one click', 'Side-by-side comparison view', 'Processing history with favorites'],
  },
] as const

const workflowCatalog = [
  {
    tag: 'Accessibility',
    title: 'Policy-to-plain-language briefing',
    description:
      'Turn complex internal policies into approachable summaries and bulleted guidance for frontline teams.',
    outputs: ['Plain language summary', 'Key bullet list', 'Audience Q&A'],
  },
  {
    tag: 'Localization',
    title: 'Multilingual product update',
    description:
      'Run the same announcement through translation and tone adjustments to support global customer success.',
    outputs: ['Localized summary', 'Tone-adjusted blurb', 'Support email template'],
  },
  {
    tag: 'Education',
    title: 'Lesson plan companion',
    description:
      'Adapt course materials to different reading levels and generate conversation starters for instructors.',
    outputs: ['Student-friendly digest', 'Teacher notes', 'Discussion prompts'],
  },
] as const

const readinessNotes = [
  'Works with Chrome 137+ when built-in AI features are available on your device.',
  'Synapse automatically refreshes the status after Chrome finishes preparing AI features.',
  'All processing stays on your machine—nothing is sent to external servers.',
] as const

const capabilityIndicators = [
  { label: 'Chrome AI availability', key: 'available' as const },
  { label: 'Prompt API', key: 'prompt' as const },
  { label: 'Rewriter API', key: 'rewriter' as const },
  { label: 'Translator API', key: 'translator' as const },
  { label: 'Summarizer API', key: 'summarizer' as const },
  { label: 'Proofreader API', key: 'proofreader' as const },
] as const
