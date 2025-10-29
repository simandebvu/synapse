/**
 * HTML fixtures for testing content extraction and parsing
 */

export const articleWithImages = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Article with Images</title>
  <meta name="author" content="Jane Smith">
  <meta name="description" content="An article with various images for testing">
</head>
<body>
  <header>
    <nav><a href="/">Home</a></nav>
  </header>
  <main>
    <article>
      <h1>Article with Multiple Images</h1>
      <p class="byline">By Jane Smith</p>
      <time datetime="2024-02-10">February 10, 2024</time>

      <p>This article contains multiple images to test image extraction functionality. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.</p>

      <img src="https://example.com/large-hero.jpg" width="1200" height="800" alt="Large hero image">

      <p>Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.</p>

      <img src="https://example.com/medium-image.jpg" width="600" height="400" alt="Medium content image">

      <!-- Tracking pixel - should be filtered out -->
      <img src="https://example.com/pixel.gif" width="1" height="1" alt="">

      <!-- Small icon - should be filtered out -->
      <img src="https://example.com/icon.png" width="50" height="50" alt="Small icon">

      <p>More content to ensure we have enough words for reading time calculation.</p>
    </article>
  </main>
  <footer>
    <p>Footer content</p>
  </footer>
</body>
</html>
`

export const articleWithMetadata = `
<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
  <meta charset="UTF-8">
  <title>Article with Rich Metadata</title>
  <meta name="author" content="Dr. John Doe">
  <meta name="description" content="Comprehensive article with all metadata">
  <meta property="og:site_name" content="Tech Blog">
  <meta property="article:published_time" content="2024-01-15T10:00:00Z">
  <meta property="article:modified_time" content="2024-01-20T15:30:00Z">
  <meta property="og:image" content="https://example.com/og-image.jpg">
</head>
<body>
  <article>
    <header>
      <h1>Complete Article with Metadata</h1>
      <p class="byline">By Dr. John Doe</p>
      <p class="excerpt">This is a comprehensive article excerpt that should be extracted.</p>
      <time datetime="2024-01-15">January 15, 2024</time>
    </header>

    <section>
      <p>Article content here with sufficient length to calculate reading time properly. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>

      <p>Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium.</p>

      <p>Totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo. Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt.</p>
    </section>
  </article>
</body>
</html>
`

export const malformedHTML = `
<html>
<head>
  <title>Malformed HTML with XSS</title>
</head>
<body>
  <article>
    <h1>Potentially Dangerous Content</h1>
    <script>alert("XSS attack")</script>
    <p onclick="maliciousFunction()">Content with inline script handlers</p>
    <img src="x" onerror="alert('XSS')">
    <a href="javascript:void(0)">Dangerous link</a>

    <p>This content should be sanitized properly by DOMPurify to remove all dangerous elements and attributes.</p>
  </article>
</body>
</html>
`

export const nonArticleHTML = `
<!DOCTYPE html>
<html>
<head>
  <title>Non-Article Page</title>
</head>
<body>
  <div class="header">
    <nav>
      <a href="/">Home</a>
      <a href="/about">About</a>
      <a href="/contact">Contact</a>
    </nav>
  </div>

  <div class="sidebar">
    <h3>Sidebar</h3>
    <ul>
      <li>Link 1</li>
      <li>Link 2</li>
      <li>Link 3</li>
    </ul>
  </div>

  <div class="ads">
    <p>Advertisement content</p>
  </div>

  <div class="footer">
    <p>Copyright 2024</p>
  </div>
</body>
</html>
`

export const minimalArticle = `
<!DOCTYPE html>
<html>
<head>
  <title>Minimal Article</title>
</head>
<body>
  <article>
    <h1>Short Article</h1>
    <p>This is a very short article with minimal content for testing edge cases.</p>
  </article>
</body>
</html>
`

export const articleWith200Words = `
<!DOCTYPE html>
<html>
<head>
  <title>Article with Exactly 200 Words</title>
</head>
<body>
  <article>
    <h1>Reading Time Test Article</h1>
    <p>${'word '.repeat(200).trim()}</p>
  </article>
</body>
</html>
`

export const articleWith400Words = `
<!DOCTYPE html>
<html>
<head>
  <title>Article with 400 Words</title>
</head>
<body>
  <article>
    <h1>Longer Reading Time Test</h1>
    <p>${'word '.repeat(400).trim()}</p>
  </article>
</body>
</html>
`

export const articleWithComplexStructure = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Complex Structured Article</title>
</head>
<body>
  <article>
    <header>
      <h1>Complex Article Structure</h1>
      <p class="subtitle">Testing hierarchical content extraction</p>
    </header>

    <section>
      <h2>Section 1: Introduction</h2>
      <p>This article has a complex structure with multiple sections, headings, and nested elements. It tests the parser's ability to extract content from hierarchical HTML.</p>
    </section>

    <section>
      <h2>Section 2: Main Content</h2>
      <p>Main content paragraph with <strong>bold text</strong> and <em>italic text</em> for testing inline formatting preservation.</p>

      <ul>
        <li>List item one</li>
        <li>List item two</li>
        <li>List item three</li>
      </ul>

      <blockquote>
        <p>This is a quoted section that should be preserved in the output.</p>
      </blockquote>
    </section>

    <section>
      <h2>Section 3: Conclusion</h2>
      <p>Conclusion paragraph wrapping up the article content.</p>
    </section>
  </article>
</body>
</html>
`

export const articleWithNoImages = `
<!DOCTYPE html>
<html>
<head>
  <title>Article Without Images</title>
</head>
<body>
  <article>
    <h1>Text-Only Article</h1>
    <p>This article contains only text content and no images, testing the parser's handling of image-free content.</p>
    <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
  </article>
</body>
</html>
`

export const htmlWithInvalidImageDimensions = `
<!DOCTYPE html>
<html>
<head>
  <title>Invalid Image Dimensions</title>
</head>
<body>
  <article>
    <h1>Testing Image Dimension Handling</h1>
    <p>Article content here.</p>

    <!-- Images without dimensions -->
    <img src="https://example.com/no-dimensions.jpg" alt="No dimensions">

    <!-- Images with invalid dimensions -->
    <img src="https://example.com/invalid.jpg" width="abc" height="xyz" alt="Invalid dimensions">

    <!-- Large valid image -->
    <img src="https://example.com/valid-large.jpg" width="800" height="600" alt="Valid large image">
  </article>
</body>
</html>
`

export const emptyBodyArticle = `
<!DOCTYPE html>
<html>
<head>
  <title>Empty Body</title>
</head>
<body>
  <article>
    <!-- Empty article tag -->
  </article>
</body>
</html>
`

export const articleWithSpecialCharacters = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Special Characters Test</title>
</head>
<body>
  <article>
    <h1>Article with Special Characters</h1>
    <p>Testing special characters: &amp; &lt; &gt; &quot; &#39;</p>
    <p>Unicode characters: café, naïve, 日本語, 中文, Русский</p>
    <p>Emoji test: 🚀 🎉 💻 📱</p>
  </article>
</body>
</html>
`
