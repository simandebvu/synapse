import { Link } from 'react-router-dom'

export const PrivacyPolicyPage = () => {
  return (
    <div className="grid gap-10">
      {/* Header */}
      <section className="grid gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary-100 p-2">
            <svg
              className="h-6 w-6 text-primary-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <div>
            <h1 className="font-display text-3xl font-semibold text-neutral-900">
              Privacy Policy
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Last updated: {new Date().toLocaleDateString()}
            </p>
          </div>
        </div>
      </section>

      {/* Introduction */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft">
        <h2 className="mb-4 font-display text-2xl font-semibold text-neutral-900">
          Introduction
        </h2>
        <div className="grid gap-4 text-neutral-700">
          <p>
            Synapse is a privacy-first application designed to process content
            entirely on your device using Chrome's built-in AI capabilities. We
            believe in transparency and giving you complete control over your
            data.
          </p>
          <p>
            <strong>Core Principle:</strong> Your data stays on your device. We
            don't have servers to collect, store, or process your information.
          </p>
        </div>
      </section>

      {/* Data We Store */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft">
        <h2 className="mb-4 font-display text-2xl font-semibold text-neutral-900">
          Data We Store Locally
        </h2>
        <div className="grid gap-4 text-neutral-700">
          <p>
            Synapse stores minimal data in your browser's localStorage. This
            data never leaves your device:
          </p>
          <ul className="grid gap-3 pl-6">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <div>
                <strong>User Preferences:</strong> Your format selections,
                language choices, reading level, theme (light/dark), and display
                settings
              </div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <div>
                <strong>Favorite Languages:</strong> Language pairs you've
                marked as favorites for quick access
              </div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <div>
                <strong>Privacy Settings:</strong> A flag indicating you've
                acknowledged this privacy notice
              </div>
            </li>
          </ul>
          <div className="mt-2 rounded-lg border border-green-200 bg-green-50 p-4">
            <div className="flex gap-3">
              <svg
                className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <div className="text-sm text-green-900">
                All this data is stored only in your browser's localStorage and
                persists until you manually clear it. You can{' '}
                <Link to="/data" className="underline hover:text-green-700">
                  view, export, or delete this data
                </Link>{' '}
                at any time.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Data We Don't Collect */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft">
        <h2 className="mb-4 font-display text-2xl font-semibold text-neutral-900">
          Data We Don't Collect
        </h2>
        <div className="grid gap-4 text-neutral-700">
          <p>
            <strong>We have no servers, databases, or backend infrastructure.</strong>{' '}
            This means we literally cannot collect data even if we wanted to:
          </p>
          <ul className="grid gap-3 pl-6">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 text-red-500">✗</span>
              <div>No analytics or usage tracking</div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 text-red-500">✗</span>
              <div>No cookies</div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 text-red-500">✗</span>
              <div>No account creation or authentication</div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 text-red-500">✗</span>
              <div>No telemetry or error reporting to external services</div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 text-red-500">✗</span>
              <div>No content you process is sent to our servers</div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 text-red-500">✗</span>
              <div>No IP addresses logged</div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 text-red-500">✗</span>
              <div>No personal information collected</div>
            </li>
          </ul>
        </div>
      </section>

      {/* Chrome AI Processing */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft">
        <h2 className="mb-4 font-display text-2xl font-semibold text-neutral-900">
          Chrome AI - Local Processing
        </h2>
        <div className="grid gap-4 text-neutral-700">
          <p>
            Synapse uses Chrome's built-in AI APIs (Rewriter, Translator, and
            Prompt APIs) to process your content. These APIs:
          </p>
          <ul className="grid gap-3 pl-6">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <div>
                <strong>Process everything locally</strong> using the Gemini
                Nano model downloaded to your device
              </div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <div>
                <strong>Do not send data to Google</strong> or any external
                servers
              </div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <div>
                <strong>Run entirely in your browser</strong> as part of
                Chrome's AI subsystem
              </div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <div>
                <strong>Keep all processing private</strong> - even Chrome
                doesn't see your content
              </div>
            </li>
          </ul>
          <div className="mt-2 rounded-lg border border-blue-200 bg-blue-50 p-4">
            <div className="flex gap-3">
              <svg
                className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <div className="text-sm text-blue-900">
                Chrome AI APIs require origin trial tokens to function. These
                tokens simply enable the APIs and do not transmit any user data.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* External Requests */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft">
        <h2 className="mb-4 font-display text-2xl font-semibold text-neutral-900">
          External Requests & Disclosure
        </h2>
        <div className="grid gap-6 text-neutral-700">
          <div>
            <h3 className="mb-2 text-lg font-semibold text-neutral-900">
              URL Content Extraction (Optional Feature)
            </h3>
            <p className="mb-3">
              When you use the URL extraction feature, your browser makes a
              direct request to the website you specify:
            </p>
            <ul className="grid gap-2 pl-6">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500" />
                <div>The target website sees your IP address</div>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500" />
                <div>
                  A User-Agent header identifies the request as coming from
                  Synapse
                </div>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500" />
                <div>No intermediary servers or proxies are involved</div>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500" />
                <div>
                  Content is processed entirely locally after fetching
                </div>
              </li>
            </ul>
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <div className="text-sm text-amber-900">
                <strong>Important:</strong> This feature is completely optional
                and user-initiated. We show a privacy disclosure before you
                extract content from URLs.
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-lg font-semibold text-neutral-900">
              PDF Standard Fonts (Optional, Disabled by Default)
            </h3>
            <p className="mb-3">
              When processing PDF files, you can optionally enable loading
              standard fonts from jsDelivr CDN:
            </p>
            <ul className="grid gap-2 pl-6">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500" />
                <div>
                  <strong>Disabled by default</strong> for privacy
                </div>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500" />
                <div>
                  When enabled, font files load from cdn.jsdelivr.net
                </div>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500" />
                <div>CDN sees your IP address and browser metadata</div>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-500" />
                <div>
                  When disabled, PDFs use fallback fonts (slightly degraded
                  visual quality but fully functional)
                </div>
              </li>
            </ul>
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <div className="text-sm text-amber-900">
                <strong>Your Choice:</strong> You can manage this setting in
                the{' '}
                <Link to="/data" className="underline">
                  Data & Privacy
                </Link>{' '}
                page.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Your Privacy Rights */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft">
        <h2 className="mb-4 font-display text-2xl font-semibold text-neutral-900">
          Your Privacy Rights
        </h2>
        <div className="grid gap-4 text-neutral-700">
          <p>You have complete control over your data:</p>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
              <h3 className="mb-2 font-semibold text-neutral-900">
                Access Your Data
              </h3>
              <p className="text-sm">
                View all stored data in the{' '}
                <Link to="/data" className="text-primary-600 underline">
                  Data & Privacy
                </Link>{' '}
                page
              </p>
            </div>
            <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
              <h3 className="mb-2 font-semibold text-neutral-900">
                Export Your Data
              </h3>
              <p className="text-sm">
                Download all preferences as a JSON file for backup or migration
              </p>
            </div>
            <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
              <h3 className="mb-2 font-semibold text-neutral-900">
                Delete Your Data
              </h3>
              <p className="text-sm">
                Clear all stored preferences and settings with one click
              </p>
            </div>
            <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
              <h3 className="mb-2 font-semibold text-neutral-900">
                Verify Privacy
              </h3>
              <p className="text-sm">
                Use browser DevTools Network tab to verify no unexpected
                requests
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* GDPR/CCPA Compliance */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft">
        <h2 className="mb-4 font-display text-2xl font-semibold text-neutral-900">
          GDPR & CCPA Compliance
        </h2>
        <div className="grid gap-4 text-neutral-700">
          <p>
            Because Synapse doesn't collect any personal data, we exceed GDPR
            and CCPA requirements:
          </p>
          <ul className="grid gap-2 pl-6">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <div>No data to process, so no data processing agreements needed</div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <div>No data to breach, so no data breach risk</div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <div>
                No data to request access to, but you can view localStorage
                directly
              </div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <div>
                No data to delete from servers, but you can clear localStorage
              </div>
            </li>
          </ul>
        </div>
      </section>

      {/* Changes to Policy */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft">
        <h2 className="mb-4 font-display text-2xl font-semibold text-neutral-900">
          Changes to This Privacy Policy
        </h2>
        <div className="grid gap-4 text-neutral-700">
          <p>
            We may update this privacy policy as Synapse evolves. When we make
            changes:
          </p>
          <ul className="grid gap-2 pl-6">
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <div>We'll update the "Last updated" date at the top</div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <div>We'll show the privacy banner again if changes are significant</div>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <div>
                Our commitment to privacy-first principles will never change
              </div>
            </li>
          </ul>
        </div>
      </section>

      {/* Contact */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft">
        <h2 className="mb-4 font-display text-2xl font-semibold text-neutral-900">
          Questions or Concerns?
        </h2>
        <div className="grid gap-4 text-neutral-700">
          <p>
            If you have any questions about this privacy policy or how Synapse
            handles data, please open an issue on our{' '}
            <a
              href="https://github.com/simandebvu/synapse"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-600 underline hover:text-primary-700"
            >
              GitHub repository
            </a>
            .
          </p>
          <p className="text-sm text-neutral-600">
            You can also verify our privacy claims by inspecting the source code
            - Synapse is fully open source.
          </p>
        </div>
      </section>
    </div>
  )
}
