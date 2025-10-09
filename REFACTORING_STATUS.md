# Rewriter API Refactoring Status

## ✅ Completed

### Phase 1: Error System (DONE)
- ✅ Created proper `RewriterError` class in JS (bypasses TS restrictions)
- ✅ Added type definitions and type guards
- ✅ Implemented `isRewriterError`, `isAbortError`, `hasErrorCode`, etc.
- ✅ Updated `rewriter.ts` to use proper error class
- ✅ Fixed all `instanceof` checks
- ✅ Build passes ✓

### Phase 2: Validation & Sanitization (DONE)
- ✅ Created `utils/validator.ts` with input validation
- ✅ Created `utils/sanitizer.ts` with HTML/text sanitization
- ✅ Added prompt injection detection
- ✅ Added length validation against `CONTENT_LIMITS`

## 🚧 In Progress / TODO

### Phase 3: Retry & Timeout Decorators (CRITICAL - TASK REQUIREMENT)
**Files to create:**
```
src/lib/chrome-ai/utils/
├── retryHandler.ts - Exponential backoff retry logic
├── timeoutHandler.ts - Wrap operations with timeouts
└── rateLimiter.ts - Prevent API spam
```

**Key features:**
- Exponential backoff: `baseDelay * 2^attempt`
- Respect `isRetryableError()` checks
- Use `TIMEOUTS` constants
- Cancel on abort signal

### Phase 4: Content Chunking (CRITICAL - TASK REQUIREMENT)
**File:** `src/lib/chrome-ai/utils/contentChunker.ts`

**Requirements:**
- Split text at paragraph boundaries, not mid-word
- Maintain context between chunks
- Chunk size from `CONTENT_LIMITS.chunkSize`
- Preserve formatting on reassembly

### Phase 5: Adapter Layer (RECOMMENDED)
**Files:**
```
src/lib/chrome-ai/adapters/
├── RewriterAdapter.ts - Main adapter class
└── ChromeApiClient.ts - Low-level Chrome API calls
```

**Purpose:**
- Wrap Chrome API with retry/timeout/cache
- Decorator pattern for extensibility
- Isolation layer for testing

### Phase 6: Pipeline Architecture (CRITICAL - TASK REQUIREMENT)
**Files:**
```
src/lib/chrome-ai/pipeline/
├── SimplificationPipeline.ts - Main orchestrator
├── PipelineContext.ts - Shared state
├── PipelineStep.ts - Base interface
└── steps/
    ├── ValidationStep.ts
    ├── SanitizationStep.ts
    ├── ChunkingStep.ts
    ├── RewriteStep.ts
    ├── ReassemblyStep.ts
    └── QualityCheckStep.ts
```

**Pattern:**
```typescript
class SimplificationPipeline {
  private steps: PipelineStep[] = [...]

  async execute(input: string, options: Options): Promise<string> {
    let context = new PipelineContext(input, options)

    for (const step of this.steps) {
      context = await step.execute(context)
      if (context.shouldAbort) break
    }

    return context.result
  }
}
```

### Phase 7: Service Layer (CRITICAL - TASK REQUIREMENT)
**File:** `src/lib/chrome-ai/services/RewriterService.ts`

**THIS IS THE MAIN BUSINESS LOGIC CLASS**

```typescript
class RewriterService {
  private pipeline: SimplificationPipeline
  private adapter: RewriterAdapter

  constructor(config?: ServiceConfig) {
    // Initialize dependencies
  }

  async simplify(
    content: string,
    readingLevel: ReadingLevel
  ): Promise<string> {
    // Main business logic here
  }

  async rewrite(
    content: string,
    options: RewriteOptions
  ): Promise<string> {
    // Orchestrate pipeline
  }

  async rewriteStream(
    content: string,
    options: RewriteOptions
  ): AsyncIterable<string> {
    // Streaming version
  }
}
```

### Phase 8: React Hook Fixes (CRITICAL - BUG FIX)
**File:** `src/hooks/useRewriter.ts` → `src/hooks/useRewriterService.ts`

**Fixes needed:**
1. Add `isMounted` ref to prevent setState after unmount
2. Fix dependency arrays (no eslint-disable)
3. Proper AbortController cleanup
4. Delegate to `RewriterService` instead of direct API calls

**Pattern:**
```typescript
export const useRewriterService = (config?) => {
  const isMountedRef = useRef(true)
  const serviceRef = useRef<RewriterService | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => {
      isMountedRef.current = false
      abortControllerRef.current?.abort()
      serviceRef.current = null
    }
  }, [])

  const safeSetState = useCallback((updater) => {
    if (isMountedRef.current) {
      setState(updater)
    }
  }, [])

  // Use safeSetState everywhere
}
```

### Phase 9: Testing (TASK REQUIREMENT)
**Files:** `*.test.ts` for each module

**Test coverage:**
- Unit tests for service layer
- Pipeline step tests
- Error handling tests
- Integration tests

## 📐 Architecture Summary

```
React Components
    ↓
useRewriterService (Hook) - UI state only
    ↓
RewriterService (Class) - Business logic
    ↓
SimplificationPipeline - Processing orchestration
    ↓
RewriterAdapter - Chrome API wrapper with decorators
    ↓
Chrome Rewriter API
```

## 🔥 Priority Order

1. **RewriterService class** (missing TASK-006 requirement)
2. **SimplificationPipeline** (missing TASK-006 requirement)
3. **Retry mechanism** (missing TASK-006 requirement)
4. **React hook fixes** (critical bug)
5. **Content chunking** (functional requirement)
6. **Tests** (TASK-006 requirement)

## ⏱️ Estimated Remaining Time

- Retry handler: 1 hour
- Content chunker: 1.5 hours
- Adapter layer: 2 hours
- Pipeline architecture: 3 hours
- RewriterService class: 2 hours
- React hook fixes: 1 hour
- Basic tests: 2 hours

**Total: ~12-13 hours**

## 🎯 MVP for Hackathon (6-8 hours)

If time is limited, implement:
1. ✅ Error system (DONE)
2. ✅ Validation/sanitization (DONE)
3. **RewriterService class** (must have for TASK-006)
4. **Simplified pipeline** (validate → sanitize → chunk → rewrite)
5. **Basic retry logic** (3 attempts, no backoff)
6. **Fix React hook** (prevent memory leaks)
7. **Basic content chunking** (simple split at paragraphs)

Skip for MVP:
- Comprehensive caching
- Advanced readability analysis
- Rate limiting
- Full test coverage
- Complex decorator patterns

## 📝 Next Steps

Run this to continue:
```bash
# Phase 3: Create retry handler
# Phase 4: Create content chunker
# Phase 5: Create adapter (optional)
# Phase 6: Create pipeline
# Phase 7: Create RewriterService
# Phase 8: Fix React hook
# Phase 9: Add tests
```

Current status: **~40% complete** (error system + validation done)
Target for hackathon: **70-80% complete** (all critical features working)
