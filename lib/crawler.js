const { pipeline } = require('stream/promises');
const { getBaseDomain, normalizeUrl } = require('./url-utils');
const { UrlQueue } = require('./url-queue');
const { PageFetcher } = require('./page-fetcher');
const { MarkdownTransform } = require('./markdown-transform');
const { MarkdownWriter } = require('./markdown-writer');

/**
 * Main crawling function - sets up streaming pipeline
 * @param {string} startUrl - Starting URL to crawl from
 * @param {NodeJS.WritableStream} writeStream - Write stream to write markdown to
 * @param {Object} [options] - Options object
 * @param {Array<string>} [options.ignoreSelectors] - CSS selectors to ignore/remove from HTML
 * @param {Array<{attr: string, value: string}>} [options.filterAttributes] - Attribute filters (remove elements with attribute but wrong value)
 * @param {Array<string>} [options.ignorePaths] - URL paths to ignore during crawling
 * @returns {Promise<Object>} Object with pageCount, allUrls, and visitedUrls
 */
async function crawlWebsite(startUrl, writeStream, options) {
  const { ignoreSelectors = [], filterAttributes = [], ignorePaths = [] } = options || {};
  const baseDomain = getBaseDomain(startUrl);
  if (!baseDomain) {
    throw new Error('Invalid URL provided');
  }

  console.log(`Starting crawl from: ${startUrl}`);
  console.log(`Base domain: ${baseDomain}`);
  if (ignoreSelectors.length > 0) {
    console.log(`Ignoring selectors: ${ignoreSelectors.join(', ')}`);
  }
  if (filterAttributes.length > 0) {
    const filters = filterAttributes.map(f => `${f.attr}=${f.value}`).join(', ');
    console.log(`Filtering by attributes: ${filters}`);
  }
  if (ignorePaths.length > 0) {
    console.log(`Ignoring paths: ${ignorePaths.join(', ')}`);
  }
  console.log();

  // Create URL queue
  const urlQueue = new UrlQueue(startUrl, baseDomain, { ignorePaths });

  // Write header to file
  writeStream.write('# Website Content\n\n');
  writeStream.write('*Generated from website crawl*\n\n');
  writeStream.write('---\n\n');

  // Create transform streams
  const pageFetcher = new PageFetcher(baseDomain, urlQueue);
  const markdownTransform = new MarkdownTransform({ ignoreSelectors, filterAttributes });
  const markdownWriter = new MarkdownWriter(baseDomain, writeStream);

  // Set up the pipeline: urlQueue -> pageFetcher -> markdownTransform -> markdownWriter
  // Pipeline: normalized URL -> fetch HTML -> convert to markdown -> write to file
  try {
    await pipeline(
      urlQueue,
      pageFetcher,
      markdownTransform,
      markdownWriter
    );
  } catch (error) {
    // Pipeline handles errors, but we might want to log them
    if (error.code !== 'ERR_STREAM_PREMATURE_CLOSE') {
      console.error('Pipeline error:', error.message);
    }
  }

  // Get final counts
  const allUrls = urlQueue.getAllUrls();
  const visitedUrls = urlQueue.getVisitedUrls();
  const pageCount = markdownWriter.getPageCount();

  return {
    pageCount,
    allUrls,
    visitedUrls
  };
}

module.exports = {
  crawlWebsite
};
