import { describe, it, expect } from 'vitest'
import {
  WRITING_TOOLS,
  TONE_OPTIONS,
  WRITING_TOOL_LIMITS,
  WRITING_TOOL_EXAMPLES,
  getWritingToolsList,
  getToneOptionsList,
  getWritingToolConfig,
  getToneOptionConfig,
  getWritingToolLimit,
} from './writingTools'
import type { WritingTool, ToneOption } from '@/lib/chrome-ai/types'

// Test constants for all writing tools and tone options
const ALL_WRITING_TOOLS: WritingTool[] = [
  'proofread',
  'tone-adjust',
  'summarize',
  'expand',
  'key-points',
  'suggestions',
] as const

const ALL_TONE_OPTIONS: ToneOption[] = [
  'professional',
  'casual',
  'friendly',
  'confident',
] as const

describe('writingTools constants', () => {
  describe('WRITING_TOOLS', () => {
    it('should contain all expected writing tools', () => {
      ALL_WRITING_TOOLS.forEach((tool) => {
        expect(WRITING_TOOLS[tool]).toBeDefined()
        expect(WRITING_TOOLS[tool].tool).toBe(tool)
      })
    })

    it('should have complete configuration for each tool', () => {
      Object.values(WRITING_TOOLS).forEach((config) => {
        expect(config.tool).toBeDefined()
        expect(config.label).toBeDefined()
        expect(config.description).toBeDefined()
        expect(config.icon).toBeDefined()
        expect(typeof config.supportsToneOptions).toBe('boolean')
        expect(typeof config.supportsPreview).toBe('boolean')
        expect(config.estimatedTime).toBeDefined()
      })
    })

    it('should have tone-adjust as only tool supporting tone options', () => {
      expect(WRITING_TOOLS['tone-adjust'].supportsToneOptions).toBe(true)

      const otherTools = Object.values(WRITING_TOOLS).filter(
        (t) => t.tool !== 'tone-adjust'
      )
      otherTools.forEach((tool) => {
        expect(tool.supportsToneOptions).toBe(false)
      })
    })

    it('should have all tools supporting preview', () => {
      Object.values(WRITING_TOOLS).forEach((config) => {
        expect(config.supportsPreview).toBe(true)
      })
    })

    it('should have proofread with correct config', () => {
      const proofread = WRITING_TOOLS.proofread

      expect(proofread.label).toBe('Proofread')
      expect(proofread.supportsToneOptions).toBe(false)
      expect(proofread.supportsPreview).toBe(true)
    })

    it('should have expand with correct config', () => {
      const expand = WRITING_TOOLS.expand

      expect(expand.label).toBe('Expand')
      expect(expand.supportsToneOptions).toBe(false)
    })
  })

  describe('TONE_OPTIONS', () => {
    it('should contain all expected tone options', () => {
      const expectedTones: ToneOption[] = ['professional', 'casual', 'friendly', 'confident']

      expectedTones.forEach((tone) => {
        expect(TONE_OPTIONS[tone]).toBeDefined()
        expect(TONE_OPTIONS[tone].tone).toBe(tone)
      })
    })

    it('should have complete configuration for each tone', () => {
      Object.values(TONE_OPTIONS).forEach((config) => {
        expect(config.tone).toBeDefined()
        expect(config.label).toBeDefined()
        expect(config.description).toBeDefined()
        expect(config.example).toBeDefined()
        expect(config.rewriterTone).toBeDefined()
        expect(config.context).toBeDefined()
      })
    })

    it('should map tones to rewriter API tones correctly', () => {
      expect(TONE_OPTIONS.professional.rewriterTone).toBe('more-formal')
      expect(TONE_OPTIONS.casual.rewriterTone).toBe('more-casual')
      expect(TONE_OPTIONS.friendly.rewriterTone).toBe('as-is')
      expect(TONE_OPTIONS.confident.rewriterTone).toBe('more-formal')
    })

    it('should have unique labels for each tone', () => {
      const labels = Object.values(TONE_OPTIONS).map((t) => t.label)
      const uniqueLabels = new Set(labels)

      expect(uniqueLabels.size).toBe(labels.length)
    })
  })

  describe('WRITING_TOOL_LIMITS', () => {
    it('should have limits for all writing tools', () => {
      ALL_WRITING_TOOLS.forEach((tool) => {
        expect(WRITING_TOOL_LIMITS[tool]).toBeDefined()
        expect(typeof WRITING_TOOL_LIMITS[tool]).toBe('number')
        expect(WRITING_TOOL_LIMITS[tool]).toBeGreaterThan(0)
      })
    })

    it('should have appropriate limits for different tools', () => {
      // Test business rules, not specific values
      // Rule: All limits must be reasonable (between 1KB and 100KB)
      ALL_WRITING_TOOLS.forEach((tool) => {
        const limit = WRITING_TOOL_LIMITS[tool]
        expect(limit).toBeGreaterThanOrEqual(1000) // At least 1KB
        expect(limit).toBeLessThanOrEqual(100000) // At most 100KB
      })
    })

    it('should have lower limit for expand (since output is larger)', () => {
      // Rule: Expand has lower limit because it generates more output
      expect(WRITING_TOOL_LIMITS.expand).toBeLessThan(WRITING_TOOL_LIMITS.summarize)
      expect(WRITING_TOOL_LIMITS.expand).toBeLessThan(WRITING_TOOL_LIMITS['key-points'])
    })

    it('should have higher limits for analysis tools', () => {
      // Rule: Analysis tools (summarize, key-points) need higher limits
      expect(WRITING_TOOL_LIMITS.summarize).toBeGreaterThan(WRITING_TOOL_LIMITS.proofread)
      expect(WRITING_TOOL_LIMITS['key-points']).toBeGreaterThan(WRITING_TOOL_LIMITS.expand)
    })
  })

  describe('WRITING_TOOL_EXAMPLES', () => {
    it('should have examples for all writing tools', () => {
      ALL_WRITING_TOOLS.forEach((tool) => {
        expect(WRITING_TOOL_EXAMPLES[tool]).toBeDefined()
        expect(typeof WRITING_TOOL_EXAMPLES[tool]).toBe('string')
        expect(WRITING_TOOL_EXAMPLES[tool].length).toBeGreaterThan(0)
      })
    })

    it('should have proofread example with errors', () => {
      const example = WRITING_TOOL_EXAMPLES.proofread

      // Test structure, not specific content
      expect(example.length).toBeGreaterThan(20)
      expect(example).toMatch(/[A-Za-z]/) // Contains text
      expect(example.split(/\s+/).length).toBeGreaterThan(5) // Multiple words
    })

    it('should have tone-adjust example with harsh tone', () => {
      const example = WRITING_TOOL_EXAMPLES['tone-adjust']

      // Test structure of example that needs tone adjustment
      expect(example.length).toBeGreaterThan(20)
      expect(example).toMatch(/[A-Z]/) // Has capitalization
      expect(example.split(/[.!?]/).length).toBeGreaterThan(1) // Multiple sentences
    })

    it('should have comprehensive summarize example', () => {
      const example = WRITING_TOOL_EXAMPLES.summarize

      // Summarize needs longer input to be meaningful
      expect(example.length).toBeGreaterThan(200)
      expect(example.split(/[.!?]/).length).toBeGreaterThan(3) // Multiple sentences
    })

    it('should have concise expand example', () => {
      const example = WRITING_TOOL_EXAMPLES.expand

      // Expand starts with concise input
      expect(example.length).toBeLessThan(300)
      expect(example.length).toBeGreaterThan(10)
      expect(example).toMatch(/\w+/) // Contains words
    })

    it('should have key-points example with multiple points', () => {
      const example = WRITING_TOOL_EXAMPLES['key-points']

      // Key-points needs substantial content to extract points from
      expect(example.length).toBeGreaterThan(200)
      // Should have multiple sentences (not just single line)
      expect(example.split(/[.!?]/).length).toBeGreaterThan(3)
    })

    it('should have suggestions example with issues', () => {
      const example = WRITING_TOOL_EXAMPLES.suggestions

      // Suggestions example should have text that can be improved
      expect(example.length).toBeGreaterThan(20)
      expect(example.split(/\s+/).length).toBeGreaterThan(10) // Multiple words to suggest on
    })
  })

  describe('getWritingToolsList', () => {
    it('should return array of all tool configs', () => {
      const tools = getWritingToolsList()

      expect(Array.isArray(tools)).toBe(true)
      expect(tools.length).toBe(Object.keys(WRITING_TOOLS).length)
    })

    it('should include all tool types', () => {
      const tools = getWritingToolsList()
      const toolTypes = tools.map((t) => t.tool)

      expect(toolTypes).toContain('proofread')
      expect(toolTypes).toContain('tone-adjust')
      expect(toolTypes).toContain('summarize')
      expect(toolTypes).toContain('expand')
      expect(toolTypes).toContain('key-points')
      expect(toolTypes).toContain('suggestions')
    })

    it('should return configs with all required properties', () => {
      const tools = getWritingToolsList()

      tools.forEach((tool) => {
        expect(tool.tool).toBeDefined()
        expect(tool.label).toBeDefined()
        expect(tool.description).toBeDefined()
        expect(tool.icon).toBeDefined()
        expect(typeof tool.supportsToneOptions).toBe('boolean')
        expect(typeof tool.supportsPreview).toBe('boolean')
        expect(tool.estimatedTime).toBeDefined()
      })
    })
  })

  describe('getToneOptionsList', () => {
    it('should return array of all tone configs', () => {
      const tones = getToneOptionsList()

      expect(Array.isArray(tones)).toBe(true)
      expect(tones.length).toBe(Object.keys(TONE_OPTIONS).length)
    })

    it('should include all tone types', () => {
      const tones = getToneOptionsList()
      const toneTypes = tones.map((t) => t.tone)

      expect(toneTypes).toContain('professional')
      expect(toneTypes).toContain('casual')
      expect(toneTypes).toContain('friendly')
      expect(toneTypes).toContain('confident')
    })

    it('should return configs with all required properties', () => {
      const tones = getToneOptionsList()

      tones.forEach((tone) => {
        expect(tone.tone).toBeDefined()
        expect(tone.label).toBeDefined()
        expect(tone.description).toBeDefined()
        expect(tone.example).toBeDefined()
        expect(tone.rewriterTone).toBeDefined()
        expect(tone.context).toBeDefined()
      })
    })
  })

  describe('getWritingToolConfig', () => {
    it('should return config for valid tool', () => {
      const config = getWritingToolConfig('proofread')

      expect(config).toBeDefined()
      expect(config.tool).toBe('proofread')
    })

    it('should return correct config for all tools', () => {
      ALL_WRITING_TOOLS.forEach((tool) => {
        const config = getWritingToolConfig(tool)
        expect(config.tool).toBe(tool)
      })
    })

    it('should return undefined for invalid tool', () => {
      // getWritingToolConfig will return undefined for keys that don't exist in WRITING_TOOLS
      // @ts-expect-error - Testing runtime behavior with invalid input
      const config = getWritingToolConfig('invalid')
      expect(config).toBeUndefined()
    })
  })

  describe('getToneOptionConfig', () => {
    it('should return config for valid tone', () => {
      const config = getToneOptionConfig('professional')

      expect(config).toBeDefined()
      expect(config.tone).toBe('professional')
    })

    it('should return correct config for all tones', () => {
      ALL_TONE_OPTIONS.forEach((tone) => {
        const config = getToneOptionConfig(tone)
        expect(config.tone).toBe(tone)
      })
    })

    it('should return undefined for invalid tone', () => {
      // getToneOptionConfig will return undefined for keys that don't exist in TONE_OPTIONS
      // @ts-expect-error - Testing runtime behavior with invalid input
      const config = getToneOptionConfig('invalid')
      expect(config).toBeUndefined()
    })
  })

  describe('getWritingToolLimit', () => {
    it('should return correct limits for all tools', () => {
      ALL_WRITING_TOOLS.forEach((tool) => {
        const limit = getWritingToolLimit(tool)
        expect(typeof limit).toBe('number')
        expect(limit).toBeGreaterThan(0)
      })
    })

    it('should return undefined for invalid tool', () => {
      // @ts-expect-error Testing runtime behavior with invalid input
      const limit = getWritingToolLimit('invalid-tool')
      expect(limit).toBeUndefined()
    })
  })

  describe('integration - examples within limits', () => {
    it('should have all examples within their respective limits', () => {
      ALL_WRITING_TOOLS.forEach((tool) => {
        const example = WRITING_TOOL_EXAMPLES[tool]
        const limit = WRITING_TOOL_LIMITS[tool]

        expect(example.length).toBeLessThanOrEqual(limit)
      })
    })
  })

  describe('estimated time strings', () => {
    it('should have time estimates in consistent format', () => {
      Object.values(WRITING_TOOLS).forEach((config) => {
        expect(config.estimatedTime).toMatch(/\d+-\d+ seconds/)
      })
    })
  })
})
