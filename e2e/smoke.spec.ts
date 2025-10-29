import { test, expect } from '@playwright/test'
import { navigateTo, waitForPageLoad, verifyBasicAccessibility } from './utils/helpers'

/**
 * Smoke tests - Basic sanity checks to verify app is running
 * These tests should be fast and catch critical failures
 */

test.describe('Smoke Tests', () => {
  test('should load homepage successfully', async ({ page }) => {
    await navigateTo(page, '/')

    // Check page loaded
    await expect(page).toHaveTitle(/Synapse/i)

    // Check main content is visible
    const main = page.locator('main, [role="main"]')
    await expect(main).toBeVisible()
  })

  test('should have proper page structure', async ({ page }) => {
    await navigateTo(page, '/')

    // Check header
    const header = page.locator('header, [role="banner"]')
    await expect(header).toBeVisible()

    // Check navigation
    const nav = page.locator('nav')
    await expect(nav).toBeVisible()

    // Check footer
    const footer = page.locator('footer, [role="contentinfo"]')
    await expect(footer).toBeVisible()
  })

  test('should have accessible navigation', async ({ page }) => {
    await navigateTo(page, '/')

    // Check navigation links exist
    const navLinks = page.locator('nav a')
    const count = await navLinks.count()
    expect(count).toBeGreaterThan(0)

    // Verify each link is accessible
    for (let i = 0; i < count; i++) {
      const link = navLinks.nth(i)
      await expect(link).toBeVisible()

      // Check link has text or aria-label
      const text = await link.textContent()
      const ariaLabel = await link.getAttribute('aria-label')
      expect(text || ariaLabel).toBeTruthy()
    }
  })

  test('should meet basic accessibility requirements', async ({ page }) => {
    await navigateTo(page, '/')
    await verifyBasicAccessibility(page)
  })

  test('should handle navigation between pages', async ({ page }) => {
    await navigateTo(page, '/')

    // Find and click a navigation link (assuming there's a workspace or content link)
    const navLinks = page.locator('nav a')
    const firstLink = navLinks.first()
    const linkText = await firstLink.textContent()

    if (linkText) {
      await firstLink.click()
      await waitForPageLoad(page)

      // Verify navigation occurred
      await expect(page).toHaveURL(/\/.+/)
    }
  })

  test('should display logo/branding', async ({ page }) => {
    await navigateTo(page, '/')

    // Check for logo/branding - look for "Synapse" text or home link
    const header = page.locator('header, [role="banner"]')
    const synapseBrand = header.locator('text=Synapse')

    // Verify header contains the app branding
    await expect(synapseBrand).toBeVisible()
  })

  test('should have responsive meta viewport', async ({ page }) => {
    await navigateTo(page, '/')

    // Check viewport meta tag for mobile responsiveness
    const viewport = await page.locator('meta[name="viewport"]').getAttribute('content')
    expect(viewport).toContain('width=device-width')
  })

  test('should not have console errors on load', async ({ page }) => {
    const errors: string[] = []

    // Listen for console errors
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text())
      }
    })

    await navigateTo(page, '/')

    // Allow some time for any async errors
    await page.waitForTimeout(1000)

    // Filter out known acceptable errors (if any)
    const criticalErrors = errors.filter((err) => {
      // Filter out Chrome AI API unavailable warnings (expected in test env)
      return !err.includes('Chrome AI') && !err.includes('NotFoundError')
    })

    expect(criticalErrors).toHaveLength(0)
  })
})
