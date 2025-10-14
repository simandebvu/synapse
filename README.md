# Synapse · Chrome AI Accessibility Workspace

Synapse is a Vite + React + TypeScript application that turns complex content into accessible experiences using Chrome's built-in AI APIs. The application provides interactive demos and practical implementations of Chrome's Rewriter, Translator, and Prompt APIs with robust error handling, streaming support, and production-ready service wrappers.

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure Chrome AI origin trial**
   - Request a token from [Chrome Origin Trials](https://developer.chrome.com/origintrials/#/trials/active).
   - Create a `.env` file based on `.env.example` and paste the token in `VITE_CHROME_AI_ORIGIN_TRIAL_TOKEN`.
3. **Run the dev server**
   ```bash
   npm run dev
   ```
4. **Open in Chrome Canary** at the URL printed in the terminal (default `http://localhost:5173`). Ensure the matching origin trial flag is enabled.

## Features

### Chrome AI API Integrations
- **Rewriter API**: Text simplification with reading level control, tone adjustment (formal/casual), length modification, and streaming support
- **Translator API**: Multi-language translation (20+ languages) with automatic language detection and format preservation
- **Prompt API**: Conversational AI with temperature control, system prompts, and streaming responses
- **Service Layer**: Production-ready wrappers with error handling, retry logic, content validation, and sanitization

### UI Components
- **Text Input Panel**: Smart textarea with character counting, validation, paste handling, keyboard shortcuts (⌘↵ to submit, ⌘K to clear), and example content loader
- **Workspace Page**: Interactive text processing interface with real-time status indicators
- **Demos Hub**: Centralized testing interface for all Chrome AI APIs with feature descriptions and browser compatibility checks
- **Status Indicators**: Visual feedback for API availability, processing state, and elapsed time tracking

### Developer Experience
- **Comprehensive Error Handling**: Type-safe error guards for Rewriter, Translator, and Prompt APIs
- **React Hooks**: `useRewriter`, `useTranslator`, `usePrompt`, and `useTextInput` for state management
- **Browser Compatibility**: Automatic detection and user-friendly warnings for unsupported browsers
- **Capability Detection**: Runtime checks for API availability with graceful degradation

## Tooling & Architecture

- **Vite + React (TypeScript):** Fast HMR, first-class ESM support with strict TypeScript configuration
- **Tailwind CSS:** Utility-first styling with custom theme tokens for typography, color, and elevation
- **React Router v7:** Root layout with workspace, demos, preferences routes, and 404 handling
- **Error handling:** `AppErrorBoundary`, route error boundary, and global `window` listeners pipe through shared `reportError` utility
- **Local storage:** Namespaced helpers (`createLocalStorageNamespace`) and `preferencesStorage` wrapper
- **Chrome AI readiness:** Origin trial token support via `<meta>` tag with comprehensive capability detection

## Project Structure

```
src/
  components/
    common/        # Shared UI primitives (Logo, BrowserCompatibilityBanner)
    errors/        # React error boundary implementation
    input/         # Text input components (TextInputPanel, CharacterCounter, etc.)
    layout/        # Header, footer, and layout shell
  config/          # Navigation and global settings
  constants/       # Example content and shared constants
  hooks/           # React hooks (useRewriter, useTranslator, usePrompt, useTextInput)
  lib/
    chrome-ai/     # Chrome AI service wrappers and utilities
      errors/      # Type-safe error definitions and guards
      services/    # RewriterService, TranslatorService, PromptService
      utils/       # Content chunking, validation, sanitization, retry logic
    errors/        # Reporting + global handlers
    storage/       # Local storage namespace utilities
    utils/         # Text validation utilities
  pages/           # Route-level surfaces (home, workspace, demos, preferences, 404)
  routes/          # Router + error boundary composition
```

## Demo Pages

Access interactive demos at `/demos`:
- **Rewriter API Demo** (`/demos/rewriter`): Test text simplification with various options
- **Translator API Demo** (`/demos/translator`): Translate between 20+ languages with streaming
- **Prompt API Demo** (`/demos/prompt`): Conversational AI with advanced configuration

Each demo includes:
- Real-time API status indicators
- Streaming response visualization
- Error handling demonstrations
- Browser compatibility checks
- Comprehensive diagnostics

## Scripts

- `npm run dev` – Start Vite dev server.
- `npm run build` – Type-check and build for production.
- `npm run preview` – Preview the production build locally.
- `npm run lint` – Run ESLint on the project.

## API Usage Examples

### Rewriter Service
```typescript
import { RewriterService } from '@/lib/chrome-ai/services'

const rewriter = new RewriterService()
await rewriter.initialize()

// Simplify text to a specific reading level
const result = await rewriter.simplify(text, {
  readingLevel: 'intermediate',
  tone: 'casual',
  length: 'shorter'
})
```

### Translator Service
```typescript
import { TranslatorService } from '@/lib/chrome-ai/services'

const translator = new TranslatorService()
await translator.initialize('en', 'es')

// Translate with streaming
for await (const chunk of translator.translateStream(text)) {
  console.log(chunk) // Partial translation
}
```

### Prompt Service
```typescript
import { PromptService } from '@/lib/chrome-ai/services'

const prompt = new PromptService({
  temperature: 0.7,
  topK: 40
})
await prompt.initialize()

// Conversational AI with system prompt
const response = await prompt.prompt({
  userMessage: 'Explain quantum computing',
  systemPrompt: 'You are a helpful science tutor'
})
```

## Browser Requirements

- **Chrome Canary 137+** (or Dev channel)
- **Chrome AI flags enabled**: Navigate to `chrome://flags` and enable:
  - `#optimization-guide-on-device-model`
  - `#prompt-api-for-gemini-nano`
  - `#translation-api`
  - `#rewriter-api`
- **AI model downloaded**: ~2GB download occurs automatically on first use

## Next Steps

- Expand Workspace page with multi-API processing pipelines
- Add Summarizer and Language Detector API integrations
- Implement Writer & Proofreader API demos
- Add automated tests (Vitest + React Testing Library)
- Integrate state management (Zustand) for cross-component state
