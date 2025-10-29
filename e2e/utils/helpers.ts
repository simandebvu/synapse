import { Page, expect } from '@playwright/test'

/**
 * Wait for navigation to complete and network to be idle
 */
export async function waitForPageLoad(page: Page) {
  await page.waitForLoadState('networkidle')
}

/**
 * Navigate to a specific route and wait for load
 */
export async function navigateTo(page: Page, path: string) {
  await page.goto(path)
  await waitForPageLoad(page)
}

/**
 * Check if Chrome AI APIs are available
 * Returns true if available, false otherwise
 */
export async function checkChromeAIAvailability(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    return 'ai' in window && 'rewriter' in (window as Window & { ai?: unknown }).ai
  })
}

/**
 * Mock Chrome AI APIs if not available
 * This allows tests to run in environments without Chrome AI support
 */
export async function mockChromeAIAPIs(page: Page) {
  await page.addInitScript(() => {
    // Mock Chrome AI APIs for testing
    ;(window as Window & { ai?: unknown }).ai = {
      rewriter: {
        create: async () => ({
          rewrite: async (text: string) => `[Mocked rewrite] ${text}`,
          destroy: () => {},
        }),
      },
      translator: {
        create: async () => ({
          translate: async (text: string) => `[Mocked translation] ${text}`,
          destroy: () => {},
        }),
      },
      summarizer: {
        create: async () => ({
          summarize: async (text: string) => `[Mocked summary] ${text}`,
          destroy: () => {},
        }),
      },
      languageDetector: {
        detect: async () => ({ detectedLanguage: 'en', confidence: 1.0 }),
      },
    }
  })
}

/**
 * Fill URL input and submit
 */
export async function extractContentFromURL(page: Page, url: string) {
  await page.fill('#url-input', url)
  await page.click('button[type="submit"]')
}

/**
 * Wait for content extraction to complete
 */
export async function waitForExtraction(page: Page) {
  // Wait for loading state to disappear
  await page.waitForSelector('text=Extracting content...', { state: 'hidden', timeout: 10000 })
}

/**
 * Get text content from an element by test ID
 */
export async function getTextContent(page: Page, testId: string): Promise<string> {
  const element = page.getByTestId(testId)
  return (await element.textContent()) || ''
}

/**
 * Check if element is visible
 */
export async function isVisible(page: Page, selector: string): Promise<boolean> {
  try {
    await page.waitForSelector(selector, { state: 'visible', timeout: 2000 })
    return true
  } catch {
    return false
  }
}

/**
 * Take a visual snapshot for regression testing
 */
export async function takeSnapshot(page: Page, name: string) {
  await expect(page).toHaveScreenshot(`${name}.png`, {
    maxDiffPixels: 100, // Allow small differences
  })
}

/**
 * Upload a file via file input
 */
export async function uploadFile(page: Page, filePath: string) {
  const fileInput = page.locator('input[type="file"]')
  await fileInput.setInputFiles(filePath)
}

/**
 * Wait for and verify success message
 */
export async function verifySuccessMessage(page: Page, expectedText?: string) {
  const successMessage = page.locator('[role="status"], .success-message')
  await expect(successMessage).toBeVisible({ timeout: 5000 })

  if (expectedText) {
    await expect(successMessage).toContainText(expectedText)
  }
}

/**
 * Wait for and verify error message
 */
export async function verifyErrorMessage(page: Page, expectedText?: string) {
  const errorMessage = page.locator('[role="alert"]')
  await expect(errorMessage).toBeVisible({ timeout: 5000 })

  if (expectedText) {
    await expect(errorMessage).toContainText(expectedText)
  }
}

/**
 * Click a navigation link and wait for navigation
 */
export async function clickNavLink(page: Page, linkText: string) {
  await page.click(`nav a:has-text("${linkText}")`)
  await waitForPageLoad(page)
}

/**
 * Toggle mobile menu (for responsive tests)
 */
export async function toggleMobileMenu(page: Page) {
  const menuButton = page.locator('[aria-label*="menu" i]')
  await menuButton.click()
}

/**
 * Get all text from a section
 */
export async function getSectionText(page: Page, heading: string): Promise<string> {
  const section = page.locator(`section:has(h2:has-text("${heading}"), h3:has-text("${heading}"))`)
  return (await section.textContent()) || ''
}

/**
 * Verify accessibility of a page
 * Basic checks: proper headings, landmarks, labels
 */
export async function verifyBasicAccessibility(page: Page) {
  // Check for main landmark
  await expect(page.locator('main, [role="main"]')).toBeVisible()

  // Check for at least one heading
  const headings = page.locator('h1, h2, h3, h4, h5, h6')
  await expect(headings.first()).toBeVisible()

  // Check form inputs have labels
  const inputs = await page.locator('input[type="text"], input[type="url"], textarea').all()
  for (const input of inputs) {
    const id = await input.getAttribute('id')
    if (id) {
      const label = page.locator(`label[for="${id}"]`)
      await expect(label).toBeVisible()
    }
  }
}
