import type {
  WritingTool,
  WritingToolConfig,
  ToneOption,
  ToneOptionConfig,
} from '@/lib/chrome-ai/types'

/**
 * Configuration for all available writing tools
 */
export const WRITING_TOOLS: Record<WritingTool, WritingToolConfig> = {
  proofread: {
    tool: 'proofread',
    label: 'Proofread',
    description: 'Fix spelling, grammar, and punctuation errors in your text',
    icon: 'check-circle',
    supportsToneOptions: false,
    supportsPreview: true,
    estimatedTime: '10-20 seconds',
  },
  'tone-adjust': {
    tool: 'tone-adjust',
    label: 'Adjust Tone',
    description: 'Change the tone of your text to match your audience',
    icon: 'palette',
    supportsToneOptions: true,
    supportsPreview: true,
    estimatedTime: '5-15 seconds',
  },
  summarize: {
    tool: 'summarize',
    label: 'Summarize',
    description: 'Create a concise summary of your text',
    icon: 'compress',
    supportsToneOptions: false,
    supportsPreview: true,
    estimatedTime: '5-10 seconds',
  },
  expand: {
    tool: 'expand',
    label: 'Expand',
    description: 'Elaborate and add more detail to your text',
    icon: 'expand',
    supportsToneOptions: false,
    supportsPreview: true,
    estimatedTime: '10-20 seconds',
  },
  'key-points': {
    tool: 'key-points',
    label: 'Extract Key Points',
    description: 'Identify and extract the main ideas and key insights',
    icon: 'list',
    supportsToneOptions: false,
    supportsPreview: true,
    estimatedTime: '10-15 seconds',
  },
  suggestions: {
    tool: 'suggestions',
    label: 'Get Suggestions',
    description: 'Receive actionable feedback to improve your writing',
    icon: 'lightbulb',
    supportsToneOptions: false,
    supportsPreview: true,
    estimatedTime: '15-20 seconds',
  },
}

/**
 * Configuration for all available tone options
 */
export const TONE_OPTIONS: Record<ToneOption, ToneOptionConfig> = {
  professional: {
    tone: 'professional',
    label: 'Professional',
    description: 'Formal, business-appropriate language',
    example: 'I would like to request a meeting to discuss the project timeline.',
    rewriterTone: 'more-formal',
    context:
      'Use professional, business-appropriate language. Maintain a formal tone with precise terminology.',
  },
  casual: {
    tone: 'casual',
    label: 'Casual',
    description: 'Relaxed, conversational style',
    example: "Hey! Let's chat about the project timeline sometime soon.",
    rewriterTone: 'more-casual',
    context: 'Use relaxed, conversational language. Keep it friendly and approachable.',
  },
  friendly: {
    tone: 'friendly',
    label: 'Friendly',
    description: 'Warm, approachable, and personable',
    example: "Hi there! I'd love to catch up and talk about how the project is going.",
    rewriterTone: 'as-is',
    context:
      'Use warm, friendly language that feels personable and approachable. Show enthusiasm and care.',
  },
  confident: {
    tone: 'confident',
    label: 'Confident',
    description: 'Assertive and authoritative',
    example: 'We need to schedule a meeting to finalize the project timeline immediately.',
    rewriterTone: 'more-formal',
    context:
      'Use assertive, confident language. Be direct and authoritative while remaining professional.',
  },
}

/**
 * System prompts for Prompt API operations
 */
export const WRITING_TOOL_PROMPTS = {
  proofread: `You are a professional proofreader and editor. Your task is to:
1. Identify and correct spelling errors
2. Fix grammar mistakes
3. Correct punctuation errors
4. Improve sentence structure and clarity
5. Maintain the original meaning and tone

Provide your response as a JSON object with the following structure:
{
  "corrected": "the corrected text",
  "changes": [
    {
      "type": "spelling|grammar|punctuation|style",
      "original": "original text",
      "suggestion": "corrected text",
      "position": { "start": 0, "end": 10 },
      "explanation": "brief explanation of the change"
    }
  ]
}

Be thorough but conservative - only suggest changes that genuinely improve the text.`,

  expand: `You are a creative writing assistant. Your task is to:
1. Elaborate on the given text with additional relevant details
2. Add context, examples, or explanations where appropriate
3. Maintain the original meaning and tone
4. Keep the content coherent and well-structured
5. Aim to expand the text by approximately 50-100%

Provide natural, flowing text that seamlessly integrates with the original content.
Do not include meta-commentary or explanations about what you added.
Simply provide the expanded version of the text.`,

  summarizeContext: `Create a concise summary that captures the key points and main ideas.
Keep the summary clear, coherent, and approximately 25-50% of the original length.`,

  keyPoints: `Extract the key points from the following text as a JSON array.
Each point should identify a main idea, insight, or important piece of information.

For each key point, provide:
1. "point": A clear, concise statement of the key point
2. "importance": Classification as "primary" (most important), "secondary" (supporting), or "supporting" (additional detail)

Return ONLY valid JSON in this exact format:
{
  "keyPoints": [
    { "point": "First key point", "importance": "primary" },
    { "point": "Second key point", "importance": "secondary" }
  ]
}

Focus on extracting 3-7 key points depending on the text length and complexity.
Prioritize the most important and actionable insights.`,

  suggestions: `Analyze the following text and provide actionable writing improvement suggestions as a JSON array.

For each suggestion, provide:
1. "category": One of "structure", "clarity", "engagement", "conciseness", or "tone"
2. "issue": Brief description of what needs improvement
3. "suggestion": Specific, actionable recommendation for improvement
4. "example": (optional) Example showing the improvement
5. "priority": "high", "medium", or "low" based on impact

Return ONLY valid JSON in this exact format:
{
  "suggestions": [
    {
      "category": "clarity",
      "issue": "Sentence is too complex",
      "suggestion": "Break into two shorter sentences",
      "example": "Instead of '...', try '...'",
      "priority": "high"
    }
  ]
}

Provide 3-5 suggestions focusing on the most impactful improvements.
Be specific and constructive, not just critical.`,
} as const

