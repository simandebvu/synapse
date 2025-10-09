# Chrome Rewriter API - Our Implementation vs Official API

## 🚨 CRITICAL FINDING: We're Using the WRONG API

### Official Chrome Rewriter API (Correct)
```javascript
// Feature detection
if ('Rewriter' in self) {
  // API is supported
}

// Check availability
const availability = await Rewriter.availability()
// Returns: 'unavailable', 'available', 'downloadable'

// Create rewriter
const rewriter = await Rewriter.create({
  sharedContext: 'context',
  tone: 'more-formal',
  format: 'plain-text',
  length: 'shorter'
})

// Rewrite (non-streaming)
const result = await rewriter.rewrite(inputText, {
  context: 'additional context'
})

// Rewrite (streaming)
const stream = rewriter.rewriteStreaming(inputText, {
  context: 'additional context'
})
for await (const chunk of stream) {
  console.log(chunk)
}

// Cleanup
rewriter.destroy()
```

**Namespace:** `self.Rewriter` (global Rewriter object)

**Availability states:** `'unavailable'`, `'available'`, `'downloadable'`

---

### Our Current Implementation (WRONG)
```javascript
// Feature detection
if (window.ai?.rewriter) {
  // API is supported
}

// Check availability
const availability = await window.ai.rewriter.availability()
// Returns: 'no', 'readily', 'after-download'

// Create rewriter
const rewriter = await window.ai.rewriter.create({
  sharedContext: 'context',
  tone: 'more-formal',
  format: 'plain-text',
  length: 'shorter'
})

// Everything else is the same
```

**Namespace:** `window.ai.rewriter` (nested under window.ai)

**Availability states:** `'no'`, `'readily'`, `'after-download'`

---

## Differences Summary

| Aspect | Official API | Our Implementation | Status |
|--------|--------------|-------------------|---------|
| **Namespace** | `self.Rewriter` | `window.ai.rewriter` | ❌ WRONG |
| **Feature Detection** | `'Rewriter' in self` | `window.ai?.rewriter` | ❌ WRONG |
| **Availability Method** | `Rewriter.availability()` | `window.ai.rewriter.availability()` | ❌ WRONG |
| **Availability Values** | `'unavailable'`, `'available'`, `'downloadable'` | `'no'`, `'readily'`, `'after-download'` | ❌ WRONG |
| **Create Method** | `Rewriter.create()` | `window.ai.rewriter.create()` | ❌ WRONG |
| **Rewriter Instance** | Same interface | Same interface | ✅ CORRECT |
| **rewrite() method** | ✅ Correct | ✅ Correct | ✅ CORRECT |
| **rewriteStreaming()** | ✅ Correct | ✅ Correct | ✅ CORRECT |
| **destroy() method** | ✅ Correct | ✅ Correct | ✅ CORRECT |
| **Options (tone, length, format)** | ✅ Correct | ✅ Correct | ✅ CORRECT |

---

## Why This Matters

### 1. **The API Doesn't Exist**
We're checking for `window.ai.rewriter` which **doesn't exist** in the official Chrome implementation. This explains why the user's diagnostic shows:
```
window.ai exists: No
window.ai.rewriter exists: No
```

**The actual API is:** `self.Rewriter` (not nested under `window.ai`)

### 2. **Wrong Availability States**
- **Official:** `'unavailable'`, `'available'`, `'downloadable'`
- **Ours:** `'no'`, `'readily'`, `'after-download'`

We're using incorrect string values that don't match the real API.

### 3. **Wrong Feature Detection**
- **Official:** `if ('Rewriter' in self)`
- **Ours:** `if (window.ai?.rewriter)`

We're checking for the wrong global object.

---

## Where Did We Get It Wrong?

### Likely Confusion Source
There are **two different Chrome AI APIs**:

1. **Prompt API (window.ai)** - For language models
   - Uses: `window.ai.languageModel`
   - Different API with different purpose

2. **Rewriter API (self.Rewriter)** - For rewriting text
   - Uses: `self.Rewriter`
   - This is what we need

We appear to have **mixed up the two APIs** and used the Prompt API's structure (`window.ai.*`) for the Rewriter API.

---

## Correct Implementation

### Types (types.ts)
```typescript
export type AICapabilityAvailability = 'unavailable' | 'available' | 'downloadable'

// Feature detection
declare global {
  interface WindowOrWorkerGlobalScope {
    Rewriter?: AIRewriterFactory
  }
}

// Or simpler:
declare const Rewriter: AIRewriterFactory | undefined
```

