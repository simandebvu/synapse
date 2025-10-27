import { Link } from 'react-router-dom'
import { BrowserCompatibilityBanner } from '@/components/common/BrowserCompatibilityBanner'

export const DemosPage = () => {
  return (
    <div className="mx-auto max-w-7xl space-y-10 p-6">
      <div className="space-y-4">
        <h1 className="font-display text-4xl font-semibold text-neutral-900 dark:text-neutral-100">
          Explore Chrome AI experiences
        </h1>
        <p className="max-w-2xl text-base text-neutral-600 dark:text-neutral-300">
          Try guided demos that mirror the Synapse workspace. Each experience showcases how Chrome’s
          built-in AI can adapt content directly in your browser—no additional tools required.
        </p>
      </div>

      <BrowserCompatibilityBanner compact />

      <div className="rounded-2xl border border-neutral-200 bg-white/80 p-6 dark:border-neutral-700 dark:bg-neutral-900/60">
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
          Pick a demo to jump in
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-neutral-600 dark:text-neutral-300">
          Use these demos to practice before running a full workspace session. Each card highlights
          a specific transformation and what it unlocks for your team.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Rewriter API Demo */}
        <DemoCard
          title="Rewriter API"
          description="Simplify text to different reading levels, adjust tone, and rewrite content with various options."
          status="available"
          link="/demos/rewriter"
          features={[
            'Reading level simplification',
            'Tone adjustment (formal/casual)',
            'Length modification',
            'Streaming support',
            'Content chunking',
          ]}
        />

        {/* Translator API Demo */}
        <DemoCard
          title="Translator API"
          description="Translate text between 20+ languages with automatic language detection."
          status="available"
          link="/demos/translator"
          features={[
            'Language detection',
            '20+ language support',
            'Streaming translation',
            'Format preservation',
            'Auto-detect source language',
          ]}
        />

        {/* Summarizer API Demo */}
        <DemoCard
          title="Summarizer API"
          description="Generate concise summaries and key points from long-form content."
          status="planned"
          link="/demos/summarizer"
          features={[
            'Key points extraction',
            'TL;DR summaries',
            'Multiple summary formats',
            'Adjustable length',
            'Context preservation',
          ]}
        />

        {/* Language Detector API Demo */}
        <DemoCard
          title="Language Detector API"
          description="Detect the language of text with confidence scores for multiple possibilities."
          status="coming-soon"
          link="/demos/language-detector"
          features={[
            'Automatic detection',
            'Confidence scores',
            'Multiple language results',
            'BCP 47 language codes',
            'Integration with Translator',
          ]}
        />

        {/* Prompt API Demo */}
        <DemoCard
          title="Prompt API (Multimodal)"
          description="Conversational AI with temperature control, system prompts, and streaming responses."
          status="available"
          link="/demos/prompt"
          features={[
            'Conversational AI',
            'Temperature & Top-K control',
            'System prompts',
            'Streaming responses',
            'Context management',
          ]}
        />

        {/* Writer & Proofreader Demo */}
        <DemoCard
          title="Writer & Proofreader APIs"
          description="Generate content, check grammar, and improve writing quality with AI assistance."
          status="planned"
          link="/demos/writer"
          features={[
            'Content generation',
            'Grammar correction',
            'Tone adjustment',
            'Writing suggestions',
            'Style improvements',
          ]}
        />
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white/80 p-6 text-sm text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900/60 dark:text-neutral-300">
        <h2 className="mb-2 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
          Tip for team pilots
        </h2>
        <p>
          Start with the Rewriter or Translator demos to get a feel for the outputs Synapse can
          produce. Once Chrome AI is enabled on your device, the full workspace offers the same flow
          with history, sharing, and export options baked in.
        </p>
      </div>
    </div>
  )
}

interface DemoCardProps {
  title: string
  description: string
  status: 'available' | 'coming-soon' | 'planned'
  link: string
  features: string[]
}

const DemoCard = ({ title, description, status, link, features }: DemoCardProps) => {
  const isAvailable = status === 'available'

  const statusConfig = {
    available: {
      badge: 'Available',
      badgeClass: 'bg-green-100 text-green-800 border-green-200',
      cardClass: 'border-green-200 hover:border-green-300 hover:shadow-md',
    },
    'coming-soon': {
      badge: 'Coming Soon',
      badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
      cardClass: 'border-blue-200 hover:border-blue-300',
    },
    planned: {
      badge: 'Planned',
      badgeClass: 'bg-neutral-100 text-neutral-600 border-neutral-200',
      cardClass: 'border-neutral-200',
    },
  }

  const config = statusConfig[status]

  const CardContent = () => (
    <div
      className={`rounded-lg border-2 bg-white p-6 transition-all ${config.cardClass} ${
        isAvailable ? 'cursor-pointer' : 'cursor-default opacity-75'
      }`}
    >
      {/* Header */}
      <div className="mb-3 flex items-start justify-between">
        <h3 className="text-xl font-bold text-neutral-900">{title}</h3>
        <span
          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${config.badgeClass}`}
        >
          {config.badge}
        </span>
      </div>

      {/* Description */}
      <p className="mb-4 text-sm text-neutral-600">{description}</p>

      {/* Features */}
      <ul className="mb-4 space-y-1.5 text-sm text-neutral-700">
        {features.slice(0, 3).map((feature, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="mt-1 text-primary-600">•</span>
            <span>{feature}</span>
          </li>
        ))}
        {features.length > 3 && (
          <li className="flex items-start gap-2 text-neutral-500">
            <span className="mt-1">•</span>
            <span>+{features.length - 3} more features</span>
          </li>
        )}
      </ul>

      {/* Action */}
      {isAvailable && (
        <div className="flex items-center gap-2 text-sm font-semibold text-primary-600">
          <span>Try Demo</span>
          <span>→</span>
        </div>
      )}
    </div>
  )

  if (isAvailable) {
    return (
      <Link to={link}>
        <CardContent />
      </Link>
    )
  }

  return <CardContent />
}
