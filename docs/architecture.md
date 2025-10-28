# Architecture Overview

Synapse is a single-page application built with Vite, React, and TypeScript. The frontend keeps all business logic on the client and wraps Chrome's built-in AI APIs with a resilient service layer that exposes ergonomic hooks to the UI. This document explains how the pieces fit together so new contributors can reason about data flow quickly.

## High-Level Flow

```mermaid
graph TD
  subgraph UI
    Routes[React Router<br/>Route Tree]
    Components[UI Components<br/>Pages & Layouts]
  end
  subgraph State
    Hooks[Custom React Hooks]
    Storage[Preferences Storage<br/>Local Storage Namespace]
  end
  subgraph Services
    Wrapper[Chrome AI Service Layer]
    Utils[Validation & Sanitization<br/>File Processing Utilities]
    Errors[Global Error Reporting]
  end
  subgraph Platform
    ChromeAPIs[Chrome Built-in AI APIs<br/>Prompt · Rewriter · Translator · Writing Tools]
  end

  Routes --> Components
  Components --> Hooks
  Hooks --> Wrapper
  Wrapper --> ChromeAPIs
  ChromeAPIs --> Wrapper
  Wrapper --> Hooks
  Hooks --> Components
  Hooks --> Storage
  Utils --> Wrapper
  Wrapper --> Errors
```

### Layers

- **Routing & Layout (`src/routes`, `src/components/layout`)**: `AppLayout` composes global chrome (header/footer) while `React Router` v7 mounts feature pages such as the Workspace and Demos hub. Each route is wrapped in the `RouteErrorBoundary` to surface Chrome AI failures.
- **UI Components (`src/components`)**: Feature-specific components (file uploaders, writing tool panes) depend on hooks for state and never call Chrome AI APIs directly.
- **Hooks (`src/hooks`)**: Hooks encapsulate state management, orchestration, and side-effects. They call service classes, expose request state, and consolidate analytics / logging. Examples include `useWritingTools`, `useRewriter`, and `useContentExtraction`.
- **Service Layer (`src/lib/chrome-ai/services`)**: TypeScript classes (`PromptService`, `RewriterService`, `TranslatorService`, `WritingToolsService`) manage API sessions, retries, streaming, and structured outputs. They depend on shared utilities for validation (`src/lib/chrome-ai/utils`) and sanitize user-provided input before passing it to the browser APIs.
- **Error Handling (`src/lib/errors`)**: Central utilities (`reportError`, `registerGlobalHandlers`, `AppErrorBoundary`) normalize errors from Chrome AI APIs, chunking pipelines, and network calls. Services wrap low-level exceptions into domain-specific error classes with actionable messages.
- **Platform Integration (`src/lib/chrome-ai`)**: Capability detection, origin trial injection, and browser compatibility messaging reside here. `detectChromeAiCapabilities` and `browserCompatibility` helpers drive the badges and warnings rendered in the UI.

## Workspace Data Flow

1. **Input Acquisition**  
   Users provide text by typing, uploading TXT/PDF/DOCX files, or extracting content from URLs. `useTextInput`, `useFileUpload`, and `useContentExtraction` own these flows. File uploads run through MIME checks, magic number validation, and asynchronous extraction (PDF.js, Mammoth) before sanitized text hits application state.

2. **Capability Negotiation**  
   When a user triggers an AI operation, hooks call `detectChromeAiCapabilities` to verify the requested API is available. Results feed UI affordances (disabled buttons, tooltips) and error boundaries.

3. **Service Invocation**  
   Hooks call the corresponding service method (`RewriterService.simplify`, `TranslatorService.translateStream`, `PromptService.prompt`, etc.). Services:
   - Initialize the Chrome AI session on demand (with retries and progress monitoring).
   - Validate input length / content and sanitize untrusted strings.
   - Stream results back via async iterators where available, emitting partial responses to the UI.

4. **Result Presentation**  
   Hooks update React state with incremental or final payloads. Components render formatted diffs, translation tables, or streaming transcripts while showing timing/status indicators. Errors are surfaced through standardized toasts and inline callouts.

5. **Persistence & Preferences**  
   `preferencesStorage` (namespaced local storage) keeps track of user theme, last-used writing tool, and workspace settings. Hooks read/write preferences via the helper to avoid key collisions.

## Build & Deployment Pipeline

- **Vite + TypeScript** compile client code to ES modules served by the dev server or bundled for production (`npm run build`).
- **Tailwind CSS** generates scoped utility classes via PostCSS. Theme tokens are configured in `tailwind.config.js`.
- **ESLint & TypeScript** enforce code quality (`npm run lint`). Build scripts fail fast on type errors because `tsc -b` runs before bundling.
- **Service Worker** registration happens in production builds to allow future offline support, but the worker is optional during local development.

## Key Architectural Decisions

Existing Architecture Decision Records live under `docs/adr`. Review them before making cross-cutting changes:

- `0001-foundational-stack.md` – Explains the Vite + React + Tailwind selection.
- `0002-error-handling-and-storage.md` – Details the shared error reporting surface and local-storage namespacing pattern.

Refer to the [Chrome AI API Integration Guide](./chrome-ai-apis.md) for protocol-level details, request lifecycles, and troubleshooting flow charts.

