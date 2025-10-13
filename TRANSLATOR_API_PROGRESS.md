# Translator API Wrapper - Implementation Progress

**Date:** 2025-10-09
**Status:** 🟡 IN PROGRESS (Types & Errors Complete)
**Task:** TASK-007 - Translator API Integration

---

## Progress Summary

### ✅ Completed (30%)

1. **Research & Documentation** ✅
   - Chrome Translator API documentation reviewed
   - Language Detector API documentation reviewed
   - API patterns identified (uses `self.Translator` and `self.LanguageDetector`)
   - Requirements documented

2. **TypeScript Types** ✅
   - Added `AITranslatorLanguage` type (BCP 47 language codes)
   - Created `AITranslatorCreateOptions` interface
   - Created `AITranslator` interface with `translate()` and `translateStreaming()`
   - Created `AITranslatorFactory` interface
   - Added `AILanguageDetectionResult` type
   - Created `AILanguageDetectorCreateOptions` interface
   - Created `AILanguageDetector` interface
   - Created `AILanguageDetectorFactory` interface
   - Added global declarations for `Translator` and `LanguageDetector`
   - Added `TranslatorErrorCode` type

3. **Error Handling** ✅
   - Created `TranslatorError.js` class
   - Created `TranslatorError.d.ts` type definitions
   - Created `translatorErrorGuards.ts` with type guards
   - Updated `errors/index.ts` to export Translator errors

### 🟡 In Progress

4. **Low-Level API Wrappers** (Next)
   - Create `translator.ts` with wrapper functions
   - Create `languageDetector.ts` with detection functions

### ⏳ Pending

5. **TranslatorService Class**
   - Main business logic class
   - Language detection integration
   - Translation with retry and chunking
   - Streaming support

6. **Validation & Utilities**
   - Language code validation
   - Translation-specific sanitization
   - Retry logic integration

7. **Test Component**
   - TranslatorTest.tsx
   - Language selection UI
   - Detection testing
   - Translation testing

8. **Diagnostics**
   - Update ChromeAiDiagnostics for Translator & LanguageDetector
   - Check API availability

9. **Build & Documentation**
   - Verify TypeScript compilation
   - Create usage documentation
   - Update IMPLEMENTATION_STATUS.md

---

## API Overview

### Translator API

**Namespace:** `self.Translator` (global object)

**Create Instance:**
```typescript
const translator = await Translator.create({
  sourceLanguage: 'en', // BCP 47 code
  targetLanguage: 'es'  // BCP 47 code
})
```

**Methods:**
- `translate(text: string): Promise<string>` - Non-streaming translation
- `translateStreaming(text: string): AsyncIterable<string>` - Streaming translation
- `destroy(): void` - Cleanup

**Requirements:**
- Chrome 138+
- Source and target languages required
- Uses BCP 47 language codes (e.g., 'en', 'es', 'fr', 'ja')

---

### Language Detector API

**Namespace:** `self.LanguageDetector` (global object)

**Create Instance:**
```typescript
const detector = await LanguageDetector.create()
```

**Methods:**
- `detect(text: string): Promise<AILanguageDetectionResult[]>` - Detect language

**Return Format:**
```typescript
[
  { detectedLanguage: 'en', confidence: 0.95 },
  { detectedLanguage: 'es', confidence: 0.03 },
  // ... more results, sorted by confidence
]
```

**Requirements:**
- Chrome 138+
- Works best with longer text
- Returns confidence scores (0.0 - 1.0)

---

## Implementation Plan

### Phase 1: Low-Level Wrappers (Next Step)

Create `src/lib/chrome-ai/translator.ts`:
```typescript
// Availability checking
export const checkTranslatorAvailability(): Promise<AICapabilityAvailability>
export const checkLanguageDetectorAvailability(): Promise<AICapabilityAvailability>

// Translator operations
export const createTranslator(options: AITranslatorCreateOptions): Promise<AITranslator>
export const translateText(translator: AITranslator, input: string): Promise<string>
export const translateTextStreaming(translator: AITranslator, input: string): AsyncIterable<string>
export const destroyTranslator(translator: AITranslator): void

// Language Detection
export const createLanguageDetector(options?: AILanguageDetectorCreateOptions): Promise<AILanguageDetector>
export const detectLanguage(detector: AILanguageDetector, input: string): Promise<AILanguageDetectionResult[]>
export const destroyLanguageDetector(detector: AILanguageDetector): void
```

### Phase 2: TranslatorService Class

