const { normalizeUrl } = require('./url-utils');

/**
 * Combine all markdown pages into one file
 * @param {Array} pages - Array of page objects with url, title, and markdown
 * @param {string} baseDomain - Base domain for URL normalization
 * @returns {string} Combined markdown content
 */
function combineMarkdown(pages, baseDomain) {
  // Deduplicate pages by URL (normalize URLs before comparing)
  const seenUrls = new Set();
  const uniquePages = [];
  
  for (const page of pages) {
    const normalizedUrl = normalizeUrl(page.url, baseDomain);
    if (normalizedUrl && !seenUrls.has(normalizedUrl)) {
      seenUrls.add(normalizedUrl);
      uniquePages.push(page);
    }
  }
  
  let combined = '# Website Content\n\n';
  combined += `*Generated from ${uniquePages.length} unique page(s)*\n\n`;
  combined += '---\n\n';
  
  uniquePages.forEach((page, index) => {
    combined += `## ${page.title}\n\n`;
    combined += `*Source: [${page.url}](${page.url})*\n\n`;
    combined += page.markdown;
    combined += '\n\n---\n\n';
  });
  
  return combined;
}

module.exports = {
  combineMarkdown
};