/**
 * Maximum text length limits (in characters)
 */
export const WRITING_TOOL_LIMITS = {
  proofread: 10000,
  'tone-adjust': 10000,
  summarize: 50000, // Can handle longer text for summarization
  expand: 5000, // Shorter limit since output will be larger
  'key-points': 50000, // Can analyze longer documents
  suggestions: 10000,
} as const

/**
 * Example texts for each writing tool
 */
export const WRITING_TOOL_EXAMPLES = {
  proofread: `Their are many reasons why proofreading is important. First its helps catch speling mistakes that can make you're writing look unprofesional. Second, it improve clarity and make sure your message is understood. Finally good proofreading shows attention to detail, and demonstrates that you care about quality.`,

  'tone-adjust': `I need you to send me that report ASAP. We're behind schedule and I can't wait any longer. Get it done now.`,

  summarize: `Artificial intelligence has revolutionized many aspects of modern life, from healthcare to transportation. In healthcare, AI algorithms can analyze medical images with remarkable accuracy, often detecting diseases earlier than traditional methods. Self-driving cars use sophisticated AI systems to navigate roads and avoid obstacles. Natural language processing enables virtual assistants to understand and respond to human speech. Machine learning algorithms power recommendation systems that suggest products, movies, and music based on user preferences. Despite these advances, AI also raises important ethical questions about privacy, bias, and the future of work. As AI continues to evolve, society must grapple with how to harness its benefits while addressing its challenges.`,

  expand: `AI is changing the world. It helps doctors find diseases. Cars can drive themselves. Virtual assistants understand our speech. These technologies are improving our lives.`,

  'key-points': `Climate change represents one of the most pressing challenges facing humanity today. Rising global temperatures are causing polar ice caps to melt at unprecedented rates, leading to sea level rise that threatens coastal communities worldwide. Extreme weather events, including more intense hurricanes, prolonged droughts, and devastating wildfires, are becoming increasingly common. Scientists warn that without significant reductions in greenhouse gas emissions, we risk crossing critical tipping points that could make some changes irreversible. However, there is still hope - renewable energy technologies like solar and wind power are becoming more affordable and efficient, offering a path toward a sustainable future. Individual actions, combined with policy changes and technological innovation, can still make a meaningful difference in addressing this global crisis.`,

  suggestions: `The presentation went pretty good overall. We covered most of the stuff we needed to talk about, although some parts could of been better. Their was a few technical issues with the slides which made things kind of awkward. The audience seemed interested for the most part but you could tell some people were getting bored towards the end. Overall I think we did okay but next time we should probably prepare more and make it more engaging.`,
} as const

/**
 * Get the list of writing tools as an array
 */
export function getWritingToolsList(): WritingToolConfig[] {
  return Object.values(WRITING_TOOLS)
}

/**
 * Get the list of tone options as an array
 */
export function getToneOptionsList(): ToneOptionConfig[] {
  return Object.values(TONE_OPTIONS)
}

/**
 * Get a writing tool config by tool type
 */
export function getWritingToolConfig(tool: WritingTool): WritingToolConfig {
  return WRITING_TOOLS[tool]
}

/**
 * Get a tone option config by tone
 */
export function getToneOptionConfig(tone: ToneOption): ToneOptionConfig {
  return TONE_OPTIONS[tone]
}

/**
 * Get the character limit for a specific writing tool
 */
export function getWritingToolLimit(tool: WritingTool): number {
  return WRITING_TOOL_LIMITS[tool]
}
