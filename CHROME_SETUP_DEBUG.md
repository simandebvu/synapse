# Chrome Setup Debug - window.ai Not Available

You've enabled the flags but `window.ai` still doesn't exist. This is a common issue with specific causes.

## Most Common Causes (in order of likelihood)

### 1. Chrome Not Fully Restarted (90% of cases)

**The Problem:** Chrome keeps background processes running even when you close all windows.

**Solution - Full Chrome Restart:**

**Windows:**
```bash
1. Close ALL Chrome windows
2. Open Task Manager (Ctrl+Shift+Esc)
3. Find ALL "Google Chrome" processes
4. Right-click each → End Task
5. Wait 5 seconds
6. Reopen Chrome Canary
```

**macOS:**
```bash
1. Close ALL Chrome windows
2. Press Cmd+Q (this is critical - just closing windows isn't enough!)
3. Open Activity Monitor
4. Search for "Chrome"
5. Force Quit any remaining Chrome processes
6. Wait 5 seconds
7. Reopen Chrome Canary
```

**Linux:**
```bash
# Kill all Chrome processes
pkill -9 chrome
# Or more specific:
killall -9 google-chrome-unstable  # For Canary
# Wait 5 seconds then reopen
```

### 2. Not Using Chrome Canary/Dev (Very Common)

**The Problem:** Regular Chrome (stable) does NOT support these flags, even if you enable them.

**Check Your Chrome Version:**
1. Go to `chrome://version`
2. Copy the FIRST line here

**What you should see:**
- ✅ **Good:** "Google Chrome	137.0.xxxx.xx **canary**"
- ✅ **Good:** "Google Chrome	137.0.xxxx.xx **dev**"
- ❌ **BAD:** "Google Chrome	13x.0.xxxx.xx **official**" ← This won't work!

**If you see "official" (stable Chrome):**
- Download Chrome Canary: https://www.google.com/chrome/canary/
- Install it (it runs alongside regular Chrome)
- Open Canary (yellow icon instead of normal icon)
- Re-enable flags in Canary
- Restart Canary

### 3. Flags Not Actually Saved

**The Problem:** Sometimes Chrome doesn't save flag changes.

**Verify Flags Are Actually Enabled:**

1. Go to `chrome://flags`
2. Search for each flag below and verify EXACT status:

**Flag 1:** `optimization-guide-on-device-model`
- Current value should show: **"Enabled BypassPerfRequirement"**
- NOT "Enabled" (without the BypassPerfRequirement part)
- NOT "Default"

**Flag 2:** `prompt-api-for-gemini-nano`
- Current value should show: **"Enabled"**
- NOT "Default"

**Flag 3:** `rewriter-api`
- Current value should show: **"Enabled"**
- NOT "Default"

**If any show "Default":**
- They're not actually enabled
- Enable them again
- Click "Relaunch" button
- FULLY RESTART (see step 1 above)

---

## Advanced Diagnostic - Run This in Browser Console

Open Chrome DevTools (F12), go to Console tab, and paste this:

