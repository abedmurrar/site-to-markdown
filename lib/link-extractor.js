const cheerio = require('cheerio');
const { normalizeUrl, isSameDomain } = require('./url-utils');

/**
 * Extract all links from HTML content
 * Returns a Set of normalized URLs (hash fragments stripped, trailing slashes normalized)
 * @param {string} html - HTML content to extract links from
 * @param {string} baseUrl - Base URL for resolving relative URLs
 * @returns {Set<string>} Set of normalized URLs
 */
function extractLinks(html, baseUrl) {
  const $ = cheerio.load(html);
  const links = new Set();
  
  $('a[href]').each((i, elem) => {
    const href = $(elem).attr('href');
    if (href) {
      // Normalize URL (strips hash fragments, normalizes trailing slashes, etc.)
      const normalizedUrl = normalizeUrl(href, baseUrl);
      if (normalizedUrl && isSameDomain(normalizedUrl, baseUrl)) {
        // Double-check: normalize again to ensure consistency
        const doubleNormalized = normalizeUrl(normalizedUrl, baseUrl);
        if (doubleNormalized) {
          links.add(doubleNormalized);
        }
      }
    }
  });
  
  return links;
}

module.exports = {
  extractLinks
};