Create `src/lib/chrome-ai/services/TranslatorService.ts`:
```typescript
class TranslatorService {
  // Core translation
  async translate(text: string, options: TranslateOptions): Promise<string>
  async translateStream(text: string, options: TranslateOptions): AsyncIterable<string>

  // Language detection
  async detectLanguage(text: string): Promise<AILanguageDetectionResult[]>
  async detectAndTranslate(text: string, targetLanguage: string): Promise<string>

  // Lifecycle
  async initialize(): Promise<void>
  destroy(): void
}
```

### Phase 3: Test Component

Create `src/components/test/TranslatorTest.tsx`:
- Language detection section
- Translation section with source/target language selectors
- Streaming translation test
- Auto-detect and translate functionality
- Event log

### Phase 4: Integration

- Update capabilities.ts to detect Translator and LanguageDetector
- Update diagnostics component
- Export from main index.ts
- Add test route

---

## Files Created

### ✅ Completed

- `src/lib/chrome-ai/types.ts` (updated with Translator & LanguageDetector types)
- `src/lib/chrome-ai/errors/TranslatorError.js`
- `src/lib/chrome-ai/errors/TranslatorError.d.ts`
- `src/lib/chrome-ai/errors/translatorErrorGuards.ts`
- `src/lib/chrome-ai/errors/index.ts` (updated)

### ⏳ To Create

- `src/lib/chrome-ai/translator.ts`
- `src/lib/chrome-ai/services/TranslatorService.ts`
- `src/components/test/TranslatorTest.tsx`
- `src/pages/test/TranslatorTestPage.tsx`

### 📝 To Update

- `src/lib/chrome-ai/capabilities.ts`
- `src/components/test/ChromeAiDiagnostics.tsx`
- `src/lib/chrome-ai/index.ts`
- `src/routes/app-router.tsx`

---

## Key Patterns from Rewriter API

Reuse these successful patterns:

1. **Error Handling** ✅
   - JavaScript error class to bypass TypeScript restrictions
   - Type guards for error checking
   - Retry logic that respects non-retryable errors

2. **Service Architecture** ✅
   - Service class for business logic
   - Low-level functions for API interaction
   - Retry and chunking configurable

3. **Validation** ✅
   - Input validation before API calls
   - Language code validation
   - Error messages with context

4. **Testing** ✅
   - Interactive test component
   - Diagnostic section
   - Event logging
   - Progress tracking

---

## Differences from Rewriter API

1. **Language Parameters**
   - Translator requires source and target languages
   - Language codes use BCP 47 format
   - Language detection is separate API

2. **No Reading Levels**
   - Translation is 1:1, no simplification levels
   - Focus on accuracy, not reading complexity

3. **Language Detection Integration**
   - Can detect source language automatically
   - Returns multiple results with confidence scores
   - Useful for "auto-detect" feature

4. **Streaming Behavior**
   - Similar to Rewriter but for translation
   - Useful for long text translation

---

## Chrome Setup Requirements

Same as Rewriter API:

1. **Chrome Canary 138+** (or Dev)
2. **Enable flags** in `chrome://flags`:
   - `optimization-guide-on-device-model` → Enabled BypassPerfRequirement
   - `prompt-api-for-gemini-nano` → Enabled
   - `translator-api` → Enabled
   - `language-detector-api` → Enabled (if separate flag exists)
3. **Fully restart Chrome** (kill all processes)
4. **Download model** in `chrome://components`

---

## Testing Approach

### Console Testing

```javascript
// Check if APIs exist
'Translator' in self  // Should be true
'LanguageDetector' in self  // Should be true

// Check availability
await Translator.availability()  // 'available' or 'downloadable'
await LanguageDetector.availability()  // 'available' or 'downloadable'

// Test language detection
const detector = await LanguageDetector.create()
const results = await detector.detect('Hello, how are you?')
console.log(results)  // [{ detectedLanguage: 'en', confidence: 0.99 }]

// Test translation
const translator = await Translator.create({
  sourceLanguage: 'en',
  targetLanguage: 'es'
})
const translated = await translator.translate('Hello, world!')
console.log(translated)  // 'Hola, mundo!'

// Cleanup
detector.destroy()
translator.destroy()
```

### UI Testing

1. Open test page
2. Test language detection
3. Select source and target languages
4. Test translation
5. Test streaming
6. Test auto-detect and translate

---

## Next Steps

1. **Create translator.ts** - Low-level wrapper functions
2. **Test build** - Verify TypeScript compilation
3. **Create TranslatorService** - High-level service class
4. **Create test component** - UI for testing
5. **Update diagnostics** - Add Translator/LanguageDetector checks
6. **Documentation** - Usage examples and guides

---

## Estimated Completion

- **Current Progress:** 30%
- **Time Remaining:** ~4-5 hours
- **Next Session:** Create low-level wrappers and service class

---

**Status:** Ready to continue with translator.ts implementation
