/**
 * Test data factories for creating mock data
 */

export const mockFile = {
  text: (overrides?: Partial<File>): File => {
    const file = new File(['Sample text content'], 'test.txt', {
      type: 'text/plain',
      ...overrides,
    })
    return file
  },

  pdf: (overrides?: Partial<File>): File => {
    const file = new File(['%PDF-1.4 mock content'], 'test.pdf', {
      type: 'application/pdf',
      ...overrides,
    })
    return file
  },

  docx: (overrides?: Partial<File>): File => {
    const file = new File(['mock docx content'], 'test.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ...overrides,
    })
    return file
  },

  image: (overrides?: Partial<File>): File => {
    const file = new File(['mock image data'], 'test.png', {
      type: 'image/png',
      ...overrides,
    })
    return file
  },
}

export const mockProcessedContent = {
  simple: () => ({
    text: 'This is sample processed content.',
    metadata: {
      title: 'Test Document',
      author: 'Test Author',
      wordCount: 5,
      processingTime: 100,
    },
  }),

  withChunks: () => ({
    text: 'This is a longer text that should be chunked into multiple parts for processing.',
    chunks: [
      'This is a longer text',
      'that should be chunked',
      'into multiple parts for processing.',
    ],
    metadata: {
      title: 'Test Document',
      chunkCount: 3,
      wordCount: 15,
    },
  }),
}

export const mockURL = {
  valid: 'https://example.com/article',
  withContent: 'https://example.com/article-with-text',
  invalid: 'not-a-valid-url',
  unreachable: 'https://unreachable-domain-test.com',
}

export const mockHistoryItem = () => ({
  id: crypto.randomUUID(),
  content: 'Sample processed content',
  source: 'text input',
  processedAt: new Date().toISOString(),
  metadata: {
    wordCount: 3,
    processingTime: 50,
  },
})

export const mockError = {
  fileSize: () => new Error('File size exceeds maximum limit'),
  fileType: () => new Error('Unsupported file type'),
  network: () => new Error('Network request failed'),
  chromeAI: () => new Error('Chrome AI API not available'),
  parsing: () => new Error('Failed to parse content'),
}
