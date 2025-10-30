import { describe, it, expect } from 'vitest'
import {
  FORMAT_OPTIONS,
  FORMAT_PRESETS,
  getFormatConfig,
  getAllFormats,
  getFormatPreset,
  isValidFormatCombination,
  getFormatLabels,
} from './formats'
import type { FormatType } from '@/lib/chrome-ai/types'

// Test constants for all format types and preset IDs
const ALL_FORMAT_TYPES: FormatType[] = [
  'bullets',
  'paragraphs',
  'steps',
  'qa',
  'summary',
] as const

const ALL_PRESET_IDS = ['study-guide', 'quick-reference', 'comprehensive', 'tutorial'] as const

describe('formats constants', () => {
  describe('FORMAT_OPTIONS', () => {
    it('should contain all expected format types', () => {
      ALL_FORMAT_TYPES.forEach((type) => {
        expect(FORMAT_OPTIONS[type]).toBeDefined()
        expect(FORMAT_OPTIONS[type].type).toBe(type)
      })
    })

    it('should have complete configuration for each format', () => {
      Object.values(FORMAT_OPTIONS).forEach((config) => {
        expect(config.type).toBeDefined()
        expect(config.label).toBeDefined()
        expect(config.description).toBeDefined()
        expect(config.icon).toBeDefined()
        expect(config.preview).toBeDefined()
        expect(typeof config.supportsCombination).toBe('boolean')
      })
    })

    it('should have bullets format with correct config', () => {
      const bullets = FORMAT_OPTIONS.bullets

      expect(bullets.label).toBe('Bullet Points')
      expect(bullets.supportsCombination).toBe(true)
      expect(bullets.preview).toContain('•')
    })

    it('should have paragraphs format with correct config', () => {
      const paragraphs = FORMAT_OPTIONS.paragraphs

      expect(paragraphs.label).toBe('Paragraphs')
      expect(paragraphs.supportsCombination).toBe(true)
    })

    it('should have steps format with correct config', () => {
      const steps = FORMAT_OPTIONS.steps

      expect(steps.label).toBe('Step-by-Step')
      expect(steps.supportsCombination).toBe(true)
      expect(steps.preview).toContain('1.')
    })

    it('should have qa format with correct config', () => {
      const qa = FORMAT_OPTIONS.qa

      expect(qa.label).toBe('Q&A Format')
      expect(qa.supportsCombination).toBe(true)
      expect(qa.preview).toContain('Q:')
      expect(qa.preview).toContain('A:')
    })

    it('should have summary format with correct config', () => {
      const summary = FORMAT_OPTIONS.summary

      expect(summary.label).toBe('Summary')
      expect(summary.supportsCombination).toBe(true) // Summary can now be combined with other formats
      expect(summary.preview).toContain('Summary:')
    })
  })

  describe('FORMAT_PRESETS', () => {
    it('should contain all expected presets', () => {
      const presetIds = FORMAT_PRESETS.map((p) => p.id)

      expect(presetIds).toContain('study-guide')
      expect(presetIds).toContain('quick-reference')
      expect(presetIds).toContain('comprehensive')
      expect(presetIds).toContain('tutorial')
    })

    it('should have complete configuration for each preset', () => {
      FORMAT_PRESETS.forEach((preset) => {
        expect(preset.id).toBeDefined()
        expect(preset.label).toBeDefined()
        expect(preset.description).toBeDefined()
        expect(preset.formats).toBeDefined()
        expect(preset.formats.length).toBeGreaterThan(0)
        expect(preset.icon).toBeDefined()
      })
    })

    it('should have study-guide preset with correct formats', () => {
      const studyGuide = FORMAT_PRESETS.find((p) => p.id === 'study-guide')

      expect(studyGuide).toBeDefined()
      expect(studyGuide?.formats).toEqual(['summary', 'qa'])
      expect(studyGuide?.label).toBe('Study Guide')
    })

    it('should have quick-reference preset with correct formats', () => {
      const quickRef = FORMAT_PRESETS.find((p) => p.id === 'quick-reference')

      expect(quickRef).toBeDefined()
      expect(quickRef?.formats).toEqual(['bullets', 'steps'])
    })

    it('should have comprehensive preset with correct formats', () => {
      const comprehensive = FORMAT_PRESETS.find((p) => p.id === 'comprehensive')

      expect(comprehensive).toBeDefined()
      expect(comprehensive?.formats).toEqual(['paragraphs', 'bullets', 'qa'])
    })

    it('should have tutorial preset with correct formats', () => {
      const tutorial = FORMAT_PRESETS.find((p) => p.id === 'tutorial')

      expect(tutorial).toBeDefined()
      expect(tutorial?.formats).toEqual(['steps', 'qa'])
    })
  })

  describe('getFormatConfig', () => {
    it('should return config for valid format type', () => {
      const config = getFormatConfig('bullets')

      expect(config).toBeDefined()
      expect(config?.type).toBe('bullets')
    })

    it('should return undefined for invalid format type', () => {
      const config = getFormatConfig('invalid' as FormatType)

      expect(config).toBeUndefined()
    })

    it('should return correct config for all format types', () => {
      ALL_FORMAT_TYPES.forEach((type) => {
        const config = getFormatConfig(type)
        expect(config?.type).toBe(type)
      })
    })

    it('should handle edge cases gracefully', () => {
      // @ts-expect-error Testing runtime behavior with invalid input
      expect(getFormatConfig(null)).toBeUndefined()
      // @ts-expect-error Testing runtime behavior with invalid input
      expect(getFormatConfig(undefined)).toBeUndefined()
      // @ts-expect-error Testing runtime behavior with invalid input
      expect(getFormatConfig('')).toBeUndefined()
    })
  })

  describe('getAllFormats', () => {
    it('should return array of all format configs', () => {
      const formats = getAllFormats()

      expect(Array.isArray(formats)).toBe(true)
      expect(formats.length).toBe(Object.keys(FORMAT_OPTIONS).length)
    })

    it('should include all format types', () => {
      const formats = getAllFormats()
      const types = formats.map((f) => f.type)

      expect(types).toContain('bullets')
      expect(types).toContain('paragraphs')
      expect(types).toContain('steps')
      expect(types).toContain('qa')
      expect(types).toContain('summary')
    })

    it('should return configs with all required properties', () => {
      const formats = getAllFormats()

      formats.forEach((format) => {
        expect(format.type).toBeDefined()
        expect(format.label).toBeDefined()
        expect(format.description).toBeDefined()
        expect(format.icon).toBeDefined()
        expect(format.preview).toBeDefined()
        expect(typeof format.supportsCombination).toBe('boolean')
      })
    })
  })

  describe('getFormatPreset', () => {
    it('should return preset for valid ID', () => {
      const preset = getFormatPreset('study-guide')

      expect(preset).toBeDefined()
      expect(preset?.id).toBe('study-guide')
    })

    it('should return undefined for invalid ID', () => {
      const preset = getFormatPreset('invalid-id')

      expect(preset).toBeUndefined()
    })

    it('should return correct preset for all preset IDs', () => {
      ALL_PRESET_IDS.forEach((id) => {
        const preset = getFormatPreset(id)
        expect(preset?.id).toBe(id)
      })
    })

    it('should handle edge cases gracefully', () => {
      // @ts-expect-error Testing runtime behavior with invalid input
      expect(getFormatPreset(null)).toBeUndefined()
      // @ts-expect-error Testing runtime behavior with invalid input
      expect(getFormatPreset(undefined)).toBeUndefined()
      expect(getFormatPreset('')).toBeUndefined()
    })
  })

  describe('isValidFormatCombination', () => {
    describe('valid combinations', () => {
      it('should return true for single format', () => {
        expect(isValidFormatCombination(['bullets'])).toBe(true)
        expect(isValidFormatCombination(['summary'])).toBe(true)
        expect(isValidFormatCombination(['paragraphs'])).toBe(true)
      })

      it('should return true for combinable formats', () => {
        expect(isValidFormatCombination(['bullets', 'paragraphs'])).toBe(true)
        expect(isValidFormatCombination(['steps', 'qa'])).toBe(true)
        expect(isValidFormatCombination(['bullets', 'paragraphs', 'qa'])).toBe(true)
      })

      it('should return true for all combinable formats together', () => {
        expect(isValidFormatCombination(['bullets', 'paragraphs', 'steps', 'qa'])).toBe(true)
      })

      it('should return true for summary with other formats', () => {
        // Summary can now be combined with other formats for multi-audience content
        expect(isValidFormatCombination(['summary', 'bullets'])).toBe(true)
        expect(isValidFormatCombination(['summary', 'paragraphs'])).toBe(true)
        expect(isValidFormatCombination(['bullets', 'summary'])).toBe(true)
      })

      it('should return true for summary with multiple formats', () => {
        expect(isValidFormatCombination(['summary', 'bullets', 'qa'])).toBe(true)
        expect(isValidFormatCombination(['paragraphs', 'summary', 'steps'])).toBe(true)
      })

      it('should return true for all formats including summary', () => {
        expect(isValidFormatCombination(['bullets', 'paragraphs', 'steps', 'qa', 'summary'])).toBe(true)
      })
    })

    describe('invalid combinations', () => {
      it('should return false for empty array', () => {
        expect(isValidFormatCombination([])).toBe(false)
      })
    })

    describe('edge cases', () => {
      it('should handle duplicate formats', () => {
        // Duplicates still count as multiple items, and summary can now be combined
        expect(isValidFormatCombination(['bullets', 'bullets'])).toBe(true)
        expect(isValidFormatCombination(['summary', 'summary'])).toBe(true)
      })

      it('should throw for null or undefined input', () => {
        // Function expects an array, so null/undefined will throw when accessing .length
        // @ts-expect-error Testing runtime behavior with invalid input
        expect(() => isValidFormatCombination(null)).toThrow()
        // @ts-expect-error Testing runtime behavior with invalid input
        expect(() => isValidFormatCombination(undefined)).toThrow()
      })

      it('should accept arrays with invalid elements (no validation of array contents)', () => {
        // Note: Function doesn't validate array contents, only checks for empty array
        // @ts-expect-error Testing runtime behavior with invalid input
        expect(isValidFormatCombination([null])).toBe(true)
        // @ts-expect-error Testing runtime behavior with invalid input
        expect(isValidFormatCombination([undefined])).toBe(true)
        // @ts-expect-error Testing runtime behavior with mixed input
        expect(isValidFormatCombination(['bullets', null])).toBe(true)
      })
    })
  })

  describe('getFormatLabels', () => {
    it('should return comma-separated labels for single format', () => {
      const labels = getFormatLabels(['bullets'])

      expect(labels).toBe('Bullet Points')
    })

    it('should return comma-separated labels for multiple formats', () => {
      const labels = getFormatLabels(['bullets', 'paragraphs'])

      expect(labels).toBe('Bullet Points, Paragraphs')
    })

    it('should return labels in order provided', () => {
      const labels = getFormatLabels(['qa', 'steps', 'bullets'])

      expect(labels).toBe('Q&A Format, Step-by-Step, Bullet Points')
    })

    it('should return empty string for empty array', () => {
      const labels = getFormatLabels([])

      expect(labels).toBe('')
    })

    it('should handle invalid format types gracefully', () => {
      const labels = getFormatLabels(['invalid' as FormatType])

      expect(labels).toBe('invalid')
    })

    it('should mix valid and invalid formats', () => {
      const labels = getFormatLabels(['bullets', 'invalid' as FormatType, 'qa'])

      expect(labels).toBe('Bullet Points, invalid, Q&A Format')
    })

    it('should handle null and undefined gracefully', () => {
      // @ts-expect-error Testing runtime behavior with invalid input
      expect(() => getFormatLabels(null)).toThrow()
      // @ts-expect-error Testing runtime behavior with invalid input
      expect(() => getFormatLabels(undefined)).toThrow()
    })
  })

  describe('integration - presets and validation', () => {
    it('should have study-guide preset that combines summary with other formats', () => {
      const studyGuide = FORMAT_PRESETS.find((p) => p.id === 'study-guide')

      /**
       * Design Decision: The study-guide preset combines 'summary' + 'qa',
       * which is now fully supported as summary can be combined with other formats.
       *
       * Rationale: Multi-audience and multi-purpose content benefits from multiple formats.
       * The study-guide preset provides both a summary overview AND Q&A format because
       * that's pedagogically valuable for learning materials.
       *
       * This combination is valid for use cases like:
       * - Summary for quick overview
       * - Q&A for practice and deeper understanding
       * - Different formats for different learning styles
       */
      expect(studyGuide?.formats).toContain('summary')
      expect(studyGuide?.formats).toContain('qa')
      expect(isValidFormatCombination(studyGuide!.formats)).toBe(true)
    })

    it('should validate all presets correctly', () => {
      FORMAT_PRESETS.forEach((preset) => {
        const isValid = isValidFormatCombination(preset.formats)
        expect(isValid).toBe(true)
      })
    })
  })

  describe('format preview content', () => {
    it('should have unique preview content for each format', () => {
      const previews = Object.values(FORMAT_OPTIONS).map((f) => f.preview)
      const uniquePreviews = new Set(previews)

      expect(uniquePreviews.size).toBe(previews.length)
    })

    it('should have non-empty preview for all formats', () => {
      Object.values(FORMAT_OPTIONS).forEach((config) => {
        expect(config.preview.length).toBeGreaterThan(0)
      })
    })
  })

  describe('format icons', () => {
    it('should have icon for all formats', () => {
      const icons = Object.values(FORMAT_OPTIONS).map((f) => f.icon)

      // Verify we have an icon for each format type
      expect(icons.length).toBe(Object.keys(FORMAT_OPTIONS).length)

      // Each icon should be a non-empty string
      icons.forEach((icon) => {
        expect(icon.length).toBeGreaterThan(0)
        expect(typeof icon).toBe('string')
      })
    })
  })
})
