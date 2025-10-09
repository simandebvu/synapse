# Troubleshooting: "Rewriter API is not available"

## Error Message
```
RewriterError: Operation failed after 3 attempts:
Rewriter API is not available in this browser.
Ensure you are using Chrome 137+ with the appropriate flags enabled.
```

## Quick Fix Checklist

Follow these steps **in order**:

### ✅ Step 1: Verify Chrome Version

**Required:** Chrome 137 or higher (Canary/Dev channel)

**Check your version:**
1. Open Chrome
2. Go to `chrome://version`
3. Look at the first line: "Google Chrome	137.x.x.x" or higher

**If version < 137:**
- Download Chrome Canary: https://www.google.com/chrome/canary/
- Or Chrome Dev: https://www.google.com/chrome/dev/

---

### ✅ Step 2: Enable Chrome Flags

**Required flags in `chrome://flags`:**

1. Navigate to `chrome://flags`

2. **Flag 1:** Search for `optimization-guide-on-device-model`
   - Set to: **Enabled BypassPerfRequirement**

3. **Flag 2:** Search for `prompt-api-for-gemini-nano`
   - Set to: **Enabled**

4. **Flag 3:** Search for `rewriter-api`
   - Set to: **Enabled**

5. **Restart Chrome** (IMPORTANT!)

**Visual Guide:**
```
chrome://flags

🔍 Search: optimization-guide-on-device-model
   [Enabled BypassPerfRequirement ▼]

🔍 Search: prompt-api-for-gemini-nano
   [Enabled ▼]

🔍 Search: rewriter-api
   [Enabled ▼]

[Relaunch] ← Click this button
```

---

### ✅ Step 3: Download AI Model

**Required:** ~2GB Gemini Nano model

1. Navigate to `chrome://components`

2. Find **"Optimization Guide On Device Model"**

3. Current status should show version number

4. If status is empty or old:
   - Click **"Check for update"**
   - Wait for download (~2GB, may take 5-15 minutes)
   - Status will show version when complete

**Visual check:**
```
chrome://components

Optimization Guide On Device Model
Version: 2024.10.8.2357  ← Should have a version number
Status: Up-to-date       ← Should say this

[Check for update]  ← Click if no version shown
```

---

### ✅ Step 4: Verify in Diagnostics Page

1. Refresh the test page: `http://localhost:5173/test/rewriter`

2. Look at the **"Chrome AI Diagnostics"** section (now added!)

3. Check all items:
   - ✅ Chrome Detected: Yes
   - ✅ Chrome Version: 137+ (OK)
   - ✅ window.ai exists: Yes
   - ✅ window.ai.rewriter exists: Yes
   - ✅ Rewriter availability: **"readily"**

If any show ❌:
- Red X on "window.ai" → Flags not enabled or Chrome not restarted
- Red X on "window.ai.rewriter" → Rewriter flag specifically not enabled
- Yellow warning "after-download" → Model still downloading, wait

---

## Detailed Diagnostics

### Check in Browser Console

Open DevTools (F12) and run:

```javascript
// 1. Check if window.ai exists
console.log('window.ai:', window.ai)
// Expected: Object with properties

// 2. Check if rewriter exists
console.log('window.ai.rewriter:', window.ai?.rewriter)
// Expected: Object with availability() and create() methods

// 3. Check availability
await window.ai?.rewriter?.availability()
// Expected: "readily" (ready to use)
//          "after-download" (model downloading)
//          "no" (not supported)
```

### Expected Outputs

**✅ Correct Setup:**
```javascript
window.ai: {rewriter: {…}, translator: {…}, ...}
window.ai.rewriter: {availability: ƒ, create: ƒ}
await window.ai.rewriter.availability(): "readily"
```

**❌ Flags Not Enabled:**
```javascript
window.ai: undefined
```
**Fix:** Enable flags in chrome://flags and restart

**❌ Rewriter Flag Not Enabled:**
```javascript
window.ai: {translator: {…}, ...}  // rewriter missing
window.ai.rewriter: undefined
```
**Fix:** Enable `rewriter-api` flag specifically

**⏳ Model Downloading:**
```javascript
await window.ai.rewriter.availability(): "after-download"
```
**Fix:** Wait for download in chrome://components

---

## Common Issues

### Issue 1: "window.ai is undefined"

**Symptoms:**
- Diagnostics shows "window.ai exists: No"
- Console shows `window.ai: undefined`

**Causes:**
- Chrome flags not enabled
- Chrome not restarted after enabling flags
- Using regular Chrome instead of Canary/Dev

**Solutions:**
1. Double-check all 3 flags are enabled in chrome://flags
2. Click "Relaunch" button in chrome://flags
3. Close ALL Chrome windows and restart
4. Switch to Chrome Canary if using stable Chrome

