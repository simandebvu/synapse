# Testing the Chrome Rewriter API Wrapper

## Prerequisites

### 1. Chrome Browser Setup
You need **Chrome 137+** with the Rewriter API enabled:

1. **Download Chrome Canary or Dev channel**
   - Chrome Canary: https://www.google.com/chrome/canary/
   - Chrome Dev: https://www.google.com/chrome/dev/

2. **Enable Chrome AI flags**
   - Navigate to `chrome://flags`
   - Search for and enable:
     - `#optimization-guide-on-device-model` → **Enabled BypassPerfRequirement**
     - `#prompt-api-for-gemini-nano` → **Enabled**
     - `#rewriter-api` → **Enabled**
   - Restart Chrome

3. **Configure Origin Trial Token**
   - Create `.env` file in project root (if not exists)
   - Add: `VITE_CHROME_AI_ORIGIN_TRIAL_TOKEN=your_token_here`
   - Get token from: https://developer.chrome.com/origintrials/#/trials/active

4. **Verify Model Download**
   - Navigate to `chrome://components`
   - Find "Optimization Guide On Device Model"
   - Click "Check for update" if status is not "Up-to-date"
   - Model is ~2GB, wait for download to complete

### 2. Development Server
```bash
npm install
npm run dev
```

---

## Testing Methods

### Method 1: Interactive Test Page (Recommended)

Navigate to: **http://localhost:5173/test/rewriter**

This page provides a comprehensive test interface for all RewriterService features.

#### Features:
1. **Service Lifecycle**
   - Initialize service
   - Check initialization status
   - Destroy service

2. **Text Simplification**
   - Select reading level (Elementary, Middle School, High School, Adult)
   - Process text with automatic chunking
   - View progress for long content
   - See simplified output

3. **Streaming Rewrite**
   - Test real-time streaming
   - Watch chunks arrive in real-time

4. **Error Handling**
   - See validation errors
   - Retry failures
   - Timeout handling

5. **Event Log**
   - Track all operations
   - See timing and progress
   - Debug issues

#### Test Cases to Try:

**1. Basic Simplification**
- Click "Initialize Service"
- Select "Elementary" reading level
- Click "Test Simplify"
- Verify output is simpler than input

**2. Long Content Chunking**
```typescript
// Paste text longer than 2000 characters
// Should see progress: "Processing chunk 1/3", etc.
```

**3. Streaming**
- Click "Test Streaming Rewrite"
- Watch text appear chunk by chunk

**4. Error Handling**
- Clear input text completely
- Click "Test Simplify"
- Should see validation error

**5. Reading Levels**
- Try each reading level
- Compare outputs
- Elementary should be most simplified

---

### Method 2: Browser Console Testing

Open DevTools console and run:

```javascript
// Import the service (in browser with build)
const { RewriterService } = await import('/src/lib/chrome-ai/index.ts')

// Create service
const service = new RewriterService({
  enableRetry: true,
  enableChunking: true,
  enableValidation: true
})

// Initialize
await service.initialize()
console.log('Service initialized:', service.initialized)

// Test simplification
const text = "Quantum entanglement is a phenomenon..."
const result = await service.simplify(text, {
  readingLevel: 'elementary',
  onProgress: (current, total) => console.log(`${current}/${total}`)
})
console.log('Result:', result)

// Test streaming
for await (const chunk of service.rewriteStream(text)) {
  console.log('Chunk:', chunk)
}

// Cleanup
service.destroy()
```

---

### Method 3: Add to HomePage

Quick test by adding to the home page:

```tsx
// src/pages/home/HomePage.tsx
import { useState } from 'react'
import { RewriterService } from '@/lib/chrome-ai'

export const HomePage = () => {
  const [result, setResult] = useState('')

  const testRewriter = async () => {
    const service = new RewriterService()
    await service.initialize()

    const simplified = await service.simplify(
      'Complex text here...',
      { readingLevel: 'elementary' }
    )

    setResult(simplified)
    service.destroy()
  }

  return (
    <div>
      <button onClick={testRewriter}>Test Rewriter</button>
      {result && <p>{result}</p>}
    </div>
  )
}
```

---

## Expected Behavior

### ✅ Success Indicators

1. **Initialization**
   - Status changes to "ready"
   - No errors in console
   - Event log shows: "✓ RewriterService initialized successfully"

