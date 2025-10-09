# ADR 0002: Establish client-side error handling and persistence primitives

- **Date:** 2025-02-15
- **Status:** Accepted
- **Deciders:** Synapse Core Team
- **Context:** Early in Sprint 1 we need foundations for reliability—capturing runtime errors, surfacing them gracefully, and persisting user preferences locally. Without these primitives, upcoming features (reading profiles, history, AI workflows) would duplicate boilerplate and make debugging Chrome AI integrations painful.

## Decision

- Implement a reusable `reportError` utility with subscription support so components, services, or future telemetry providers can react to error events.
- Wrap the application with a custom `AppErrorBoundary` and register global `window` error/unhandled rejection listeners to prevent white screens during AI API experimentation.
- Provide a route-level error boundary for React Router, delegating unexpected failures to the shared reporting pipeline.
- Expose a `createLocalStorageNamespace` helper that creates namespaced, JSON-safe accessors with subscription hooks, and seed a `preferencesStorage` namespace for upcoming personalization work.

## Consequences

- Errors are surfaced with consistent UI and logged via a central channel that can later forward to remote observability services.
- Chrome AI integration failures (e.g., denied origin trials, API availability) will bubble through the same boundary infrastructure, making it easier to display actionable messaging.
- Local storage access is safe in SSR/test environments and prevents corrupt JSON from crashing the app, but we need to guard against storage quota exhaustion in future iterations.
- The subscription API unlocks synchronized preference panels, though it introduces shared mutable state that must be handled carefully to avoid stale reads.