---

### Issue 2: "window.ai.rewriter is undefined"

**Symptoms:**
- `window.ai` exists but `window.ai.rewriter` is undefined
- Other APIs work (translator, summarizer) but not rewriter

**Causes:**
- Rewriter flag specifically not enabled
- Typo in flag name

**Solutions:**
1. Search for exact flag name: `rewriter-api`
2. Set to "Enabled" (not "Default")
3. Restart Chrome

---

### Issue 3: "after-download" status

**Symptoms:**
- `window.ai.rewriter.availability()` returns "after-download"
- Everything else looks correct

**Cause:**
- Model is currently downloading

**Solution:**
1. Go to chrome://components
2. Find "Optimization Guide On Device Model"
3. Wait for download (shows progress)
4. Download is ~2GB, may take 5-15 minutes
5. Refresh test page when complete

**Tip:** You can continue using Chrome while model downloads in background

---

### Issue 4: Flags reset after Chrome update

**Symptoms:**
- Was working before, now broken after Chrome update

**Solution:**
1. Chrome updates sometimes reset flags
2. Go back to chrome://flags
3. Re-enable all 3 flags
4. Restart Chrome

---

### Issue 5: Model won't download

**Symptoms:**
- Clicked "Check for update" but nothing happens
- Version field stays empty

**Causes:**
- Insufficient disk space (need 22GB free)
- Network issues
- Metered connection

**Solutions:**
1. Check free disk space: need 22GB minimum
2. Check internet connection
3. Ensure not on metered/mobile connection
4. Try again in a few minutes
5. Restart Chrome and try again

---

## System Requirements

Minimum requirements for Chrome Rewriter API:

| Requirement | Minimum | Recommended |
|-------------|---------|-------------|
| Chrome Version | 137+ | Latest Canary |
| OS | Windows 10, macOS 13, Linux | Latest version |
| RAM | 16 GB | 32 GB |
| GPU VRAM | 4 GB | 8 GB+ |
| Storage (free) | 22 GB | 50 GB |
| Connection | Unmetered | Fast broadband |

**Unsupported:**
- Regular Chrome (stable channel) - use Canary/Dev
- Chrome versions < 137
- Systems with < 4GB VRAM
- Mobile devices (currently)

---

## Testing the Fix

After following all steps:

1. **Refresh** the test page
2. Check **diagnostics section** (now shows at top)
3. All items should be **green checkmarks**
4. Click **"Initialize Service"**
5. Should change to status **"ready"** in green
6. Click **"Test Simplify"**
7. Should see simplified output

**Success looks like:**
```
✅ Chrome Detected: Yes
✅ Chrome Version: 137 (OK)
✅ window.ai exists: Yes
✅ window.ai.rewriter exists: Yes
✅ Rewriter availability: readily

Service Status: ready ✅
[Test output appears]
```

---

## Still Not Working?

If you've followed all steps and it's still not working:

1. **Try in Incognito mode** (Ctrl+Shift+N)
   - Disables extensions that might interfere
   - Fresh environment

2. **Check Chrome flags are saved**
   - Sometimes flags don't save
   - Re-enable and restart again

3. **Clear Chrome cache**
   - Settings → Privacy → Clear browsing data
   - Check "Cached images and files"
   - Time range: "All time"

4. **Verify model download completed**
   - chrome://components
   - "Optimization Guide On Device Model"
   - Should show version number and "Up-to-date"

5. **Check browser console for errors**
   - F12 → Console tab
   - Look for red errors
   - Share screenshot if asking for help

6. **Use the built-in diagnostics**
   - The test page now shows diagnostics at the top
   - Take a screenshot of the diagnostics section
   - This shows exactly what's missing

---

## Getting Help

If still stuck, provide this info:

1. Screenshot of diagnostics section on test page
2. Chrome version from chrome://version
3. Output of chrome://components (Optimization Guide section)
4. Console errors (if any)

**Useful console commands for debugging:**
```javascript
// Copy/paste into browser console
console.log({
  chromeVersion: navigator.userAgent.match(/Chrome\/(\d+)/)?.[1],
  hasWindowAi: 'ai' in window,
  hasRewriter: !!window.ai?.rewriter,
  availability: await window.ai?.rewriter?.availability?.(),
})
```

---

## Quick Reference

**URLs to bookmark:**
- chrome://flags
- chrome://components
- chrome://version
- https://www.google.com/chrome/canary/

**Test page:**
- http://localhost:5173/test/rewriter

**Flags to enable:**
1. `optimization-guide-on-device-model` → Enabled BypassPerfRequirement
2. `prompt-api-for-gemini-nano` → Enabled
3. `rewriter-api` → Enabled

**Success indicator:**
```javascript
await window.ai.rewriter.availability() === "readily"
```
