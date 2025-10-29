/**
 * Test data for E2E tests
 */

export const testURLs = {
  // Valid URLs for testing
  validArticle: 'https://example.com/article',
  validBlog: 'https://blog.example.com/post',

  // Invalid URLs
  invalidURL: 'not-a-url',
  malformedURL: 'htp://example',
}

export const testContent = {
  // Sample article content
  article: {
    title: 'Test Article Title',
    author: 'John Doe',
    date: '2024-01-15',
    content: `
      This is a test article with multiple paragraphs.
      It contains enough text to test content extraction and processing.

      The article discusses various topics and has proper formatting.
      It includes multiple sentences to test word counting and simplification.
    `,
  },

  // Sample text for processing
  complexText: `
    The implementation of advanced algorithms necessitates the utilization
    of sophisticated computational methodologies. Furthermore, the optimization
    of performance metrics requires extensive analysis and consideration.
  `,

  simpleText: `
    Using advanced algorithms needs smart computer methods.
    Also, making performance better needs careful study.
  `,

  // Text for translation testing
  translationText: {
    english: 'Hello, how are you today?',
    spanish: 'Hola, ¿cómo estás hoy?',
    french: 'Bonjour, comment allez-vous aujourd\'hui?',
  },

  // Large text for performance testing
  largeDocument: Array(100)
    .fill(
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. ' +
      'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. '
    )
    .join('\n'),
}

export const testFiles = {
  // Test file paths (these would be created in test setup)
  pdf: 'test-fixtures/sample.pdf',
  docx: 'test-fixtures/sample.docx',
  txt: 'test-fixtures/sample.txt',
}

export const userPreferences = {
  default: {
    readingLevel: 'standard',
    format: 'default',
    theme: 'light',
  },

  accessibility: {
    readingLevel: 'simplified',
    format: 'large-text',
    theme: 'high-contrast',
  },
}

export const chromeAIResponses = {
  // Mock responses for Chrome AI APIs
  rewriteResponse: 'This text has been rewritten for clarity.',
  translateResponse: 'Este texto ha sido traducido.',
  summarizeResponse: 'Summary: Main points of the content.',
}