2. **Simplification**
   - Output text appears
   - Text is simpler/shorter than input
   - For long content: progress updates shown
   - Event log shows: "✓ Simplification complete"

3. **Streaming**
   - Output appears chunk by chunk
   - No waiting for full result
   - Event log shows: "✓ Streaming complete"

4. **Reading Levels**
   - Elementary: Very simple, short sentences, common words
   - Middle School: Moderate complexity
   - High School: Near-original complexity
   - Adult: May be more formal

### ⚠️ Common Issues

#### "Rewriter API is not available"
**Cause:** Chrome flags not enabled or wrong Chrome version
**Fix:**
- Check Chrome version (must be 137+)
- Enable flags in `chrome://flags`
- Restart Chrome

#### "Rewriter API is not supported on this device"
**Cause:** Model not downloaded or system doesn't meet requirements
**Fix:**
- Check `chrome://components`
- Ensure model is downloaded (~2GB)
- Verify system requirements (22GB storage, 4GB VRAM)

#### "Failed to initialize rewriter instance"
**Cause:** Origin trial token missing/invalid
**Fix:**
- Check `.env` file has `VITE_CHROME_AI_ORIGIN_TRIAL_TOKEN`
- Token must be valid for your origin
- Restart dev server after adding token

#### "Input text cannot be empty"
**Cause:** Empty input or validation failed
**Fix:**
- Ensure input has text
- Check for only whitespace
- Try default test text

#### Operation times out
**Cause:** Very long text or slow model
**Fix:**
- Use shorter text
- Wait longer (first run is slower)
- Check system resources

---

## Debugging

### Enable Verbose Logging

In the test page, the event log shows all operations. For more detail:

```javascript
// In browser console
localStorage.debug = 'chrome-ai:*'
```

### Check API Availability

```javascript
// In browser console
window.ai?.rewriter?.availability().then(status => {
  console.log('Rewriter availability:', status)
  // 'readily' = ready to use
  // 'after-download' = model downloading
  // 'no' = not supported
})
```

### Inspect Errors

All errors are logged to:
1. Event log in test UI
2. Browser console (with context)
3. Error reporting system

Check console for detailed stack traces.

---

## Performance Expectations

### Response Times

| Operation | Expected Time |
|-----------|---------------|
| Initialize | 1-3 seconds (first time), <1s (cached) |
| Short text (<500 chars) | 2-5 seconds |
| Medium text (500-2000 chars) | 5-10 seconds |
| Long text (>2000 chars, chunked) | 10-30 seconds |
| Streaming (first chunk) | 2-5 seconds |

### Memory Usage

- Service instance: ~10-20 MB
- Chrome AI model: ~2 GB (one-time download)
- Processing: +100-200 MB during operation

---

## Test Checklist

Use this checklist to verify all features:

- [ ] Service initializes without errors
- [ ] Simple text (< 500 chars) simplifies correctly
- [ ] Long text (> 2000 chars) chunks and processes
- [ ] Progress callbacks fire for chunked content
- [ ] All reading levels produce different outputs
- [ ] Streaming returns chunks progressively
- [ ] Empty input shows validation error
- [ ] Service destroys cleanly
- [ ] Multiple operations work sequentially
- [ ] Page reload works (service re-initializes)

---

## Next Steps

Once basic functionality is verified:

1. **Integration Testing**
   - Integrate into actual UI components
   - Test with real user workflows
   - Add loading states and progress bars

2. **Error UX**
   - Add user-friendly error messages
   - Provide recovery actions
   - Show API availability status

3. **Performance**
   - Add caching for repeated content
   - Optimize chunk sizes
   - Pre-initialize service on app load

4. **Features**
   - Add output comparison view
   - Save/export results
   - History of simplifications

---

## Troubleshooting Resources

- **Chrome AI Docs**: https://developer.chrome.com/docs/ai/built-in-apis
- **Rewriter API**: https://developer.chrome.com/docs/ai/rewriter-api
- **Origin Trials**: https://developer.chrome.com/origintrials
- **System Requirements**: https://developer.chrome.com/docs/ai/built-in#feature-support

---

**Last Updated:** 2025-10-09
**Test Page:** http://localhost:5173/test/rewriter
