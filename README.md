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
- **Writing Enhancement**: Comprehensive writing assistance combining multiple APIs:
  - Grammar and spelling correction (Proofreader API)
  - Tone adjustment (Writer + Rewriter APIs)
  - Key point extraction for summaries (Prompt API)
  - Text expansion and elaboration (Writer API)
  - Actionable writing improvement suggestions (Prompt API)
- **Service Layer**: Production-ready wrappers with error handling, retry logic, content validation, and sanitization

### UI Components
- **Text Input Panel**: Smart textarea with character counting, validation, paste handling, keyboard shortcuts (⌘↵ to submit, ⌘K to clear), and example content loader
- **File Upload System**: Drag-and-drop file upload with support for TXT, PDF, and DOCX formats
  - Automatic text extraction with progress indicators
  - File content validation (magic number verification)
  - Duplicate file detection
  - Retry logic for failed extractions
  - Dynamic timeout scaling based on file size
- **URL Content Extraction**: Extract and process article content from web pages
  - Powered by Mozilla Readability for clean article extraction
  - Removes ads, navigation, and clutter
  - Extracts article metadata (title, author, reading time)
  - Content sanitization with DOMPurify
  - CORS-aware with helpful error messages
- **Workspace Page**: Interactive text processing interface with real-time status indicators and three input modes (text/file/URL)
- **Demos Hub**: Centralized testing interface for all Chrome AI APIs with feature descriptions and browser compatibility checks
- **Status Indicators**: Visual feedback for API availability, processing state, and elapsed time tracking

### Developer Experience
- **Comprehensive Error Handling**: Type-safe error guards for Rewriter, Translator, Prompt, Writer, and Proofreader APIs
- **React Hooks**: `useRewriter`, `useTranslator`, `usePrompt`, `useWritingEnhancement`, `useTextInput`, `useFileUpload`, and `useContentExtraction` for state management
- **Browser Compatibility**: Automatic detection and user-friendly warnings for unsupported browsers
- **Capability Detection**: Runtime checks for API availability with graceful degradation
- **File Processing**: Secure local PDF.js worker, content validation, and robust extraction pipeline
- **Test Infrastructure**: Dedicated test pages for all Chrome AI APIs with real-time diagnostics and event logging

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
    input/         # Text input & file upload components
                   # TextInputPanel, CharacterCounter, FileUploadDropzone,
                   # FileList, FileExtractionProgress, etc.
    layout/        # Header, footer, and layout shell
    ui/            # Reusable UI components (ProgressBar, LoadingSpinner, etc.)
  config/          # Navigation and global settings
  constants/       # Example content and shared constants
  hooks/           # React hooks (useRewriter, useTranslator, usePrompt,
                   # useTextInput, useFileUpload, useContentExtraction)
  lib/
    chrome-ai/     # Chrome AI service wrappers and utilities
      errors/      # Type-safe error definitions and guards
      services/    # RewriterService, TranslatorService, PromptService
      utils/       # Content chunking, validation, sanitization, retry logic
    errors/        # Reporting + global handlers
    storage/       # Local storage namespace utilities
    utils/         # File processing (extraction, validation) and text utilities
  pages/           # Route-level surfaces (home, workspace, demos, preferences, 404)
  routes/          # Router + error boundary composition
```

## Demo Pages

Access interactive demos at `/demos`:
- **Rewriter API Demo** (`/demos/rewriter`): Test text simplification with various options
- **Translator API Demo** (`/demos/translator`): Translate between 20+ languages with streaming
- **Prompt API Demo** (`/demos/prompt`): Conversational AI with advanced configuration
- **Writing Enhancement Demo** (`/demos/writing-enhancement`): Test comprehensive writing assistance features

Each demo includes:
- Real-time API status indicators
- Streaming response visualization
- Error handling demonstrations
- Browser compatibility checks
- Comprehensive diagnostics
- Event logging for debugging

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

// Simplify text to a specific reading level with contextual prompts
const simplified = await rewriter.simplify(text, {
  readingLevel: 'high-school',
  context: 'Audience: product managers evaluating a new launch.',
  technicalTerms: ['OAuth 2.0', 'API gateway'],
  onProgress: (current, total) => console.log(`Processed chunk ${current}/${total}`)
})

// Generate progressive simplifications (adult → high-school → middle-school → elementary)
const stages = await rewriter.simplifyProgressively(text, {
  context: 'Highlight accessibility benefits for executive decision makers.',
  technicalTerms: ['LLM', 'zero-shot classification'],
  onStageComplete: ({ readingLevel }) => console.log(`Completed ${readingLevel} pass`)
})

console.log(stages.map((stage) => stage.readingLevel))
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

### File Upload Hook
```typescript
import { useFileUpload } from '@/hooks/useFileUpload'

