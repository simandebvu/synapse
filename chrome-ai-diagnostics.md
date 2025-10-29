# Chrome AI API Diagnostics Guide

## Common Reasons Why APIs Become Unavailable

### 1. **Chrome Canary Updated**
Chrome Canary updates frequently (sometimes daily). After an update:
- Flags may get reset to defaults
- API behavior may change
- Models may need to be re-downloaded

**Solution**: Re-enable all required flags

### 2. **Flags Got Reset**
This can happen after Chrome updates or restarts.

**Required Flags** (all must be enabled):
```
chrome://flags/#optimization-guide-on-device-model
  → Set to "Enabled BypassPerfRequirement"

chrome://flags/#prompt-api-for-gemini-nano
  → Set to "Enabled"

chrome://flags/#rewriter-api
  → Set to "Enabled"

chrome://flags/#language-detection-api
  → Set to "Enabled"

chrome://flags/#translator-api
  → Set to "Enabled"
```

### 3. **Model Not Downloaded**
The Gemini Nano model may not be downloaded yet.

**Check Model Status**:
1. Open Chrome DevTools Console (F12)
2. Run these checks:

```javascript
// Check Prompt API
await LanguageModel.availability()
// Should return: 'available', 'readily', or 'downloadable'

// Check Rewriter API
await Rewriter.availability()
// Should return: 'available' or 'downloadable'

// If 'downloadable', trigger download:
const session = await LanguageModel.create()
// This will start the model download
```

### 4. **Chrome Version Too Old/New**
The APIs are experimental and version-sensitive.

**Recommended Version**: Chrome Canary 131.0.6778.0 or newer

**Check Your Version**:
- Go to `chrome://version`
- Look for version number

### 5. **Insufficient System Resources**
Gemini Nano requires:
- At least 22GB of free disk space
- Minimum 4GB RAM (8GB+ recommended)
- 64-bit operating system

**Check Disk Space**:
```bash
# Linux/Mac
df -h

# Windows (PowerShell)
Get-PSDrive C | Select-Object Used,Free
```

### 6. **Wrong Chrome Channel**
These APIs are only available in Chrome Canary (Dev/Beta may not have them).

**Verify You're Using Canary**:
- Icon should be yellow/gold
- Version should be 130+
- Check `chrome://version` shows "canary"

## Diagnostic Steps

### Step 1: Verify APIs Exist

Open Chrome DevTools Console and run:

```javascript
// Check if global objects exist
console.log('LanguageModel exists:', typeof LanguageModel !== 'undefined')
console.log('Rewriter exists:', typeof Rewriter !== 'undefined')

// If false, flags are not enabled or wrong Chrome version
```

### Step 2: Check Availability Status

```javascript
// Check each API
async function checkAPIs() {
  try {
    const promptAvail = await LanguageModel.availability()
    console.log('Prompt API:', promptAvail)

    const rewriterAvail = await Rewriter.availability()
    console.log('Rewriter API:', rewriterAvail)

    return { promptAvail, rewriterAvail }
  } catch (error) {
    console.error('Error checking APIs:', error)
  }
}

checkAPIs()
```

**Expected Results**:
- `available` or `readily` = ✅ Ready to use
- `downloadable` = ⚠️ Need to download model
- `unavailable` = ❌ Not enabled or not supported

### Step 3: Trigger Model Download (if needed)

If status is `downloadable`:

```javascript
async function downloadModel() {
  console.log('Starting model download...')
  const session = await LanguageModel.create({
    monitor(progress) {
      console.log(`Downloaded: ${progress.loaded} / ${progress.total} bytes`)
    }
  })
  console.log('Download complete!')
  session.destroy()
}

downloadModel()
```

This can take 10-30 minutes depending on your connection.

### Step 4: Test Each API

```javascript
// Test Prompt API
async function testPrompt() {
  const session = await LanguageModel.create()
  const result = await session.prompt('Say "API is working"')
  console.log('Prompt result:', result)
  session.destroy()
}

// Test Rewriter API
async function testRewriter() {
  const rewriter = await Rewriter.create()
  const result = await rewriter.rewrite('This is a test.')
  console.log('Rewriter result:', result)
  rewriter.destroy()
}

testPrompt()
testRewriter()
```

## Quick Fix Checklist

Run through this checklist:

- [ ] Using Chrome Canary (not stable/beta/dev)
- [ ] Version 130.0.6778.0 or newer
- [ ] All 5 flags enabled (see list above)
- [ ] Restarted Chrome after enabling flags
- [ ] `LanguageModel` exists in console
- [ ] `Rewriter` exists in console
- [ ] Model downloaded (not showing 'downloadable')
- [ ] At least 22GB free disk space
- [ ] At least 4GB RAM available

## Still Not Working?

### Force Flag Reset

1. Go to `chrome://flags`
2. Click "Reset all" button at top
3. Restart Chrome
4. Re-enable only the 5 required flags
5. Restart Chrome again

### Clear Chrome Cache

1. Go to `chrome://settings/clearBrowserData`
2. Select "All time"
3. Check "Cached images and files"
4. Clear data
5. Restart Chrome

### Reinstall Chrome Canary

As a last resort:
1. Backup your bookmarks/data
2. Uninstall Chrome Canary completely
3. Delete the profile directory:
   - Windows: `%LOCALAPPDATA%\Google\Chrome SxS`
   - Mac: `~/Library/Application Support/Google/Chrome Canary`
   - Linux: `~/.config/google-chrome-canary`
4. Download fresh from https://www.google.com/chrome/canary/
5. Install and enable flags

## Get Current Status in Your App

You can check the status directly in your Synapse app:

1. Open the app in Chrome Canary
2. Open DevTools Console (F12)
3. Run this command:

```javascript
// Check in your app's context
async function checkSynapseAPIs() {
  // Import the check functions from your app
  const { checkPromptAvailability } = await import('./src/lib/chrome-ai/prompt')
  const { checkRewriterAvailability } = await import('./src/lib/chrome-ai/rewriter')

  const prompt = await checkPromptAvailability()
  const rewriter = await checkRewriterAvailability()

  console.log('Status from Synapse:')
  console.log('- Prompt API:', prompt)
  console.log('- Rewriter API:', rewriter)
}

checkSynapseAPIs()
```

## Common Error Messages

### "LanguageModel is not defined"
**Cause**: Flags not enabled or wrong Chrome version
**Fix**: Enable `chrome://flags/#prompt-api-for-gemini-nano`

### "Rewriter is not defined"
**Cause**: Flag not enabled
**Fix**: Enable `chrome://flags/#rewriter-api`

### "Model is being downloaded"
**Cause**: Model not yet ready
**Fix**: Wait for download to complete (can take 10-30 min)

### "Failed to create session"
**Cause**: Insufficient resources or corrupted model
**Fix**:
1. Check disk space (need 22GB)
2. Restart Chrome
3. Clear cache and re-download

## Need More Help?

1. Check Chrome's AI documentation: https://developer.chrome.com/docs/ai/built-in-apis
2. Report issues: https://github.com/anthropics/claude-code/issues
3. Check Chrome status: https://chromestatus.com/feature/6295888835674112