```javascript
// Comprehensive diagnostic script
(async () => {
  console.log('=== CHROME AI DIAGNOSTIC ===\n')

  // 1. Chrome version
  const ua = navigator.userAgent
  const chromeMatch = ua.match(/Chrome\/([\d.]+)/)
  const versionMatch = ua.match(/(canary|dev|official)/i)

  console.log('1. CHROME VERSION:')
  console.log('   Version:', chromeMatch ? chromeMatch[1] : 'NOT CHROME')
  console.log('   Channel:', versionMatch ? versionMatch[1] : 'Unknown')
  console.log('   Full UA:', ua)
  console.log('')

  // 2. Window.ai check
  console.log('2. WINDOW.AI CHECK:')
  console.log('   window.ai exists:', typeof window.ai !== 'undefined')
  console.log('   window.ai value:', window.ai)
  console.log('')

  // 3. Check all AI properties
  console.log('3. AI APIS CHECK:')
  if (window.ai) {
    console.log('   window.ai.rewriter:', typeof window.ai.rewriter)
    console.log('   window.ai.translator:', typeof window.ai.translator)
    console.log('   window.ai.summarizer:', typeof window.ai.summarizer)
    console.log('   window.ai.writer:', typeof window.ai.writer)
    console.log('   window.ai.languageModel:', typeof window.ai.languageModel)
  } else {
    console.log('   ❌ window.ai does not exist - flags not active!')
  }
  console.log('')

  // 4. Try to get availability
  console.log('4. REWRITER AVAILABILITY:')
  if (window.ai?.rewriter) {
    try {
      const availability = await window.ai.rewriter.availability()
      console.log('   Status:', availability)
      if (availability === 'readily') {
        console.log('   ✅ Rewriter is ready to use!')
      } else if (availability === 'after-download') {
        console.log('   ⏳ Model is downloading, check chrome://components')
      } else {
        console.log('   ❌ Rewriter not available on this device')
      }
    } catch (e) {
      console.log('   ❌ Error checking availability:', e.message)
    }
  } else {
    console.log('   ❌ window.ai.rewriter does not exist')
  }
  console.log('')

  // 5. Environment check
  console.log('5. ENVIRONMENT:')
  console.log('   Protocol:', window.location.protocol)
  console.log('   Origin:', window.location.origin)
  console.log('   isSecureContext:', window.isSecureContext)
  console.log('')

  // 6. Recommendations
  console.log('6. DIAGNOSIS:')
  if (typeof window.ai === 'undefined') {
    console.log('   🔴 PROBLEM: window.ai does not exist')
    console.log('   ')
    console.log('   MOST LIKELY CAUSES:')
    console.log('   1. Chrome not fully restarted after enabling flags')
    console.log('   2. Using regular Chrome instead of Chrome Canary/Dev')
    console.log('   3. Flags not actually enabled/saved')
    console.log('   ')
    console.log('   ACTIONS TO TAKE:')
    console.log('   → Check chrome://version - should say "canary" or "dev"')
    console.log('   → Go to chrome://flags - verify all 3 flags are enabled')
    console.log('   → FULLY restart Chrome (close ALL windows + kill processes)')
  } else if (!window.ai.rewriter) {
    console.log('   🟡 PROBLEM: window.ai exists but rewriter is missing')
    console.log('   → Enable "rewriter-api" flag in chrome://flags')
    console.log('   → Restart Chrome')
  } else {
    console.log('   ✅ Everything looks good!')
  }

  console.log('\n=== END DIAGNOSTIC ===')
})()
```

**Copy the entire output and share it.**

---

## Step-by-Step Verification Checklist

Follow these steps IN ORDER:

### ☐ Step 1: Verify Chrome Channel
1. Go to `chrome://version`
2. First line should contain "canary" or "dev"
3. **If it says anything else, download Chrome Canary**

### ☐ Step 2: Verify Flags in Chrome
1. Go to `chrome://flags`
2. Search: `optimization-guide-on-device-model`
   - Should show: **"Enabled BypassPerfRequirement"**
3. Search: `prompt-api-for-gemini-nano`
   - Should show: **"Enabled"**
4. Search: `rewriter-api`
   - Should show: **"Enabled"**
5. **If any are "Default", enable them and continue**

### ☐ Step 3: Force Full Chrome Restart
1. Close ALL Chrome windows
2. Kill Chrome processes in Task Manager/Activity Monitor
3. Wait 10 seconds
4. Reopen Chrome Canary

### ☐ Step 4: Verify window.ai
1. Open a new tab
2. Press F12 (DevTools)
3. Console tab
4. Type: `window.ai`
5. Press Enter
6. **Should see:** `{rewriter: {…}, translator: {…}, ...}`
7. **Should NOT see:** `undefined`

### ☐ Step 5: Test Availability
1. In same console, type:
   ```javascript
   await window.ai.rewriter.availability()
   ```
