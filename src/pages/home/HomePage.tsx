import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useChromeAiCapabilities } from '@/hooks/useChromeAiCapabilities'

export const HomePage = () => {
  const capabilities = useChromeAiCapabilities()

  return (
    <div className="space-y-16 pb-8">
      <motion.section
        className="relative overflow-hidden rounded-3xl border border-synapse-100 bg-gradient-to-br from-synapse-50 via-white to-synapse-100 p-12 shadow-brand transition dark:border-synapse-700/40 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-950 sm:p-16"
        initial={{ opacity: 0, transform: 'translateY(24px)' }}
        animate={{ opacity: 1, transform: 'translateY(0)' }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <div className="absolute inset-0 -z-10 bg-grid-synapse opacity-70 dark:opacity-30" />
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-synapse-200/60 blur-3xl dark:bg-synapse-500/20" aria-hidden />
        <div className="absolute -left-32 bottom-0 h-64 w-64 rounded-full bg-synapse-200/40 blur-3xl dark:bg-synapse-600/20" aria-hidden />
        <div className="relative flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-6">
            <span className="inline-flex w-max items-center gap-2 rounded-full bg-synapse-100 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-synapse-700 dark:bg-synapse-500/20 dark:text-synapse-200">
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
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-synapse-600 px-6 py-3 text-sm font-semibold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-synapse-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500 sm:w-auto"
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
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-synapse-200 bg-white/70 px-6 py-3 text-sm font-semibold text-synapse-700 transition hover:-translate-y-0.5 hover:border-synapse-300 hover:bg-synapse-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500 dark:border-synapse-500/40 dark:bg-neutral-900/40 dark:text-synapse-200 dark:hover:border-synapse-400 dark:hover:bg-neutral-900/60 sm:w-auto"
              >
                View Chrome AI demos
              </Link>
            </div>
          </div>
          <div className="grid w-full max-w-md gap-3 rounded-3xl border border-synapse-100 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-synapse-600/30 dark:bg-neutral-900/50">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              Start in seconds
            </p>
            <ul className="space-y-3 text-sm text-neutral-600 dark:text-neutral-300">
              {quickStart.map((step, index) => (
                <motion.li
                  key={step.title}
                  className="flex gap-3 rounded-2xl border border-neutral-200 bg-white/80 p-3 transition hover:-translate-y-0.5 hover:border-synapse-200 hover:shadow-brand dark:border-neutral-700 dark:bg-neutral-900/60"
                  initial={{ opacity: 0, transform: 'translateY(10px)' }}
                  animate={{ opacity: 1, transform: 'translateY(0)' }}
                  transition={{ duration: 0.45, ease: 'easeOut', delay: 0.32 + index * 0.08 }}
                >
                  <span className="mt-1 flex h-6 w-6 items-center justify-center rounded-full bg-synapse-100 text-xs font-semibold text-synapse-700 dark:bg-synapse-500/20 dark:text-synapse-200">
                    {step.step}
                  </span>
                  <div>
                    <p className="font-semibold text-neutral-900 dark:text-neutral-100">{step.title}</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">{step.description}</p>
                  </div>
                </motion.li>
              ))}
            </ul>
            <Link
              to="/preferences"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-synapse-200 px-4 py-2 text-xs font-semibold text-synapse-700 transition hover:border-synapse-300 hover:bg-synapse-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500 dark:border-synapse-500/40 dark:text-synapse-200 dark:hover:border-synapse-400 dark:hover:bg-neutral-900/60"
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
      </motion.section>

      <motion.section
        className="grid gap-10"
        initial={{ opacity: 0, transform: 'translateY(24px)' }}
        animate={{ opacity: 1, transform: 'translateY(0)' }}
        transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
      >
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
            className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:border-synapse-200 hover:text-synapse-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500 dark:border-neutral-600 dark:text-neutral-200 dark:hover:border-synapse-400/60 dark:hover:text-synapse-200"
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
          {audienceBenefits.map((item, index) => (
            <motion.article
              key={item.title}
              className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white/80 p-6 transition hover:-translate-y-1 hover:border-synapse-200 hover:shadow-brand dark:border-neutral-700 dark:bg-neutral-900/60"
              initial={{ opacity: 0, transform: 'translateY(14px)' }}
              animate={{ opacity: 1, transform: 'translateY(0)' }}
              transition={{ duration: 0.5, ease: 'easeOut', delay: 0.1 * index }}
              whileHover={{ transform: 'translateY(-8px)' }}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-synapse-100 text-synapse-700 dark:bg-synapse-500/20 dark:text-synapse-200">
                {item.icon}
              </span>
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                {item.title}
              </h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-300">{item.description}</p>
            </motion.article>
          ))}
        </div>
      </motion.section>

      <motion.section
        className="grid gap-10 rounded-3xl border border-neutral-200 bg-white/80 p-10 shadow-soft transition dark:border-neutral-700 dark:bg-neutral-900/60"
        initial={{ opacity: 0, transform: 'translateY(24px)' }}
        animate={{ opacity: 1, transform: 'translateY(0)' }}
        transition={{ duration: 0.6, ease: 'easeOut', delay: 0.12 }}
      >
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
          {workflowSteps.map((step, index) => (
            <motion.div
              key={step.title}
              className="flex flex-col gap-3 rounded-2xl border border-dashed border-neutral-300 bg-white/80 p-6 dark:border-neutral-600 dark:bg-neutral-900/50"
              initial={{ opacity: 0, transform: 'translateY(14px)' }}
              animate={{ opacity: 1, transform: 'translateY(0)' }}
              transition={{ duration: 0.5, ease: 'easeOut', delay: 0.1 * index }}
              whileHover={{ transform: 'translateY(-8px)' }}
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
                    <span className="h-1.5 w-1.5 rounded-full bg-synapse-500 dark:bg-synapse-300" />
                    {action}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </motion.section>

      <motion.section
        className="grid gap-8 rounded-3xl border border-synapse-100 bg-white/80 p-10 shadow-brand transition dark:border-synapse-600/30 dark:bg-neutral-900/60 hc-surface"
        initial={{ opacity: 0, transform: 'translateY(28px)' }}
        animate={{ opacity: 1, transform: 'translateY(0)' }}
        transition={{ duration: 0.6, ease: 'easeOut', delay: 0.12 }}
      >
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
          {workflowCatalog.map((workflow, index) => (
            <motion.div
              key={workflow.title}
              className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white/75 p-6 shadow-soft transition hover:-translate-y-1 hover:border-synapse-200 hover:shadow-brand dark:border-neutral-700 dark:bg-neutral-900/60 hc-surface"
              initial={{ opacity: 0, transform: 'translateY(18px)' }}
              animate={{ opacity: 1, transform: 'translateY(0)' }}
              transition={{ duration: 0.55, ease: 'easeOut', delay: 0.12 * index }}
              whileHover={{ transform: 'translateY(-10px)' }}
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-synapse-600 dark:text-synapse-300 hc-text-accent">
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
                      className="inline-flex items-center rounded-full bg-synapse-50 px-3 py-1 text-xs font-medium text-synapse-700 dark:bg-neutral-800 dark:text-neutral-200 hc-chip"
                    >
                      {output}
                    </span>
                  ))}
                </div>
              </div>
              <Link
                to="/workspace"
                className="inline-flex items-center gap-2 text-sm font-semibold text-synapse-600 transition hover:text-synapse-700 dark:text-synapse-300 dark:hover:text-synapse-200 hc-text-accent"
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
            </motion.div>
          ))}
        </div>
      </motion.section>

      <motion.section
        className="grid gap-4 rounded-3xl border border-dashed border-synapse-200 bg-synapse-50/70 p-8 transition dark:border-synapse-500/30 dark:bg-neutral-900/50 sm:p-10 hc-surface"
        initial={{ opacity: 0, transform: 'translateY(24px)' }}
        animate={{ opacity: 1, transform: 'translateY(0)' }}
        transition={{ duration: 0.6, ease: 'easeOut', delay: 0.14 }}
      >
        <h2 className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
          Chrome Built-in AI readiness
        </h2>
        <p className="max-w-3xl text-sm text-neutral-600 dark:text-neutral-300">
          Synapse continuously checks the Prompt, Rewriter, and Translator APIs so you can verify
          whether Chrome is prepared to run content transformations locally.
        </p>
        <div className="grid gap-4 text-sm text-neutral-700 dark:text-neutral-300 sm:grid-cols-2">
          <ul className="grid gap-3 rounded-2xl border border-synapse-200 bg-white/80 p-4 dark:border-synapse-500/30 dark:bg-neutral-900/60 hc-surface">
            {readinessNotes.map((note) => (
              <li key={note} className="flex items-start gap-2">
                <span className="mt-1 h-2.5 w-2.5 rounded-full bg-synapse-500 dark:bg-synapse-300" aria-hidden />
                {note}
              </li>
            ))}
          </ul>
          <ul className="grid gap-2 rounded-2xl border border-neutral-200 bg-white/80 p-4 dark:border-neutral-700 dark:bg-neutral-900/60 hc-surface">
            {capabilityIndicators.map(({ label, key }) => (
              <li
                key={key}
                className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900 hc-surface"
              >
                <span>{label}</span>
                <span
                  className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wide ${
                    capabilities[key]
                      ? 'text-synapse-600 dark:text-synapse-300 hc-text-accent'
                      : 'text-neutral-400 dark:text-neutral-500'
                  }`}
                >
                  <span
                    aria-hidden
                    className={`h-2.5 w-2.5 rounded-full ${
                      capabilities[key] ? 'bg-synapse-500 dark:bg-synapse-300' : 'bg-neutral-300 dark:bg-neutral-600'
                    }`}
                  />
                  {capabilities[key] ? 'Ready' : 'Pending'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </motion.section>
    </div>
  )
}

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
