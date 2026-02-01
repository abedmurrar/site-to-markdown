const { Transform } = require('stream');
const fetch = require('node-fetch');
const cheerio = require('cheerio');
const { extractLinks } = require('./link-extractor');

/**
 * Page Fetcher Transform Stream
 * Fetches HTML from URLs and extracts links, emits page data
 */
class PageFetcher extends Transform {
  constructor(baseDomain, urlQueue, options = {}) {
    super({ objectMode: true, ...options });
    this.baseDomain = baseDomain;
    this.urlQueue = urlQueue;
    this.delay = 300; // Delay between requests
    this.lastRequestTime = 0;
  }

  async _transform(url, encoding, callback) {
    try {
      // Rate limiting - ensure delay between requests
      const now = Date.now();
      const timeSinceLastRequest = now - this.lastRequestTime;
      if (timeSinceLastRequest < this.delay) {
        await new Promise(resolve => setTimeout(resolve, this.delay - timeSinceLastRequest));
      }
      this.lastRequestTime = Date.now();

      console.log(`Fetching: ${url}`);

      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      if (!response.ok) {
        console.error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
        return callback();
      }

      const html = await response.text();
      const $ = cheerio.load(html);

      // Extract links and add to queue
      const links = extractLinks(html, url);
      if (links && links.size > 0) {
        this.urlQueue.addUrls(links);
      }

      // Get page title
      const title = $('title').first().text() || url;

      // Emit page data
      this.push({
        url,
        title,
        html: $.html()
      });

      callback();
    } catch (error) {
      console.error(`Error fetching ${url}:`, error.message);
      callback();
    }
  }
}

module.exports = {
  PageFetcher
};
