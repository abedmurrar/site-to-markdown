const fetch = require('node-fetch');
const cheerio = require('cheerio');
const TurndownService = require('turndown');
const { extractLinks } = require('./link-extractor');

// Initialize Turndown service for HTML to Markdown conversion
const turndownService = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced'
});

/**
 * Fetch HTML content from a URL (for discovery phase)
 * @param {string} url - URL to fetch
 * @returns {Promise<Set<string>|null>} Set of extracted links or null on error
 */
async function fetchForDiscovery(url) {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    if (!response.ok) {
      console.error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
      return null;
    }
    
    const html = await response.text();
    const links = extractLinks(html, url);
    
    return links;
  } catch (error) {
    console.error(`Error fetching ${url}:`, error.message);
    return null;
  }
}

/**
 * Fetch and convert a page to markdown (for conversion phase)
 * @param {string} url - URL to fetch and convert
 * @returns {Promise<Object|null>} Object with url, title, and markdown, or null on error
 */
async function fetchAndConvert(url) {
  try {
    console.log(`Converting: ${url}`);
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    if (!response.ok) {
      console.error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
      return null;
    }
    
    const html = await response.text();
    const $ = cheerio.load(html);
    
    // Get page title
    const title = $('title').first().text() || url;
    
    // Remove script and style tags before conversion
    $('script, style').remove();
    
    // Convert HTML to markdown
    const markdown = turndownService.turndown($.html());
    
    return {
      url,
      title,
      markdown
    };
  } catch (error) {
    console.error(`Error fetching ${url}:`, error.message);
    return null;
  }
}

module.exports = {
  fetchForDiscovery,
  fetchAndConvert
};
