import { Link } from 'react-router-dom'
import { useChromeAiCapabilities } from '@/hooks/useChromeAiCapabilities'

export const HomePage = () => {
  const capabilities = useChromeAiCapabilities()

  return (
    <div className="grid gap-10">
      <section className="grid gap-6 rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft sm:p-12">
        <div className="flex flex-col gap-4">
          <span className="w-fit rounded-full bg-primary-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary-700">
            Chrome AI powered
          </span>
          <h1 className="max-w-3xl font-display text-4xl font-semibold leading-tight text-neutral-900 sm:text-5xl">
            Transform complex content into accessible, reader-first experiences.
          </h1>
          <p className="max-w-2xl text-lg text-neutral-600">
            Synapse runs entirely in the browser using Chrome&apos;s built-in AI APIs to simplify,
            translate, and restructure content for diverse audiences without ever leaving the page.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <Link
            to="/workspace"
            className="w-full rounded-xl bg-primary-600 px-6 py-3 text-center text-sm font-semibold text-white shadow-soft transition hover:bg-primary-700 sm:w-auto"
          >
            Start a new workspace
          </Link>
          <a
            href="/spec/tasks.md"
            target="_blank"
            rel="noreferrer"
            className="w-full rounded-xl border border-neutral-300 px-6 py-3 text-center text-sm font-semibold text-neutral-700 transition hover:border-primary-200 hover:text-primary-700 sm:w-auto"
          >
            Explore roadmap
          </a>
        </div>
      </section>

      <section className="grid gap-6">
        <div>
          <h2 className="font-display text-2xl font-semibold text-neutral-900">Foundations in place</h2>
          <p className="mt-2 max-w-3xl text-sm text-neutral-600">
            The interface is structured around a central workspace with modular panels for inputs,
            AI-powered processing, and accessible output experiences.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {featureHighlights.map((feature) => (
            <article
              key={feature.title}
              className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-6 transition hover:-translate-y-1 hover:border-primary-200 hover:shadow-soft"
            >
              <span className="text-sm font-semibold text-primary-600">{feature.tag}</span>
              <h3 className="font-semibold text-neutral-900">{feature.title}</h3>
              <p className="text-sm text-neutral-600">{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 rounded-3xl border border-dashed border-primary-200 bg-primary-50/60 p-8 sm:p-10">
        <h2 className="font-display text-2xl font-semibold text-neutral-900">
          Chrome Built-in AI readiness
        </h2>
        <p className="max-w-3xl text-sm text-neutral-600">
          We are preparing dedicated modules for the Rewriter, Prompt, and Translation APIs. The
          origin trial token is injected at build time so the workspace can interact with Chrome&apos;s
          AI surfaces during local development.
        </p>
        <div className="grid gap-4 text-sm text-neutral-700 sm:grid-cols-2">
          <ul className="grid gap-3 rounded-2xl bg-white/70 p-4">
            <li className="flex items-start gap-2">
              <span className="mt-1 h-2.5 w-2.5 rounded-full bg-primary-500" aria-hidden />
              Origin trial token is injected via <code>.env</code> for local development.
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-2.5 w-2.5 rounded-full bg-primary-500" aria-hidden />
              Capability detection runs on focus and visibility changes to keep status up to date.
            </li>
          </ul>
          <ul className="grid gap-2 rounded-2xl bg-white/90 p-4">
            {capabilityIndicators.map(({ label, key }) => (
              <li key={key} className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-3 py-2">
                <span>{label}</span>
                <span
                  className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wide ${
                    capabilities[key] ? 'text-primary-600' : 'text-neutral-400'
                  }`}
                >
                  <span
                    aria-hidden
                    className={`h-2.5 w-2.5 rounded-full ${
                      capabilities[key] ? 'bg-primary-500' : 'bg-neutral-300'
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

const featureHighlights = [
  {
    tag: 'Workspace',
    title: 'Modular processing pipeline',
    description:
      'Inputs, processing, and outputs live in isolated panels so we can progressively enhance each step of the accessibility pipeline.',
  },
  {
    tag: 'Design system',
    title: 'Tailwind-first component architecture',
    description:
      'Utility classes and design tokens underpin the layout, ensuring accessible color contrast, spacing, and typography.',
  },
  {
    tag: 'Routing',
    title: 'Multi-surface navigation',
    description:
      'React Router organizes the workspace, preferences, and future documentation routes with route-level error boundaries.',
  },
] as const

const capabilityIndicators = [
  { label: 'Chrome AI availability', key: 'available' as const },
  { label: 'Prompt API', key: 'prompt' as const },
  { label: 'Rewriter API', key: 'rewriter' as const },
  { label: 'Translator API', key: 'translator' as const },
  { label: 'Summarizer API', key: 'summarizer' as const },
  { label: 'Proofreader API', key: 'proofreader' as const },
]
