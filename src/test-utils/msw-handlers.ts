import { http, HttpResponse } from 'msw'

/**
 * Mock HTML fixtures for content extraction testing
 */

export const mockArticleHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
  <title>Test Article Title</title>
  <meta name="author" content="John Doe">
  <meta name="description" content="This is a test article excerpt for testing content extraction functionality.">
  <meta property="og:site_name" content="Test Site">
  <meta property="article:published_time" content="2024-01-15T10:00:00Z">
  <meta property="article:modified_time" content="2024-01-20T15:30:00Z">
</head>
<body>
  <header>
    <nav>Navigation links</nav>
  </header>
  <main>
    <article>
      <h1>Test Article Title</h1>
      <p class="byline">By John Doe</p>
      <time datetime="2024-01-15">January 15, 2024</time>
      <p>This is the article content with enough words to test reading time calculation properly. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
      <p>Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.</p>
      <img src="https://example.com/large-image.jpg" alt="Test Image" width="800" height="600">
      <p>Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium.</p>
      <img src="https://example.com/tiny-pixel.gif" alt="Tracking pixel" width="1" height="1">
    </article>
  </main>
  <footer>Footer content</footer>
</body>
</html>
`

export const mockInvalidHTML = `
<html>
<head><title>Not an Article</title></head>
<body>
  <div class="navigation">Navigation only</div>
  <div class="sidebar">Sidebar content</div>
  <div class="ads">Advertisement</div>
</body>
</html>
`

export const mockEmptyHTML = `
<html>
<head><title>Empty Page</title></head>
<body></body>
</html>
`

export const mockMalformedHTML = `
<html>
<head><title>Malformed HTML</title></head>
<body>
  <script>alert("XSS attempt")</script>
  <p onclick="malicious()">Content with inline script</p>
  <img src="x" onerror="alert('XSS')">
</body>
</html>
`

export const mockLargeArticleHTML = `
<!DOCTYPE html>
<html>
<head><title>Large Article</title></head>
<body>
  <article>
    <h1>Large Article for Reading Time</h1>
    <p>${'word '.repeat(1000)}</p>
  </article>
</body>
</html>
`

/**
 * MSW request handlers for content extraction testing
 */
export const contentExtractionHandlers = [
  // Success case - valid article
  http.get('https://example.com/article', () => {
    return HttpResponse.text(mockArticleHTML, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  }),

  // Success case - large article
  http.get('https://example.com/large-article', () => {
    return HttpResponse.text(mockLargeArticleHTML, {
      status: 200,
      headers: { 'Content-Type': 'text/html' },
    })
  }),

  // 404 Not Found
  http.get('https://example.com/not-found', () => {
    return HttpResponse.json(
      { error: 'Not Found' },
      { status: 404 }
    )
  }),

  // 403 Forbidden
  http.get('https://example.com/forbidden', () => {
    return HttpResponse.json(
      { error: 'Forbidden - Access Denied' },
      { status: 403 }
    )
  }),

  // 500 Server Error
  http.get('https://example.com/server-error', () => {
    return HttpResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    )
  }),

  // 503 Service Unavailable
  http.get('https://example.com/unavailable', () => {
    return HttpResponse.json(
      { error: 'Service Temporarily Unavailable' },
      { status: 503 }
    )
  }),

  // Non-HTML content (JSON)
  http.get('https://example.com/json-data', () => {
    return HttpResponse.json(
      { data: 'test', type: 'json' },
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }),

  // Non-HTML content (Image)
  http.get('https://example.com/image.jpg', () => {
    return new HttpResponse(new Uint8Array([0xff, 0xd8, 0xff]), {
      status: 200,
      headers: { 'Content-Type': 'image/jpeg' },
    })
  }),

  // Empty response
  http.get('https://example.com/empty', () => {
    return HttpResponse.text('', {
      status: 200,
      headers: { 'Content-Type': 'text/html' },
    })
  }),

  // Timeout simulation - very slow response
  http.get('https://example.com/slow', async () => {
    await new Promise(resolve => setTimeout(resolve, 15000))
    return HttpResponse.text(mockArticleHTML, {
      status: 200,
      headers: { 'Content-Type': 'text/html' },
    })
  }),

  // Malformed/invalid article HTML
  http.get('https://example.com/invalid-article', () => {
    return HttpResponse.text(mockInvalidHTML, {
      status: 200,
      headers: { 'Content-Type': 'text/html' },
    })
  }),

  // Malformed HTML with potential XSS
  http.get('https://example.com/malformed', () => {
    return HttpResponse.text(mockMalformedHTML, {
      status: 200,
      headers: { 'Content-Type': 'text/html' },
    })
  }),

  // Empty HTML (no content)
  http.get('https://example.com/empty-html', () => {
    return HttpResponse.text(mockEmptyHTML, {
      status: 200,
      headers: { 'Content-Type': 'text/html' },
    })
  }),

  // Redirect
  http.get('https://example.com/redirect', () => {
    return HttpResponse.text('', {
      status: 301,
      headers: { Location: 'https://example.com/article' },
    })
  }),
]

/**
 * Additional handlers for specific test scenarios
 */
export const additionalHandlers = [
  // Custom timeout handler for specific tests
  http.get('https://slow.example.com/*', async () => {
    await new Promise(resolve => setTimeout(resolve, 10000))
    return HttpResponse.text(mockArticleHTML)
  }),

  // Handler for testing abort signal
  http.get('https://abortable.example.com/*', async ({ request }) => {
    // Simulate long operation that can be aborted
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(resolve, 5000)
      request.signal.addEventListener('abort', () => {
        clearTimeout(timeout)
        reject(new Error('Aborted'))
      })
    })
    return HttpResponse.text(mockArticleHTML)
  }),
]

/**
 * All handlers combined
 */
export const allHandlers = [...contentExtractionHandlers, ...additionalHandlers]
