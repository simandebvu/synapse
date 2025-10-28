# Synapse User Guide

Synapse is a browser-based workspace for transforming content with Chrome's
built-in AI. Use this guide to understand every page, panel, and control so you
can move from raw input to accessible output with confidence.

## Who This Guide Is For
- Content designers preparing accessible copies of existing material.
- Hackathon teams evaluating Chrome's on-device AI capabilities.
- Writers who need tone, grammar, and summarization assistance without leaving
  the browser.

If you are setting up Synapse for the first time, complete the steps in
[Chrome AI Setup](./chrome-ai-setup.md) before continuing.

## Quick Start Checklist
1. Install dependencies with `npm install`.
2. Add your Chrome origin trial token to `.env` as
   `VITE_CHROME_AI_ORIGIN_TRIAL_TOKEN`.
3. Run `npm run dev` and open the printed URL in Chrome Canary or Dev channel.
4. Confirm the capability badges on the home page show **Ready**.

## Navigating Synapse
Synapse uses a multi-route layout powered by React Router. The navigation bar at
the top of every page exposes the following surfaces:

### Home
Introduces Synapse, highlights the core value proposition, and shows real-time
Chrome AI capability status. Use it to confirm your environment is configured
correctly before opening a workspace.

### Workspace
The primary screen for rewriting, translating, and transforming content. It
combines input controls, AI-powered processing, and an output viewer with
history tracking.

### Demos Hub
Sandbox pages for the Prompt, Rewriter, Translator, and upcoming APIs. Each demo
is isolated, making it easy to experiment with options without impacting your
workspace state.

### Preferences
Personalize default reading levels, target languages, output formats, and the
app theme. Preferences are saved locally for future sessions.

## Workspace Walkthrough
The workspace is composed of modular panels. Inline 💡 help icons (added in this
release) appear wherever the UI may need extra explanation—hover or focus them
to read contextual guidance.

### Input Modes
Use the tabs at the top left of the workspace to switch between four modes:

#### Text Input
- Paste or type text directly into the smart textarea.
- The character counter and validation messages update in real time.
- Keyboard shortcuts: `⌘/Ctrl + Enter` to submit, `⌘/Ctrl + K` to clear.
- Use **Load example** for a pre-filled sample that demonstrates the current
  format selection.

#### File Upload
- Drag-and-drop TXT, PDF, or DOCX files or click **Browse files** to open the
  system picker.
- Each file is scanned for magic numbers and size (10 MB limit) before text is
  extracted locally.
- Progress indicators show extraction status; duplicate uploads are skipped.

#### URL Extraction
- Paste a full `http://` or `https://` URL and select **Extract content**.
- Synapse uses Mozilla Readability to isolate article body content and metadata.
- CORS restrictions may block some domains; the error message provides next
  steps.

#### Writing Tools
- Choose from Proofread, Tone Adjust, Summarize, Expand, Key Points, or
  Suggestions.
- For Tone Adjust, pick a tone (professional, casual, friendly, confident).
- Load the curated example to see how each tool responds before trying your own
  text.

### Output Formats
- Open **Output Formats** to select one or more transformations (paragraphs,
  bullets, key takeaways, lesson plan, summary, and more).
- Summary is exclusive; selecting it disables multi-format streaming to maintain
  focus on the single digest output.
- Presets apply curated combinations for audiences such as educators or
  accessibility reviewers.

### Processing Flow
1. Choose an input mode and provide content.
2. Pick the output formats (or remain in Writing Tools mode).
3. Submit your request. The status badge shows **Processing**, and streaming
   results appear live when multiple formats are selected.
4. Toggle between **Output** and **Comparison** views to inspect rewritten vs.
   original text side by side.
5. Use the elapsed time indicator to gauge how long each run took.

### Processing History
- Every run is logged locally with timestamp, source (text, file, URL, writing
  tools), selected formats, and results.
- Filter entries by format, mark favorites to pin them, and export the complete
  history as JSON.
- Clearing history removes only the log; your preferences remain intact.

## Writing Tools in Depth
- **Proofread** spotlights grammar, spelling, and punctuation fixes with
  structured output.
- **Tone Adjust** gives variant phrasing adjusted to the tone you choose.
- **Summarize** condenses text into short passages, while **Expand** adds detail
  and supporting context.
- **Key Points** lists 3–7 items with importance labels, ideal for study guides.
- **Suggestions** produces actionable improvements grouped by category and
  priority.

After processing, the result replaces the input area. Copy it to the clipboard
or push it into the main workspace by selecting **Use in workspace** (when
available).

## Demos Hub
- Rewriter, Translator, and Prompt demos mirror the official Chrome API method
  signatures.
- Each card in the hub lists availability: **Available**, **Coming Soon**, or
  **Planned**.
- Use these routes to sanity-check API behavior before incorporating it into
  a production flow.

## Preferences
- **Appearance**: Toggle light or dark themes; the change applies instantly.
- **Reading Level**: Set the default target level (Child, Teen, Adult). The
  workspace uses this when reformatting content.
- **Format Presets**: Save a default output combination so new sessions have the
  right layout.
- **Language Targets**: Pick the default translation language and maintain a
  favorites list shown in translators.
- Changes with unsaved state are highlighted; select **Save preferences** to
  persist them locally or **Reset** to discard edits.
- Use **Reset everything** to wipe stored preferences and return to defaults.

## Keyboard Shortcuts & Tips
- `⌘/Ctrl + Enter`: Submit text for processing.
- `⌘/Ctrl + K`: Clear the current text input.
- `Tab` through inline help icons to read guidance with a screen reader.
- Drag the resize handle in text areas to adjust the vertical space.

## Troubleshooting
- The banner “Chrome AI APIs Not Available” means the required browser flags or
  model downloads are missing. Refer to [Chrome AI Setup](./chrome-ai-setup.md).
- Streaming stalls usually indicate Chrome is still downloading the on-device
  model. Keep the tab open until the badge flips to **Ready**.
- For additional scenarios, see the [FAQ](./faq.md).

With these foundations, you are ready to explore the feature tutorials or dive
straight into your own content transformation tasks.