### Low-level API (rewriter.ts)
```typescript
export const checkRewriterAvailability = async (): Promise<AICapabilityAvailability> => {
  try {
    if (typeof self === 'undefined' || !('Rewriter' in self)) {
      return 'unavailable'
    }

    const availability = await self.Rewriter!.availability()
    return availability
  } catch (error) {
    return 'unavailable'
  }
}

export const createRewriter = async (
  options?: AIRewriterCreateOptions
): Promise<AIRewriter> => {
  // Check if Rewriter exists
  if (!('Rewriter' in self)) {
    throw new RewriterError(
      'Rewriter API is not available. Ensure you are using Chrome 137+ with flags enabled.',
      'NOT_AVAILABLE'
    )
  }

  // Check availability
  const availability = await self.Rewriter.availability()

  if (availability === 'unavailable') {
    throw new RewriterError('Rewriter API is not supported on this device', 'NOT_SUPPORTED')
  }

  // Create the rewriter instance
  const rewriter = await self.Rewriter.create(options)
  return rewriter
}
```

### Diagnostics (ChromeAiDiagnostics.tsx)
```typescript
const hasRewriterApi = typeof self !== 'undefined' && 'Rewriter' in self

let rewriterAvailability: string | null = null
if (hasRewriterApi) {
  try {
    rewriterAvailability = await self.Rewriter!.availability()
    // Will be: 'unavailable', 'available', or 'downloadable'
  } catch (e) {
    rewriterAvailability = `Error: ${e.message}`
  }
}
```

---

## Impact Assessment

### What Works Despite Wrong API
- **None** - The API we're calling doesn't exist at all

### What Doesn't Work
- ❌ Feature detection (checking wrong object)
- ❌ Availability check (wrong namespace)
- ❌ Creating rewriter (wrong namespace)
- ❌ All operations (can't create instance)

### Why User Sees "window.ai exists: No"
Because `window.ai` is **not part of the Rewriter API** at all. The real API is `self.Rewriter`, which:
- Lives on the global `self` object
- Is NOT nested under `window.ai`
- Has different availability states

---

## Explanation: Why We Thought It Was window.ai

### Research Confusion
When researching Chrome AI APIs, there are multiple related but different APIs:

1. **Prompt API (Gemini Nano)**: Uses `window.ai.languageModel`
2. **Translation API**: Uses `window.ai.translator`
3. **Summarization API**: Uses `window.ai.summarizer`
4. **Rewriter API**: Uses `self.Rewriter` ← Different pattern!

The Rewriter API **does not** follow the `window.ai.*` pattern. It uses a **global Rewriter object** directly.

### Official Documentation Sources
- **Rewriter API**: https://developer.chrome.com/docs/ai/rewriter-api
  - Uses: `self.Rewriter`
  - Availability: `'unavailable' | 'available' | 'downloadable'`

- **Prompt API**: https://developer.chrome.com/docs/ai/prompt-api
  - Uses: `window.ai.languageModel`
  - Different purpose (general language model)

We need to **completely refactor** to use `self.Rewriter` instead of `window.ai.rewriter`.

---

## Action Required

### Files That Need Changes
1. ✅ `types.ts` - Update availability type and global declarations
2. ✅ `rewriter.ts` - Change all `window.ai.rewriter` to `self.Rewriter`
3. ✅ `capabilities.ts` - Update detection logic
4. ✅ `ChromeAiDiagnostics.tsx` - Check for correct API
5. ✅ `RewriterService.ts` - No changes (uses rewriter.ts)
6. ✅ All documentation - Update API examples

### Priority
**CRITICAL** - Nothing works until this is fixed

### Estimated Effort
~30 minutes to update all files

---

## Verification After Fix

After fixing, the diagnostic should show:
```
✅ Rewriter API exists: Yes
✅ Rewriter availability: available (or downloadable)
✅ Can create rewriter: Yes
```

And in console:
```javascript
> 'Rewriter' in self
true

> await Rewriter.availability()
"available"  // or "downloadable" if model needs download

> const r = await Rewriter.create()
[object AIRewriter]
```

---

## Conclusion

**Our implementation is fundamentally wrong** because:
1. We're using `window.ai.rewriter` which doesn't exist
2. The real API is `self.Rewriter` (global object)
3. We're using wrong availability state names
4. We mixed up Rewriter API with Prompt API

**Why user has issues:**
- Not a Chrome setup problem
- Not a flags problem
- **Our code is checking for an API that doesn't exist**

**Next step:**
Complete refactor to use the correct `self.Rewriter` API.
