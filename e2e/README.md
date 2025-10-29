# E2E Testing with Playwright

This directory contains end-to-end tests for the Synapse application using Playwright.

## Structure

```
e2e/
├── fixtures/        # Test data and mock responses
├── utils/           # Helper functions for E2E tests
├── smoke.spec.ts    # Basic sanity tests
└── README.md        # This file
```

## Running Tests

```bash
# Run all E2E tests
npm run test:e2e

# Run tests with UI mode (recommended for development)
npm run test:e2e:ui

# Run tests in headed mode (see browser)
npm run test:e2e:headed

# Run tests in debug mode
npm run test:e2e:debug

# Run only smoke tests
npm run test:e2e:smoke

# Show test report
npm run test:e2e:report
```

## Configuration

E2E tests are configured in `playwright.config.ts` at the root of the project.

Key settings:
- **Base URL**: `http://localhost:5173` (dev server)
- **Browser**: Chromium with Chrome AI API flags enabled
- **Retries**: 2 retries on CI, 0 locally
- **Screenshots**: Captured on failure
- **Videos**: Recorded on retry
- **Traces**: Captured on first retry

## Chrome AI APIs

Tests are configured to run with Chrome AI API experimental flags:
- `--enable-features=Summarization,LanguageDetection,Translation`
- `--enable-experimental-web-platform-features`

If Chrome AI APIs are not available, tests use mocked versions via the `mockChromeAIAPIs()` helper.

## Writing Tests

### Basic Test Structure

```typescript
import { test, expect } from '@playwright/test'
import { navigateTo, waitForPageLoad } from './utils/helpers'

test.describe('Feature Name', () => {
  test('should do something', async ({ page }) => {
    await navigateTo(page, '/')

    // Test logic here
    await expect(page.locator('selector')).toBeVisible()
  })
})
```

### Available Helpers

See `e2e/utils/helpers.ts` for available helper functions:

- **Navigation**: `navigateTo()`, `clickNavLink()`
- **Chrome AI**: `checkChromeAIAvailability()`, `mockChromeAIAPIs()`
- **Content Extraction**: `extractContentFromURL()`, `waitForExtraction()`
- **File Upload**: `uploadFile()`
- **Assertions**: `verifySuccessMessage()`, `verifyErrorMessage()`
- **Accessibility**: `verifyBasicAccessibility()`
- **Visual Testing**: `takeSnapshot()`
- **Mobile**: `toggleMobileMenu()`

### Test Data

Test data is centralized in `e2e/fixtures/test-data.ts`:

```typescript
import { testContent, testURLs } from './fixtures/test-data'

// Use in tests
await page.fill('input', testURLs.validArticle)
```

## Best Practices

1. **Use Helper Functions**: Prefer helpers over direct Playwright APIs for common patterns
2. **Accessibility First**: Always check accessibility (`verifyBasicAccessibility()`)
3. **Meaningful Selectors**: Use semantic HTML, ARIA labels, and test IDs over fragile class selectors
4. **Wait for Network Idle**: Use `waitForPageLoad()` after navigation
5. **Isolate Tests**: Each test should be independent (no shared state)
6. **Visual Regression**: Use `takeSnapshot()` for critical UI
7. **Mock When Needed**: Use `mockChromeAIAPIs()` when APIs unavailable

## CI/CD

Tests run automatically in CI with:
- 2 retries for flaky test mitigation
- Single worker (sequential execution)
- Verbose reporter
- Screenshots and videos on failure

## Troubleshooting

### Tests Fail Locally But Pass in CI
- Check browser versions: `npx playwright install chromium`
- Verify dev server is running on correct port
- Check for timing issues (add appropriate waits)

### Chrome AI APIs Not Available
- Tests automatically fall back to mocks
- Verify mock implementations in `helpers.ts`
- Check console for Chrome AI availability warnings

### Flaky Tests
- Use `waitForPageLoad()` and `waitForSelector()` appropriately
- Avoid fixed timeouts (`page.waitForTimeout()`)
- Check for race conditions in async operations
- Use built-in `expect()` with auto-retry

## Future Additions

Planned test coverage (see `playwright.config.ts` for status):
- ✅ Smoke tests (basic app functionality)
- ⏳ User journey tests (content extraction, simplification)
- ⏳ Visual regression tests (component snapshots)
- ⏳ Chrome AI API integration tests
- ⏳ Performance tests (large documents, memory usage)
