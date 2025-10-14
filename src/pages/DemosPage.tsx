import { Link } from 'react-router-dom'
import { BrowserCompatibilityBanner } from '@/components/common/BrowserCompatibilityBanner'

/**
 * Demos landing page - Central hub for all Chrome AI API demos
 */
export const DemosPage = () => {
  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      {/* Header */}
      <div className="space-y-4">
        <h1 className="text-4xl font-bold text-neutral-900">Chrome AI API Demos</h1>
        <p className="text-lg text-neutral-600">
          Interactive demonstrations of Chrome's Built-in AI APIs. Test each API's capabilities and
          see diagnostic information.
        </p>
      </div>

      {/* Browser Compatibility Banner */}
      <BrowserCompatibilityBanner compact alwaysShow />

      {/* Requirements Banner */}
      <div className="rounded-lg border-2 border-blue-200 bg-blue-50 p-4">
        <h2 className="mb-2 text-sm font-semibold text-blue-900">Requirements</h2>
        <ul className="space-y-1 text-sm text-blue-800">
          <li>• Chrome Canary 137+ (or Dev channel)</li>
          <li>• Chrome AI flags enabled in chrome://flags</li>
          <li>• AI model downloaded (~2GB)</li>
          <li>
            • See{' '}
            <a
              href="https://developer.chrome.com/docs/ai/built-in-apis"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-blue-900"
            >
              Chrome AI documentation
            </a>{' '}
            for setup
          </li>
        </ul>
      </div>

      {/* API Demos Grid */}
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

      {/* Quick Links */}
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-6">
        <h2 className="mb-4 text-lg font-semibold text-neutral-900">Quick Links</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <QuickLink
            href="https://developer.chrome.com/docs/ai/built-in-apis"
            title="Chrome AI Documentation"
            external
          />
          <QuickLink
            href="https://developer.chrome.com/docs/ai/rewriter-api"
            title="Rewriter API Docs"
            external
          />
          <QuickLink
            href="https://developer.chrome.com/docs/ai/translator-api"
            title="Translator API Docs"
            external
          />
          <QuickLink
            href="https://developer.chrome.com/docs/ai/language-detection"
            title="Language Detector Docs"
            external
          />
        </div>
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

interface QuickLinkProps {
  href: string
  title: string
  external?: boolean
}

const QuickLink = ({ href, title, external }: QuickLinkProps) => {
  const className =
    'flex items-center justify-between rounded-lg border border-neutral-300 bg-white px-4 py-3 text-sm font-medium text-neutral-700 transition-colors hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700'

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        <span>{title}</span>
        <span className="text-neutral-400">↗</span>
      </a>
    )
  }

  return (
    <Link to={href} className={className}>
      <span>{title}</span>
      <span className="text-neutral-400">→</span>
    </Link>
  )
}
