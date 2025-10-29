import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BrowserCompatibilityBanner } from '@/components/common/BrowserCompatibilityBanner'

export const DemosPage = () => {
  return (
    <div className="mx-auto max-w-7xl space-y-10 p-6">
      <motion.div
        className="space-y-4"
        initial={{ opacity: 0, transform: 'translateY(16px)' }}
        animate={{ opacity: 1, transform: 'translateY(0)' }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <h1 className="font-display text-4xl font-semibold text-neutral-900 dark:text-neutral-100">
          Explore Chrome AI experiences
        </h1>
        <p className="max-w-2xl text-base text-neutral-600 dark:text-neutral-300">
          Try guided demos that mirror the Synapse workspace. Each experience showcases how Chrome’s
          built-in AI can adapt content directly in your browser—no additional tools required.
        </p>
      </motion.div>

      <BrowserCompatibilityBanner compact />

      <motion.div
        className="rounded-2xl border border-neutral-200 bg-white/80 p-6 dark:border-neutral-700 dark:bg-neutral-900/60"
        initial={{ opacity: 0, transform: 'translateY(16px)' }}
        animate={{ opacity: 1, transform: 'translateY(0)' }}
        transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
      >
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
          Pick a demo to jump in
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-neutral-600 dark:text-neutral-300">
          Use these demos to practice before running a full workspace session. Each card highlights
          a specific transformation and what it unlocks for your team.
        </p>
      </motion.div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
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
          delay={0}
        />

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
          delay={0.05}
        />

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
          delay={0.1}
        />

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
          delay={0.15}
        />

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
          delay={0.2}
        />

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
          delay={0.25}
        />
      </div>

      <motion.div
        className="rounded-2xl border border-neutral-200 bg-white/80 p-6 text-sm text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900/60 dark:text-neutral-300"
        initial={{ opacity: 0, transform: 'translateY(16px)' }}
        animate={{ opacity: 1, transform: 'translateY(0)' }}
        transition={{ duration: 0.6, ease: 'easeOut', delay: 0.2 }}
      >
        <h2 className="mb-2 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
          Tip for team pilots
        </h2>
        <p>
          Start with the Rewriter or Translator demos to get a feel for the outputs Synapse can
          produce. Once Chrome AI is enabled on your device, the full workspace offers the same flow
          with history, sharing, and export options baked in.
        </p>
      </motion.div>
    </div>
  )
}

interface DemoCardProps {
  title: string
  description: string
  status: 'available' | 'coming-soon' | 'planned'
  link: string
  features: string[]
  delay?: number
}

const DemoCard = ({ title, description, status, link, features, delay = 0 }: DemoCardProps) => {
  const isAvailable = status === 'available'

  const statusConfig = {
    available: {
      badge: 'Available',
      badgeClass:
        'border-accessibility-success/30 bg-accessibility-success/10 text-accessibility-success',
      cardClass:
        'border-accessibility-success/30 hover:border-accessibility-success/40 hover:shadow-brand dark:border-accessibility-success/35 dark:bg-neutral-900/60 dark:hover:border-accessibility-success/50',
      bulletClass: 'text-accessibility-success',
    },
    'coming-soon': {
      badge: 'Coming Soon',
      badgeClass:
        'border-synapse-200 bg-synapse-50 text-synapse-700 dark:border-synapse-400/40 dark:bg-synapse-500/10 dark:text-synapse-200',
      cardClass:
        'border-synapse-200/70 hover:border-synapse-300 hover:shadow-soft dark:border-synapse-500/40 dark:bg-neutral-900/50 dark:hover:border-synapse-400/60',
      bulletClass: 'text-synapse-500 dark:text-synapse-300',
    },
    planned: {
      badge: 'Planned',
      badgeClass:
        'border-neutral-200 bg-neutral-100 text-neutral-600 dark:border-neutral-600 dark:bg-neutral-800/70 dark:text-neutral-300',
      cardClass: 'border-neutral-200/80 dark:border-neutral-700/60 dark:bg-neutral-900/60',
      bulletClass: 'text-neutral-400 dark:text-neutral-500',
    },
  }

  const config = statusConfig[status]

  const motionProps = {
    initial: { opacity: 0, transform: 'translateY(14px)' },
    animate: { opacity: 1, transform: 'translateY(0)' },
    transition: { duration: 0.45, ease: 'easeOut', delay },
    whileHover: isAvailable ? { transform: 'translateY(-8px)' } : undefined,
  }

  const CardContent = () => (
    <motion.div
      {...motionProps}
      className={`group rounded-2xl border-2 bg-white/80 p-6 shadow-soft transition-all dark:bg-neutral-900/70 ${config.cardClass} ${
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
      <p className="mb-4 text-sm text-neutral-600 dark:text-neutral-300">{description}</p>

      {/* Features */}
      <ul className="mb-4 space-y-1.5 text-sm text-neutral-700 dark:text-neutral-200">
        {features.slice(0, 3).map((feature, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className={`mt-1 font-semibold ${config.bulletClass}`}>•</span>
            <span>{feature}</span>
          </li>
        ))}
        {features.length > 3 && (
          <li className="flex items-start gap-2 text-neutral-500 dark:text-neutral-400">
            <span className="mt-1">•</span>
            <span>+{features.length - 3} more features</span>
          </li>
        )}
      </ul>

      {/* Action */}
      {isAvailable && (
        <div className="flex items-center gap-2 text-sm font-semibold text-synapse-600 transition group-hover:text-synapse-700 dark:text-synapse-300 dark:group-hover:text-synapse-200">
          <span>Try Demo</span>
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m0 0l-5-5m5 5l-5 5" />
          </svg>
        </div>
      )}
    </motion.div>
  )

  if (isAvailable) {
    return (
      <Link to={link} className="group focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-900">
        <CardContent />
      </Link>
    )
  }

  return <CardContent />
}
