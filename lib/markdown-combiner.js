const { normalizeUrl } = require('./url-utils');

/**
 * Write markdown header to stream
 * @param {NodeJS.WritableStream} stream - Write stream
 * @param {number} totalPages - Total number of pages (optional, can be updated later)
 */
function writeHeader(stream, totalPages = 0) {
  stream.write('# Website Content\n\n');
  stream.write(`*Generated from ${totalPages} page(s)*\n\n`);
  stream.write('---\n\n');
}

/**
 * Write a single page to stream
 * @param {NodeJS.WritableStream} stream - Write stream
 * @param {Object} page - Page object with url, title, and markdown
 */
function writePage(stream, page) {
  stream.write(`## ${page.title}\n\n`);
  stream.write(`*Source: [${page.url}](${page.url})*\n\n`);
  stream.write(page.markdown);
  stream.write('\n\n---\n\n');
}

/**
 * Update the page count in the header (if needed)
 * This is a helper for streaming - in practice, we write the header first
 * and update the count at the end if needed
 */
function updatePageCount(stream, count) {
  // Note: This would require rewriting the file, so we'll just write the count
  // in the header initially and accept it might be approximate
}

module.exports = {
  writeHeader,
  writePage,
  updatePageCount
};
