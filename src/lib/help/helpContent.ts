/**
 * Help Content Database
 *
 * Comprehensive help topics covering all Synapse features.
 * Used by the HelpPanel component for searchable, contextual help.
 */

export interface HelpTopic {
  id: string
  category: 'getting-started' | 'features' | 'troubleshooting' | 'privacy' | 'advanced'
  title: string
  description: string
  content: string
  keywords: string[]
  relatedTopics?: string[]
}

export const helpTopics: HelpTopic[] = [
  // Getting Started
  {
    id: 'what-is-synapse',
    category: 'getting-started',
    title: 'What is Synapse?',
    description: 'Introduction to Synapse and Chrome AI',
    content: `Synapse is a privacy-first browser extension that uses Chrome's built-in AI to transform and analyze your content locally on your device.

**Key Benefits:**
- **100% Local Processing**: All AI operations run on your device - no data is sent to external servers
- **Fast & Responsive**: Powered by Chrome's optimized on-device AI models
- **Privacy-First**: Your content never leaves your browser
- **No API Keys Required**: No cloud services, accounts, or subscriptions needed

**What You Can Do:**
- Rewrite content in different tones and styles
- Translate text between languages
- Extract content from web pages
- Transform content formats
- Analyze images (coming soon)`,
    keywords: ['intro', 'introduction', 'overview', 'what', 'about', 'chrome ai', 'local', 'privacy'],
    relatedTopics: ['browser-requirements', 'privacy-policy'],
  },

  {
    id: 'browser-requirements',
    category: 'getting-started',
    title: 'Browser Requirements',
    description: 'System requirements and browser compatibility',
    content: `Synapse requires specific Chrome features to function properly.

**Minimum Requirements:**
- **Browser**: Chrome 127+ or Edge 127+ (Dev/Canary channels)
- **Operating System**: Windows, macOS, Linux, or ChromeOS
- **Chrome AI**: Built-in AI APIs must be enabled

**Enabling Chrome AI:**
1. Open chrome://flags/#optimization-guide-on-device-model
2. Set to "Enabled BypassPerfRequirement"
3. Restart your browser
4. Navigate to chrome://components
5. Find "Optimization Guide On Device Model" and click "Check for update"

**Origin Trial:**
For production Chrome/Edge, you need an Origin Trial token. Visit the Setup page in Synapse for detailed instructions.`,
    keywords: ['requirements', 'browser', 'chrome', 'edge', 'compatibility', 'setup', 'install', 'enable'],
    relatedTopics: ['troubleshooting-model', 'origin-trial'],
  },

  {
    id: 'origin-trial',
    category: 'getting-started',
    title: 'Origin Trial Setup',
    description: 'How to set up Origin Trial for Chrome AI',
    content: `Origin Trial tokens allow you to use Chrome AI features in stable Chrome/Edge releases.

**Setup Steps:**
1. Visit the Origin Trial Setup page in Synapse
2. Follow the instructions to register at chrome.dev/origintrials
3. Request a token for the "Built-in AI APIs" trial
4. Copy your token
5. Add it to your browser extension settings

**Trial Duration:**
Origin Trials are temporary and expire. You'll need to renew your token periodically.

**Alternative:**
Use Chrome Dev, Canary, or Edge Canary channels which don't require Origin Trial tokens.`,
    keywords: ['origin trial', 'token', 'setup', 'stable', 'production'],
    relatedTopics: ['browser-requirements'],
  },

  // Features
  {
    id: 'workspace-overview',
    category: 'features',
    title: 'Workspace Overview',
    description: 'How to use the main workspace',
    content: `The Workspace is where you transform and analyze content.

**Input Methods:**
- **Text Input**: Type or paste content directly
- **File Upload**: Upload .txt, .md, .pdf, or .docx files
- **URL Extraction**: Fetch content from web pages
- **Image Upload**: Upload images for analysis (if supported)

**Output Options:**
- View original and transformed content side-by-side
- Download transformed content
- Copy to clipboard
- View processing history

**Processing:**
1. Add your content using any input method
2. Select transformation type (rewrite, translate, format)
3. Configure options (tone, style, target language, etc.)
4. Click "Process" to start
5. View results and refine as needed`,
    keywords: ['workspace', 'how to use', 'process', 'transform', 'input', 'output'],
    relatedTopics: ['rewriting-content', 'translating-content', 'content-extraction'],
  },

  {
    id: 'rewriting-content',
    category: 'features',
    title: 'Rewriting Content',
    description: 'Transform content tone and style',
    content: `The Rewriter lets you change the tone and style of your content.

**Available Tones:**
- **Formal**: Professional, polished language
- **Casual**: Conversational, relaxed style
- **Academic**: Scholarly, precise writing
- **Creative**: Expressive, imaginative language

**Available Formats:**
- **Shorter**: Condense while keeping key points
- **Longer**: Expand with more detail

**Best Practices:**
- Provide clear, well-structured input
- Choose appropriate tone for your audience
- Review output for accuracy
- Use retry if results aren't perfect

**Limitations:**
- Maximum input length varies by model
- Complex formatting may be simplified
- Works best with English content`,
    keywords: ['rewrite', 'tone', 'style', 'formal', 'casual', 'academic', 'creative', 'transform'],
    relatedTopics: ['workspace-overview', 'writing-tools'],
  },

  {
    id: 'translating-content',
    category: 'features',
    title: 'Translating Content',
    description: 'Translate between languages',
    content: `Synapse supports translation between multiple languages using Chrome's on-device translation models.

**Supported Languages:**
Check the Workspace for the current list of supported source and target languages.

**Translation Tips:**
- Provide complete sentences for better results
- Simple, clear source text translates better
- Context helps with ambiguous phrases
- Review translations for accuracy

**Quality Factors:**
- Translation quality depends on language pair
- Common languages (English, Spanish, French) typically have better results
- Technical terms may not translate perfectly
- Idioms and cultural references may need adjustment`,
    keywords: ['translate', 'translation', 'language', 'languages', 'multilingual'],
    relatedTopics: ['workspace-overview'],
  },

  {
    id: 'content-extraction',
    category: 'features',
    title: 'Content Extraction',
    description: 'Extract content from web pages',
    content: `Extract clean, readable content from web pages for processing.

**How It Works:**
1. Enter a URL in the workspace
2. Click "Extract Content"
3. Synapse fetches and parses the page
4. Clean content is extracted (removing ads, navigation, etc.)
5. Use the extracted content for rewriting or translation

**Supported Sites:**
- News articles
- Blog posts
- Documentation pages
- Public web content

**Limitations:**
- Requires public URLs (no authentication)
- JavaScript-heavy sites may not work perfectly
- Some sites block automated extraction
- Paywalled content is not accessible

**Privacy:**
Content extraction happens through a CORS proxy for compatibility. The proxy doesn't log or store your data.`,
    keywords: ['extract', 'extraction', 'url', 'web page', 'fetch', 'article', 'scrape'],
    relatedTopics: ['workspace-overview', 'privacy-policy'],
  },

  {
    id: 'writing-tools',
    category: 'features',
    title: 'Writing Tools',
    description: 'Quick writing enhancements',
    content: `Writing Tools provide quick text transformations.

**Available Tools:**
- **Fix Grammar**: Correct grammatical errors
- **Improve Clarity**: Make text clearer and easier to read
- **Shorten**: Reduce length while keeping meaning
- **Expand**: Add more detail and explanation
- **Simplify**: Use simpler words and shorter sentences
- **Formalize**: Make text more professional
- **Casualize**: Make text more conversational

**Usage:**
1. Enter your text in the workspace
2. Select a writing tool
3. Review the transformed output
4. Apply or retry as needed

**Best For:**
- Quick edits and improvements
- Email drafting
- Document preparation
- Content refinement`,
    keywords: ['writing tools', 'grammar', 'clarity', 'improve', 'enhance', 'fix'],
    relatedTopics: ['rewriting-content', 'workspace-overview'],
  },

  {
    id: 'processing-history',
    category: 'features',
    title: 'Processing History',
    description: 'View and manage past transformations',
    content: `Synapse keeps a local history of your transformations.

**Features:**
- View past input and output
- Re-run previous transformations
- Delete individual history items
- Clear all history

**Privacy:**
- History is stored locally in your browser
- Never uploaded to any server
- Cleared when you clear browser data
- Can be exported or deleted at any time

**Management:**
Access history from the Workspace or Data Management page. You can export your history as JSON for backup purposes.`,
    keywords: ['history', 'past', 'previous', 'transformations', 'saved'],
    relatedTopics: ['privacy-policy', 'data-management'],
  },

  // Troubleshooting
  {
    id: 'troubleshooting-model',
    category: 'troubleshooting',
    title: 'Model Download Issues',
    description: 'Fix problems downloading AI models',
    content: `If Chrome AI models aren't downloading:

**Check Model Status:**
1. Visit chrome://components
2. Find "Optimization Guide On Device Model"
3. Check the version and status

**Force Model Download:**
1. Click "Check for update" in chrome://components
2. Wait for download to complete (can take several minutes)
3. Restart your browser

**Common Issues:**
- **No Internet**: Models download from Google's servers
- **Disk Space**: Models require several GB of storage
- **Firewall**: Corporate networks may block downloads
- **Unsupported Device**: Some older devices aren't supported

**Still Not Working?**
1. Check browser version (need 127+)
2. Verify flags are enabled correctly
3. Try Chrome Dev/Canary if on stable Chrome
4. Check console for error messages`,
    keywords: ['model', 'download', 'not working', 'failed', 'error', 'broken', 'fix'],
    relatedTopics: ['browser-requirements', 'troubleshooting-errors'],
  },

  {
    id: 'troubleshooting-errors',
    category: 'troubleshooting',
    title: 'Common Errors',
    description: 'Understanding and fixing common errors',
    content: `Common errors and solutions:

**"Model not available"**
- Models haven't finished downloading
- Check chrome://components and force update
- Wait a few minutes and try again

**"Operation timed out"**
- Large content takes longer to process
- Try smaller chunks of content
- Check browser isn't overwhelmed with other tasks

**"Browser not supported"**
- Chrome/Edge version too old
- Chrome AI not enabled in flags
- Missing Origin Trial token (stable Chrome)

**"Content extraction failed"**
- URL is invalid or blocked
- Site requires authentication
- Try copying content manually instead

**Retry Mechanism:**
Synapse automatically retries failed operations. If max retries are reached, wait a moment and try again manually.`,
    keywords: ['error', 'errors', 'broken', 'not working', 'failed', 'problem', 'issue', 'troubleshoot'],
    relatedTopics: ['troubleshooting-model', 'browser-requirements'],
  },

  // Privacy
  {
    id: 'privacy-policy',
    category: 'privacy',
    title: 'Privacy & Data Handling',
    description: 'How Synapse protects your privacy',
    content: `Synapse is designed with privacy as the top priority.

**100% Local Processing:**
- All AI operations run on your device
- Content is never sent to external servers
- No cloud APIs, no data collection

**Data Storage:**
- Processing history stored locally in browser
- No accounts, no authentication
- No tracking or analytics
- Data cleared with browser data

**Content Extraction:**
- Uses CORS proxy for compatibility
- Proxy doesn't log or store content
- Can be disabled in preferences

**No Third Parties:**
- No external APIs
- No tracking scripts
- No advertisements
- Open source code (verifiable)

**You're in Control:**
- Export your data anytime
- Delete history whenever you want
- No lock-in, no vendor dependence`,
    keywords: ['privacy', 'data', 'security', 'collection', 'tracking', 'local', 'safe'],
    relatedTopics: ['data-management', 'what-is-synapse'],
  },

  {
    id: 'data-management',
    category: 'privacy',
    title: 'Data Management',
    description: 'Export and delete your data',
    content: `Manage your Synapse data from the Data Management page.

**What's Stored:**
- Processing history (input, output, settings)
- User preferences (theme, default options)
- No personal information or credentials

**Available Actions:**
- **Export Data**: Download all your data as JSON
- **Delete History**: Remove all processing history
- **Clear Preferences**: Reset to default settings
- **Delete All Data**: Complete data wipe

**Backup & Restore:**
1. Export your data for backup
2. Keep the JSON file safe
3. Import on another device or after reinstall

**Browser Data:**
Synapse data is stored using browser's localStorage. Clearing browser data will also clear Synapse data.`,
    keywords: ['data', 'export', 'delete', 'clear', 'remove', 'backup', 'manage'],
    relatedTopics: ['privacy-policy'],
  },

  // Advanced
  {
    id: 'keyboard-shortcuts',
    category: 'advanced',
    title: 'Keyboard Shortcuts',
    description: 'Keyboard shortcuts for faster workflow',
    content: `Use these keyboard shortcuts for faster work:

**Workspace:**
- \`Ctrl/Cmd + Enter\`: Process content
- \`Ctrl/Cmd + K\`: Clear input
- \`Ctrl/Cmd + Shift + C\`: Copy output

**General:**
- \`?\`: Open help panel
- \`Esc\`: Close modals/panels
- \`Ctrl/Cmd + ,\`: Open preferences

**Navigation:**
- \`Ctrl/Cmd + 1\`: Home
- \`Ctrl/Cmd + 2\`: Workspace
- \`Ctrl/Cmd + 3\`: Preferences

Note: Not all shortcuts may be available in your browser version.`,
    keywords: ['keyboard', 'shortcuts', 'hotkeys', 'quick', 'fast'],
    relatedTopics: ['workspace-overview'],
  },

  {
    id: 'performance-tips',
    category: 'advanced',
    title: 'Performance Tips',
    description: 'Optimize Synapse performance',
    content: `Tips for best performance:

**Content Size:**
- Keep inputs under 1000 words for best speed
- Break large documents into smaller chunks
- Complex content takes longer to process

**Browser Performance:**
- Close unused tabs to free memory
- Chrome AI models use CPU/GPU resources
- Background tasks may slow processing
- Restart browser if it becomes sluggish

**Model Optimization:**
- Models run faster after first use (warming up)
- First transformation may be slower
- Subsequent operations are quicker

**When to Use:**
- Best on desktop/laptop computers
- May be slower on older devices
- Check chrome://system for device capabilities`,
    keywords: ['performance', 'speed', 'slow', 'fast', 'optimize', 'improve'],
    relatedTopics: ['troubleshooting-errors'],
  },
]

/**
 * Search help topics by query
 */
export const searchHelpTopics = (query: string): HelpTopic[] => {
  const lowerQuery = query.toLowerCase().trim()

  if (!lowerQuery) {
    return helpTopics
  }

  return helpTopics.filter((topic) => {
    const searchableText = [
      topic.title,
      topic.description,
      topic.content,
      ...topic.keywords,
      topic.category,
    ]
      .join(' ')
      .toLowerCase()

    return searchableText.includes(lowerQuery)
  })
}

/**
 * Get help topic by ID
 */
export const getHelpTopic = (id: string): HelpTopic | undefined => {
  return helpTopics.find((topic) => topic.id === id)
}

/**
 * Get topics by category
 */
export const getTopicsByCategory = (
  category: HelpTopic['category']
): HelpTopic[] => {
  return helpTopics.filter((topic) => topic.category === category)
}

/**
 * Get related topics for a given topic
 */
export const getRelatedTopics = (topicId: string): HelpTopic[] => {
  const topic = getHelpTopic(topicId)

  if (!topic || !topic.relatedTopics) {
    return []
  }

  return topic.relatedTopics
    .map((id) => getHelpTopic(id))
    .filter((t): t is HelpTopic => t !== undefined)
}