const fileUpload = useFileUpload({
  onExtractionComplete: (text, file) => {
    console.log(`Extracted ${text.length} characters from ${file.file.name}`)
  },
  onExtractionError: (error, file) => {
    console.error(`Failed to extract text from ${file.file.name}:`, error)
  }
})

// Add files (supports TXT, PDF, DOCX)
fileUpload.addFiles(files)

// Process all pending files (with automatic retry)
await fileUpload.processFiles()

// Get all extracted text
const allText = fileUpload.getAllExtractedText()
```

### Content Extraction Hook
```typescript
import { useContentExtraction } from '@/hooks/useContentExtraction'

const { extract, content, error, isLoading, clear } = useContentExtraction()

// Extract content from a URL
await extract('https://example.com/article')

// Access extracted content
if (content) {
  console.log('Title:', content.title)
  console.log('Author:', content.byline)
  console.log('Content:', content.textContent)
  console.log('Reading time:', content.readingTime)
}

// Clear extracted content
clear()
```

## Browser Requirements

- **Chrome Canary 137+** (or Dev channel)
- **Chrome AI flags enabled**: Navigate to `chrome://flags` and enable:
  - `#optimization-guide-on-device-model` (required for model download)
  - `#prompt-api-for-gemini-nano` (for Prompt API and writing suggestions)
  - `#translation-api` (for Translator API)
  - `#rewriter-api` (for Rewriter API and tone simplification)
  - `#writer-api` (for Writer and Proofreader APIs - grammar correction, text expansion)
- **AI model downloaded**: ~2GB download occurs automatically on first use

For detailed setup instructions with screenshots, see the **[Writing Enhancement Setup Guide](./docs/SETUP.md)**.

## File Upload Configuration

### Security Features
- **Local PDF.js Worker**: Worker runs locally (no CDN) to prevent MITM attacks
- **Content Validation**: Magic number verification for all file types
  - PDF: Validates `%PDF-` header
  - DOCX: Validates ZIP signature
  - TXT: Validates UTF-8 encoding
- **File Size Limits**: 10MB maximum per file
- **Duplicate Detection**: Prevents uploading the same file twice

### Configuration Options
Set `VITE_PDFJS_WORKER_URL` in `.env` to customize the PDF.js worker location:
```bash
# Use local worker (default, most secure)
VITE_PDFJS_WORKER_URL=

# Or use custom CDN
VITE_PDFJS_WORKER_URL=https://your-cdn.com/pdf.worker.min.mjs
```

### Supported File Formats
- **TXT** (.txt) - Plain text files up to 10MB
- **PDF** (.pdf) - PDF documents with text extraction
- **DOCX** (.docx) - Microsoft Word documents

### Performance
- **Dynamic Timeouts**: Scales with file size (5s base + 2s per MB)
- **Retry Logic**: Automatic retry (up to 2 times) for transient failures
- **Progress Tracking**: Real-time progress indicators for large files

## URL Extraction Notes

The URL extraction feature uses Mozilla Readability to extract clean article content from web pages. Note:

- **CORS Limitations**: Some websites block cross-origin requests. For development, you can:
  - Use a CORS proxy service
  - Install a browser extension that enables CORS
  - Run Chrome with `--disable-web-security` flag (development only)
- **Supported Sites**: Works best with article-based content (blogs, news sites, documentation)
- **Content Sanitization**: All extracted HTML is sanitized with DOMPurify to prevent XSS attacks

### Writing Enhancement Service
```typescript
import { WritingEnhancementService } from '@/lib/chrome-ai/services'

const service = new WritingEnhancementService()
await service.initialize()

// Grammar and spelling correction
const corrected = await service.correctGrammar('Text with erors and mistakes')
console.log(corrected.stats) // { totalCorrections: 2, grammarErrors: 1, spellingErrors: 1, ... }

// Adjust tone
const professional = await service.adjustTone('hey whats up!', 'professional')
const simple = await service.adjustTone('The algorithm utilizes...', 'simple')

// Extract key points
const keyPoints = await service.extractKeyPoints('Long article text...')
console.log(keyPoints) // [{ point: "Main idea", importance: "primary" }, ...]

// Get writing suggestions
const suggestions = await service.getWritingSuggestions('Text to improve')
console.log(suggestions) // [{ category: "clarity", issue: "...", suggestion: "...", priority: "high" }, ...]

// Expand brief text
const expanded = await service.expandText('Brief intro', 'medium')

// Run multiple enhancements at once
const enhanced = await service.enhanceText('Text to enhance', {
  correctGrammar: true,
  extractKeyPoints: true,
  getSuggestions: true,
  adjustTone: 'professional'
})
```

## Next Steps

- Expand Workspace page with multi-API processing pipelines
- Add Summarizer and Language Detector API integrations
- Add automated tests (Vitest + React Testing Library)
- Integrate state management (Zustand) for cross-component state
- Add quality scoring and telemetry for Writing Enhancement
