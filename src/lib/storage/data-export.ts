/**
 * Data export and management utilities for privacy compliance
 * Provides functions to export, clear, and analyze localStorage data
 */

export interface StorageStats {
  totalSize: number // bytes
  itemCount: number
  namespaces: string[]
}

export interface ExportData {
  version: string
  exportDate: string
  data: Record<string, unknown>
}

/**
 * Export all Synapse localStorage data as JSON
 * Only exports keys prefixed with 'synapse' or 'translator'
 * Returns null if export fails
 */
export function exportAllData(): string | null {
  try {
    const data: Record<string, unknown> = {}
    const prefixes = ['synapse', 'translator']

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && prefixes.some((prefix) => key.startsWith(prefix))) {
        try {
          const value = localStorage.getItem(key)
          data[key] = value ? JSON.parse(value) : null
        } catch {
          // If parsing fails, store as raw string
          data[key] = localStorage.getItem(key)
        }
      }
    }

    // Include metadata
    const exportData: ExportData = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      data,
    }

    return JSON.stringify(exportData, null, 2)
  } catch (error) {
    console.error('[data-export] Failed to export data', error)
    return null
  }
}

/**
 * Clear all Synapse data from localStorage
 * Only removes keys prefixed with 'synapse' or 'translator'
 * Returns true if successful, false otherwise
 */
export function clearAllData(): boolean {
  try {
    const keysToRemove: string[] = []
    const prefixes = ['synapse', 'translator']

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && prefixes.some((prefix) => key.startsWith(prefix))) {
        keysToRemove.push(key)
      }
    }

    keysToRemove.forEach((key) => localStorage.removeItem(key))
    return true
  } catch (error) {
    console.error('[data-export] Failed to clear data', error)
    return false
  }
}

/**
 * Get storage statistics for Synapse data
 */
export function getStorageStats(): StorageStats {
  let totalSize = 0
  let itemCount = 0
  const namespaces = new Set<string>()
  const prefixes = ['synapse', 'translator']

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key && prefixes.some((prefix) => key.startsWith(prefix))) {
      const value = localStorage.getItem(key)
      // Calculate size in bytes (UTF-16 characters = 2 bytes each)
      totalSize += (key.length + (value?.length || 0)) * 2
      itemCount++

      // Extract namespace (everything before first colon or dot)
      const namespace = key.split(/[:.]/)[0]
      namespaces.add(namespace)
    }
  }

  return {
    totalSize,
    itemCount,
    namespaces: Array.from(namespaces).sort(),
  }
}

/**
 * Get all keys grouped by namespace
 */
export function getAllKeys(): Record<string, string[]> {
  const keysByNamespace: Record<string, string[]> = {}
  const prefixes = ['synapse', 'translator']

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key && prefixes.some((prefix) => key.startsWith(prefix))) {
      // Extract namespace (everything before first colon or dot)
      const namespace = key.split(/[:.]/)[0]
      if (!keysByNamespace[namespace]) {
        keysByNamespace[namespace] = []
      }
      keysByNamespace[namespace].push(key)
    }
  }

  return keysByNamespace
}

/**
 * Format bytes to human-readable string
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
}

export interface ImportResult {
  success: boolean
  message: string
  importedCount?: number
  skippedCount?: number
  errors?: string[]
}

/**
 * Validate import data structure
 */
function validateImportData(data: unknown): data is ExportData {
  if (!data || typeof data !== 'object') {
    return false
  }

  const exportData = data as Partial<ExportData>

  // Check required fields
  if (!exportData.version || typeof exportData.version !== 'string') {
    return false
  }

  if (!exportData.exportDate || typeof exportData.exportDate !== 'string') {
    return false
  }

  if (!exportData.data || typeof exportData.data !== 'object') {
    return false
  }

  return true
}

/**
 * Import previously exported data from JSON string
 * Validates data structure, handles version migration, and imports to localStorage
 * Returns ImportResult with success status and details
 */
