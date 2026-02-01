const { Writable } = require('stream');
const { normalizeUrl } = require('./url-utils');

/**
 * Markdown Writer Stream
 * Writes markdown pages to file stream, handles deduplication
 */
class MarkdownWriter extends Writable {
  constructor(baseDomain, writeStream, options = {}) {
    super({ objectMode: true, ...options });
    this.baseDomain = baseDomain;
    this.writeStream = writeStream;
    this.seenUrls = new Set();
    this.pageCount = 0;
    this.headerWritten = false;
  }

  _write(pageData, encoding, callback) {
    try {
      // Normalize URL for deduplication
      const normalizedUrl = normalizeUrl(pageData.url, this.baseDomain);
      
      if (!normalizedUrl || this.seenUrls.has(normalizedUrl)) {
        return callback();
      }

      this.seenUrls.add(normalizedUrl);
      this.pageCount++;

      // Write page content to file stream
      this.writeStream.write(`## ${pageData.title}\n\n`);
      this.writeStream.write(`*Source: [${pageData.url}](${pageData.url})*\n\n`);
      this.writeStream.write(pageData.markdown);
      this.writeStream.write('\n\n---\n\n');

      callback();
    } catch (error) {
      console.error(`Error writing ${pageData.url}:`, error.message);
      callback();
    }
  }

  getPageCount() {
    return this.pageCount;
  }

  getSeenUrls() {
    return this.seenUrls;
  }
}

module.exports = {
  MarkdownWriter
};