2. **Should return:** `"readily"` or `"after-download"`
3. **Should NOT return:** `"no"` or throw error

---

## Common Mistakes

### ❌ Mistake 1: Not Fully Restarting
- Just closing windows ≠ restart
- Chrome keeps background processes
- Must kill ALL processes

### ❌ Mistake 2: Wrong Chrome Version
- Regular Chrome doesn't work
- Must use Canary (yellow icon) or Dev
- Chrome 137+ required

### ❌ Mistake 3: Testing in Wrong Browser
- Enabled flags in Canary
- But testing in regular Chrome
- Each Chrome version has its own flags

### ❌ Mistake 4: Incognito Mode
- Flags sometimes don't work in incognito
- Test in regular window first

### ❌ Mistake 5: Extensions Blocking
- Some extensions can interfere
- Try disabling all extensions
- Or test in guest mode

---

## Nuclear Option - Complete Reset

If nothing works, do a complete reset:

1. **Uninstall Chrome Canary**
   - Windows: Settings → Apps → Uninstall
   - macOS: Delete from Applications
   - Linux: `sudo apt remove google-chrome-unstable`

2. **Delete Chrome Canary User Data**
   - Windows: `%LOCALAPPDATA%\Google\Chrome SxS\User Data`
   - macOS: `~/Library/Application Support/Google/Chrome Canary`
   - Linux: `~/.config/google-chrome-unstable`

3. **Reinstall Chrome Canary**
   - Download: https://www.google.com/chrome/canary/
   - Install fresh

4. **Enable Flags**
   - Go to `chrome://flags`
   - Enable all 3 flags
   - Restart

5. **Download Model**
   - Go to `chrome://components`
   - Update "Optimization Guide On Device Model"
   - Wait for download

---

## What to Check Right Now

Please provide this information:

1. **Chrome Version** (from `chrome://version` - first line):
   ```
   [Paste here]
   ```

2. **Flag Status** (from `chrome://flags`):
   ```
   optimization-guide-on-device-model: [Paste status]
   prompt-api-for-gemini-nano: [Paste status]
   rewriter-api: [Paste status]
   ```

3. **Console Output** (run the diagnostic script above):
   ```
   [Paste here]
   ```

4. **Have you fully restarted Chrome?** (killed all processes)
   - [ ] Yes
   - [ ] No
   - [ ] Not sure

5. **Are you testing in Chrome Canary** (yellow icon)?
   - [ ] Yes
   - [ ] No
   - [ ] Not sure

---

## Expected Working State

When everything is correct, you should see:

**In chrome://version:**
```
Google Chrome	137.0.6911.0 (Official Build) canary (64-bit)
```

**In chrome://flags:**
```
#optimization-guide-on-device-model
Status: Enabled BypassPerfRequirement

#prompt-api-for-gemini-nano
Status: Enabled

#rewriter-api
Status: Enabled
```

**In browser console:**
```javascript
> window.ai
{rewriter: {…}, translator: {…}, summarizer: {…}, writer: {…}}

> await window.ai.rewriter.availability()
"readily"
```

**In test page diagnostic:**
```
✅ Chrome Detected: Yes
✅ Chrome Version: 137 (OK)
✅ window.ai exists: Yes
✅ window.ai.rewriter exists: Yes
✅ Rewriter availability: readily
```

---

## Still Stuck?

If you've done ALL of the above and it still doesn't work, there might be a system-level issue:

1. **Check system requirements:**
   - 16GB+ RAM
   - 4GB+ VRAM
   - 22GB+ free storage
   - Windows 10+, macOS 13+, or Linux

2. **Try on a different computer** to rule out hardware issues

3. **Check Chrome Canary is latest version:**
   - Help → About Google Chrome Canary
   - Let it update
   - Restart

4. **Report to Chrome team** (this is a Chrome issue, not our code):
   - chromium.org/blink/launching-features/#feature-flags
