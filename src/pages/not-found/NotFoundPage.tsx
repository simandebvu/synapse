import { Link } from 'react-router-dom'

export const NotFoundPage = () => {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-6 text-center">
      <span className="rounded-full bg-synapse-100 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-synapse-700">
        404
      </span>
      <h1 className="font-display text-3xl font-semibold text-neutral-900">
        The page you&apos;re looking for doesn&apos;t exist yet.
      </h1>
      <p className="text-sm text-neutral-600">
        We&apos;re still assembling the rest of the workspace. Choose another destination while we
        finish wiring things up.
      </p>
      <Link
        to="/"
        className="inline-flex items-center justify-center rounded-xl bg-synapse-600 px-5 py-3 text-sm font-semibold text-white shadow-brand transition hover:bg-synapse-700"
      >
        Return to workspace
      </Link>
    </div>
  )
}
