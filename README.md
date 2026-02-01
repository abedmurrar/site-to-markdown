# Site to Markdown

A command-line tool that crawls an entire website and converts all of its pages into a single, well-formatted Markdown file. Perfect for archiving websites, creating documentation, or converting web content for offline reading.

## What is it?

Site to Markdown is a Node.js CLI tool that:
- **Crawls websites** - Automatically discovers and visits all pages on a website
- **Converts HTML to Markdown** - Transforms web content into clean, readable Markdown format
- **Preserves structure** - Maintains page titles, headings, and content hierarchy
- **Tracks visited pages** - Prevents duplicate processing and infinite loops
- **Same-domain only** - Only crawls pages within the same domain for focused results

## Features

- ✅ Automatic web crawling with link discovery
- ✅ HTML to Markdown conversion using Turndown
- ✅ Page title extraction and preservation
- ✅ Visited URL tracking to avoid duplicates
- ✅ Same-domain filtering for focused crawling
- ✅ Respectful crawling with delays between requests
- ✅ Single output file combining all pages
- ✅ Source URL attribution for each page

## Requirements

- Node.js (v12 or higher)
- npm (comes with Node.js)

## Installation

1. Clone or download this repository
2. Install dependencies:

```bash
npm install
```

## Usage

### Basic Usage

```bash
node index.js <url> [output-file]
```

### Examples

Convert a website to markdown with default output filename (`output.md`):

```bash
node index.js https://example.com
```

Convert a website and specify a custom output filename:

```bash
node index.js https://example.com my-website.md
```

Convert a specific page and all linked pages on the same domain:

```bash
node index.js https://docs.example.com/tutorials documentation.md
```

## How It Works

1. **Initialization**: The tool starts with the URL you provide
2. **Crawling**: It fetches the page, extracts all links, and adds same-domain links to a queue
3. **Conversion**: Each page is converted from HTML to Markdown using Turndown
4. **Tracking**: Visited URLs are tracked to prevent duplicate processing
5. **Iteration**: The process continues until all discoverable pages are processed
6. **Output**: All pages are combined into a single Markdown file with:
   - Page titles as headings
   - Source URLs for reference
   - Separators between pages
   - Clean, readable Markdown formatting

## Output Format

The generated Markdown file includes:

- A header with the total number of pages converted
- Each page's title as a level 2 heading (`##`)
- The source URL as a link below each title
- The converted Markdown content
- Horizontal rules (`---`) separating each page

Example structure:

```markdown
# Website Content

*Generated from 5 page(s)*

---

## Page Title 1

*Source: [https://example.com/page1](https://example.com/page1)*

[Page content in markdown...]

---

## Page Title 2

*Source: [https://example.com/page2](https://example.com/page2)*

[Page content in markdown...]

---
```

## Limitations

- Only crawls pages on the same domain as the starting URL
- May not handle JavaScript-rendered content (static HTML only)
- Respects robots.txt only if the server enforces it
- Some complex HTML structures may not convert perfectly
- Large websites may take a long time to process

## Dependencies

- **cheerio**: Fast, flexible HTML parsing and manipulation
- **node-fetch**: HTTP client for fetching web pages
- **turndown**: HTML to Markdown converter

## License

ISC

## Contributing

Feel free to submit issues or pull requests if you'd like to improve this tool!