export function importData(jsonString: string): ImportResult {
  try {
    // Check for prototype pollution attempts in raw JSON before parsing
    // __proto__ in JSON can pollute the prototype chain when parsed
    if (jsonString.includes('"__proto__"') || jsonString.includes("'__proto__'")) {
      return {
        success: false,
        message: 'Export contains dangerous __proto__ key that could cause security issues.',
        errors: ['__proto__'],
      }
    }

    // Parse JSON
    let parsedData: unknown
    try {
      parsedData = JSON.parse(jsonString)
    } catch {
      return {
        success: false,
        message: 'Invalid JSON format. Please check the file and try again.',
      }
    }

    // Validate structure
    if (!validateImportData(parsedData)) {
      return {
        success: false,
        message:
          'Invalid export file format. The file must be exported from Synapse.',
      }
    }

    const exportData = parsedData as ExportData

    // Check version compatibility (currently only v1.0 supported)
    if (exportData.version !== '1.0') {
      return {
        success: false,
        message: `Unsupported export version: ${exportData.version}. This version of Synapse supports v1.0 only.`,
      }
    }

    // Check for prototype pollution attack vectors FIRST
    // Must check before iterating with Object.keys() because __proto__ won't show up
    const dangerousKeys = ['__proto__', 'constructor', 'prototype']
    const pollutionAttempts: string[] = []

    // Check for direct dangerous key access (including __proto__ which Object.keys misses)
    // Use hasOwnProperty to check only direct properties, not inherited ones
    for (const dangerousKey of dangerousKeys) {
      if (Object.prototype.hasOwnProperty.call(exportData.data, dangerousKey)) {
        pollutionAttempts.push(dangerousKey)
      }
    }

    // Check for dangerous keys nested in valid key names
    for (const key of Object.keys(exportData.data)) {
      const keyParts = key.split(/[:.]/g)
      if (keyParts.some((part) => dangerousKeys.includes(part))) {
        pollutionAttempts.push(key)
      }
    }

    if (pollutionAttempts.length > 0) {
      return {
        success: false,
        message: `Export contains dangerous keys that could cause security issues: ${pollutionAttempts.join(', ')}`,
        errors: pollutionAttempts,
      }
    }

    // Validate that data contains only Synapse keys
    const prefixes = ['synapse', 'translator']
    const invalidKeys: string[] = []
    for (const key of Object.keys(exportData.data)) {
      if (!prefixes.some((prefix) => key.startsWith(prefix))) {
        invalidKeys.push(key)
      }
    }

    if (invalidKeys.length > 0) {
      return {
        success: false,
        message: `Export contains invalid keys: ${invalidKeys.join(', ')}. Only Synapse data can be imported.`,
        errors: invalidKeys,
      }
    }

    // Import data to localStorage
    let importedCount = 0
    let skippedCount = 0
    const errors: string[] = []

    for (const [key, value] of Object.entries(exportData.data)) {
      try {
        const serialized = JSON.stringify(value)
        localStorage.setItem(key, serialized)
        importedCount++
      } catch (error) {
        skippedCount++
        if (error instanceof Error && error.name === 'QuotaExceededError') {
          errors.push(`${key}: Storage quota exceeded`)
        } else {
          errors.push(`${key}: ${error instanceof Error ? error.message : 'Unknown error'}`)
        }
      }
    }

    // Return result
    if (errors.length > 0) {
      return {
        success: false,
        message: `Import partially failed. ${importedCount} items imported, ${skippedCount} items skipped due to errors.`,
        importedCount,
        skippedCount,
        errors,
      }
    }

    return {
      success: true,
      message: `Successfully imported ${importedCount} items.`,
      importedCount,
    }
  } catch (error) {
    console.error('[data-export] Import failed', error)
    return {
      success: false,
      message: `Import failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    }
  }
}
