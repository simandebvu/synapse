# Chrome AI API Integration Guide

This document dives into how Synapse integrates Chrome's built-in AI APIs so you can extend or debug the service layer confidently. The application uses the Origin Trial versions of the Prompt, Rewriter, Translator, Language Detector, Writer, and Proofreader APIs (where available).

## Browser Requirements

- **Chrome 130+ (Canary/Dev/Beta)** with the "Built-in AI" origin trial token applied through the `<meta http-equiv="origin-trial">` tag injected at runtime by `injectChromeAiOriginTrial`.
- **Origin Trial Token** stored in `.env` as `VITE_CHROME_AI_ORIGIN_TRIAL_TOKEN`. Tokens are domain-specific and expire; generate a new one from the [Chrome Origin Trials dashboard](https://developer.chrome.com/origintrials/#/trials/active) as needed.
- **Feature Flags**: Ensure the matching Chrome flag is enabled (`chrome://flags/#optimization-guide-on-device-model`). The docs site surfaces compatibility warnings when detection fails.

## Capability Detection

All entry points check API availability via `detectChromeAiCapabilities` and `detectChromeAiAvailabilityStatus` (`src/lib/chrome-ai/capabilities.ts`). These helpers:

1. Inspect the global `self` object to confirm each API is present.
2. Call the `availability()` methods exposed by Chrome to verify the model is either `available` or `downloadable`.
3. Emit semantic booleans used by UI badges and guard clauses in the hooks.

When you add new integrations, extend the detection maps so the UI can reflect their state automatically.

## Service Layer Overview

Each Chrome API is wrapped with a dedicated service class that normalizes inputs, handles retries, and exposes streaming iterators where supported. Services live in `src/lib/chrome-ai/services` and share common utilities:

- **Validation** (`utils/validator.ts`) ensures character counts and banned content rules are respected before hitting the API.
- **Sanitization** (`utils/sanitizer.ts`) strips untrusted HTML and zero-width characters to avoid model hallucination issues.
- **Retry Logic** (`utils/retryHandler.ts`) replays transient failures (e.g., `MODEL_NOT_READY`) with exponential backoff.
- **Error Types** (`errors/*.ts`) wrap native exceptions in domain-specific errors surfaced by the UI and error telemetry.

### Prompt API (`PromptService`)

- **Initialization**: `PromptService.initialize` creates a `LanguageModel` session. Optional hooks configure `initialPrompts`, `temperature`, `topK`, expected input/output schemas, and download monitoring callbacks.
- **Prompting**: `prompt` sends a single message and returns the response string. Use `promptStream` to iterate over streaming chunks (async generator). The service tracks conversation history, so successive calls preserve context unless you call `reset`.
- **Session Management**: `cloneSession` enables lightweight branching, while `destroy` tears down the model to release memory. Hooks call `destroy` on unmount to avoid leaking sessions in Chrome.

### Rewriter API (`RewriterService`)

- **Simplification & Tone**: `simplify`, `simplifyProgressively`, and `adjustTone` wrap the multi-level rewriting APIs. The service supports chunked inputs through `enableChunking`, retrying failed chunks automatically.
- **Streaming**: `rewriteStream` exposes partial results so the UI can show incremental updates.
- **Content Safety**: Input validation enforces length and banned phrase requirements before they are forwarded to Chrome.

### Translator API (`TranslatorService`)

- **Initialization**: `translator.initialize(sourceLang, targetLang)` returns a session configured for specific languages. The service auto-detects source language if `null` and exposes `setLanguages` to pivot during a session.
- **Usage**: `translate` returns the full translation. `translateStream` yields incremental `TranslatorResponseChunk` payloads to power the UI's streaming table.
- **Fallbacks**: When the API reports `downloadable`, the service surfaces progress events via the `monitor` callback and shows actionable messages in the UI.

### Writing Tools (`WritingToolsService`)

The writing tools facade composes both Prompt and Rewriter services to deliver higher-level operations:

- **Proofreading**: Uses the Prompt API with structured output to return a `ProofreadResult` containing corrections, statistics, and diff-ready change objects.
- **Tone Adjustment & Summaries**: Leverage the Rewriter API for tone transformations and summarization with chunked inputs.
- **Key Points & Suggestions**: High-level prompts that transform model output into typed arrays for the UI to render (importance tagging, categories, priority).

The service memoizes initialization via an internal promise so concurrent requests do not race. It sanitizes and validates inputs, then aggregates final responses from both underlying services.

### Format & Image Analysis

Supporting services (`FormatTransformService`, `ImageAnalysisService`) handle experimental APIs behind feature flags. They are structured the same way—initialize -> process -> stream—and are safe extension points for future Chrome releases.

## Error Handling & Telemetry

- `reportError` routes enriched error objects to console logging today, but it is built to integrate with telemetry providers. Always wrap low-level exceptions so we can react to specific Chrome error codes.
- User-cancelled operations throw `AbortError` instances wrapped by custom error classes. Hooks translate these into friendly UI notifications.
- Chrome often returns `downloadable` before the model finishes downloading. The service layer surfaces `AIModelDownloadProgress` events through optional `monitor` callbacks so the UI can display progress bars.

## Debugging Tips

1. **Inspect Capabilities**: Visit `/demos` and open DevTools → Console to see the structured capability object printed whenever detection runs.
2. **Reset Sessions**: If you suspect a stale session, call the relevant service's `destroy()` method and initialize again.
3. **Verbose Logging**: Temporarily add `console.debug` inside service catch blocks while iterating; the retry helper swallows some errors by design after max attempts.
4. **Origin Trial Issues**: If every capability reports `unavailable`, confirm the token is valid, matches the hostname, and has not expired.

Refer back to [docs/architecture.md](./architecture.md) for an overview of how these services connect to the rest of the application.

