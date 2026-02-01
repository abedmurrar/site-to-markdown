const { Transform } = require('stream');
const cheerio = require('cheerio');
const TurndownService = require('turndown');

// Initialize Turndown service for HTML to Markdown conversion
const turndownService = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced'
});

/**
 * Markdown Transform Stream
 * Converts HTML to Markdown format
 */
class MarkdownTransform extends Transform {
  constructor(options = {}) {
    super({ objectMode: true, ...options });
    this.pageCount = 0;
    this.ignoreSelectors = options.ignoreSelectors || [];
    this.filterAttributes = options.filterAttributes || [];
  }

  /**
   * Clean up markdown by trimming link text
   * Fixes links like [\n\ntext\n\n](url) to [text](url)
   * @param {string} markdown - Raw markdown content
   * @returns {string} Cleaned markdown
   */
  _cleanMarkdown(markdown) {
    // Fix link text with newlines/whitespace: [\n\ntext\n\n](url) -> [text](url)
    // Match [ followed by any characters (including newlines) until ], then (url)
    return markdown.replace(/\[([^\]]*)\]\(([^)]+)\)/g, (match, text, url) => {
      // Trim the text content and collapse multiple whitespace/newlines into single space
      const trimmedText = text.replace(/\s+/g, ' ').trim();
      return `[${trimmedText}](${url})`;
    });
  }

  _transform(pageData, encoding, callback) {
    try {
      const $ = cheerio.load(pageData.html);

      // Remove script and style tags before conversion
      $('script, style').remove();

      // Remove elements matching ignore selectors
      if (this.ignoreSelectors.length > 0) {
        const selector = this.ignoreSelectors.join(', ');
        $(selector).remove();
      }

      // Apply attribute filters
      // Only remove elements that HAVE the attribute but value doesn't match
      // Elements without the attribute are kept
      if (this.filterAttributes.length > 0) {
        this.filterAttributes.forEach(({ attr, value }) => {
          // Find all elements that have this attribute
          $(`[${attr}]`).each((i, elem) => {
            const $elem = $(elem);
            const attrValue = $elem.attr(attr);
            // If attribute exists but value doesn't match, remove the element
            if (attrValue !== value) {
              $elem.remove();
            }
          });
        });
      }

      // Convert HTML to markdown
      let markdown = turndownService.turndown($.html());

      // Clean up markdown (trim link text, etc.)
      markdown = this._cleanMarkdown(markdown);

      this.pageCount++;
      console.log(`✓ [${this.pageCount}] ${pageData.title}`);

      // Emit markdown data
      this.push({
        url: pageData.url,
        title: pageData.title,
        markdown
      });

      callback();
    } catch (error) {
      console.error(`Error converting ${pageData.url}:`, error.message);
      callback();
    }
  }

  getPageCount() {
    return this.pageCount;
  }
}

module.exports = {
  MarkdownTransform
};
