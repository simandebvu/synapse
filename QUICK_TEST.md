# Quick Test - 5 Minutes

## 🚀 Fastest Way to Test the Rewriter API

### Step 1: Setup Chrome (One-time, 5-10 min)
```bash
1. Download Chrome Canary: https://www.google.com/chrome/canary/
2. Open: chrome://flags
3. Enable these 3 flags:
   - optimization-guide-on-device-model → Enabled BypassPerfRequirement
   - prompt-api-for-gemini-nano → Enabled
   - rewriter-api → Enabled
4. Restart Chrome
5. Open: chrome://components
6. Find "Optimization Guide On Device Model"
7. Click "Check for update" (wait for ~2GB download)
```

### Step 2: Start Dev Server (30 sec)
```bash
cd /home/shingy/Code/synapse
npm run dev
```

### Step 3: Open Test Page (10 sec)
```
http://localhost:5173/test/rewriter
```

### Step 4: Run Test (1 min)
1. Click **"Initialize Service"** button
   - Wait for status to show "ready" (green)

2. Click **"Test Simplify"** button
   - Default text about quantum physics will be simplified
   - Watch for "Processing chunk" messages if text is long
   - See simplified output appear

3. Try different reading levels:
   - Select "Elementary" from dropdown
   - Click "Test Simplify" again
   - Compare outputs

4. Try streaming:
   - Click **"Test Streaming Rewrite"**
   - Watch text appear chunk by chunk

### ✅ Success = You should see:
- Status shows "ready" (green)
- Output text appears (simpler than input)
- Event log shows "✓ Simplification complete"
- No red error messages

### ❌ If it fails:
1. **"Rewriter API is not available"**
   → Check chrome://flags are enabled and Chrome restarted

2. **"Rewriter API is not supported"**
   → Go to chrome://components and update the AI model

3. **Service stays in "initializing"**
   → Wait 30 seconds (first init is slow), check console for errors

4. **Nothing happens**
   → Open DevTools console (F12) and check for JavaScript errors

---

## 🧪 Browser Console Test (Alternative)

Open DevTools Console (F12) and paste:

```javascript
// Quick test in console
(async () => {
  const { RewriterService } = await import('/src/lib/chrome-ai/index.ts')

  console.log('1. Creating service...')
  const service = new RewriterService()

  console.log('2. Initializing...')
  await service.initialize()

  console.log('3. Testing simplification...')
  const result = await service.simplify(
    'Photosynthesis is the process by which plants convert light energy into chemical energy.',
    { readingLevel: 'elementary' }
  )

  console.log('✓ SUCCESS! Result:', result)
  service.destroy()
})()
```

**Expected output:**
```
1. Creating service...
2. Initializing...
3. Testing simplification...
✓ SUCCESS! Result: Plants use sunlight to make food. This is called photosynthesis.
```

---

## 📊 What's Being Tested

The test verifies:
- ✅ **Error System**: Proper error handling
- ✅ **Validation**: Input sanitization and checks
- ✅ **Chunking**: Long text split into parts
- ✅ **Retry Logic**: Failed operations retry automatically
- ✅ **Service Layer**: RewriterService class works
- ✅ **Reading Levels**: Different complexity outputs
- ✅ **Streaming**: Real-time chunk delivery

---

## 🎯 Expected Results by Reading Level

**Input:** "Quantum entanglement is a physical phenomenon..."

**Elementary:**
> Quantum entanglement happens when tiny particles connect. When one particle changes, the other changes too, even if they are far apart. This is very strange and different from normal things we see every day.

**Middle School:**
> Quantum entanglement occurs when particles become connected. Their properties are linked, so measuring one particle immediately affects the other, no matter how far apart they are. This is one of the weird things about quantum physics.

**High School:**
> Quantum entanglement is a phenomenon where particles become correlated such that measuring one instantly affects the other, regardless of distance. This violates classical physics principles and is a key feature distinguishing quantum from classical mechanics.

**Adult:**
> Quantum entanglement represents a fundamental departure from classical mechanics, wherein particle states become inextricably linked through quantum correlation. Measurement of entangled particles demonstrates non-local phenomena that challenge our conventional understanding of causality and information transfer.

---

## 🐛 Common Issues & Fixes

| Problem | Cause | Fix |
|---------|-------|-----|
| API not available | Flags disabled | Enable in chrome://flags |
| Model downloading | First use | Wait in chrome://components |
| Origin trial error | Missing .env token | Add VITE_CHROME_AI_ORIGIN_TRIAL_TOKEN |
| Timeout | Very long text | Use shorter text or wait longer |
| Empty output | Validation error | Check input has text |

---

## 📝 Test Checklist (30 seconds each)

- [ ] Service initializes (click Initialize → see "ready")
- [ ] Elementary simplification works
- [ ] Long text chunks (paste >2000 char text)
- [ ] Streaming shows progressive output
- [ ] Error handling (clear input → get validation error)

**Total time: ~3 minutes**

---

## 🎉 Next Steps After Testing

If tests pass:
1. Integrate into actual UI components
2. Add to the workspace page
3. Connect to input components
4. Build side-by-side comparison view

See `TESTING_GUIDE.md` for comprehensive testing documentation.

---

**Quick Access:**
- Test Page: http://localhost:5173/test/rewriter
- Home: http://localhost:5173
- Preferences: http://localhost:5173/preferences
