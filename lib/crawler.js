const { getBaseDomain, normalizeUrl } = require('./url-utils');
const { fetchForDiscovery, fetchAndConvert } = require('./converter');

/**
 * Phase 1: Discover all URLs on the website
 * @param {string} startUrl - Starting URL to crawl from
 * @param {string} baseDomain - Base domain to stay within
 * @returns {Promise<Set<string>>} Set of all discovered URLs
 */
async function discoverUrls(startUrl, baseDomain) {
  console.log('Phase 1: Discovering all URLs...\n');
  
  const discoveredUrls = new Set();
  const visitedUrls = new Set();
  const discoveryQueue = [];
  
  // Normalize start URL (strips hash fragments)
  const normalizedStartUrl = normalizeUrl(startUrl, baseDomain);
  if (!normalizedStartUrl) {
    console.error('Failed to normalize start URL');
    return new Set();
  }
  
  discoveredUrls.add(normalizedStartUrl);
  discoveryQueue.push(normalizedStartUrl);
  
  // Process discovery queue
  while (discoveryQueue.length > 0) {
    const currentUrl = discoveryQueue.shift();
    
    // Normalize URL from queue (ensures hash fragments are stripped)
    const normalizedCurrentUrl = normalizeUrl(currentUrl, baseDomain);
    if (!normalizedCurrentUrl) {
      continue;
    }
    
    // Skip if already visited during discovery
    if (visitedUrls.has(normalizedCurrentUrl)) {
      continue;
    }
    
    // Mark as visited
    visitedUrls.add(normalizedCurrentUrl);
    console.log(`Discovering: ${normalizedCurrentUrl}`);
    
    // Fetch and extract links
    const links = await fetchForDiscovery(normalizedCurrentUrl);
    
    if (links) {
      // Add discovered links to the set and queue
      let newLinksCount = 0;
      for (const link of links) {
        // Normalize one more time before adding to ensure consistency
        // (links should already be normalized, but this is a safety check)
        const finalNormalized = normalizeUrl(link, baseDomain);
        if (!finalNormalized) continue;
        
        // Check if we've already discovered or visited this URL
        if (!discoveredUrls.has(finalNormalized) && !visitedUrls.has(finalNormalized)) {
          discoveredUrls.add(finalNormalized);
          discoveryQueue.push(finalNormalized);
          newLinksCount++;
        }
      }
      
      if (newLinksCount > 0) {
        console.log(`  → Found ${newLinksCount} new link(s)\n`);
      } else {
        console.log(`  → No new links found\n`);
      }
    }
    
    // Small delay to be respectful
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  
  return discoveredUrls;
}

/**
 * Phase 2: Convert all discovered URLs to markdown
 * @param {Set<string>} urls - Set of URLs to convert
 * @param {string} baseDomain - Base domain for normalization
 * @returns {Promise<Array>} Array of page objects with url, title, and markdown
 */
async function convertUrlsToMarkdown(urls, baseDomain) {
  console.log(`\nPhase 2: Converting ${urls.size} page(s) to markdown...\n`);
  
  const markdownPages = [];
  
  // Normalize all URLs one final time and deduplicate
  const normalizedUrlsSet = new Set();
  for (const url of urls) {
    const normalized = normalizeUrl(url, baseDomain);
    if (normalized) {
      normalizedUrlsSet.add(normalized);
    }
  }
  
  const urlsArray = Array.from(normalizedUrlsSet);
  
  console.log(`Processing ${urlsArray.length} unique URL(s) after final normalization...\n`);
  
  for (let i = 0; i < urlsArray.length; i++) {
    const url = urlsArray[i];
    const result = await fetchAndConvert(url);
    
    if (result) {
      markdownPages.push(result);
      console.log(`✓ [${i + 1}/${urlsArray.length}] ${result.title}\n`);
    }
    
    // Small delay to be respectful
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  
  return markdownPages;
}

/**
 * Main crawling function - orchestrates discovery and conversion
 * @param {string} startUrl - Starting URL to crawl from
 * @returns {Promise<Array>} Array of page objects with url, title, and markdown
 */
async function crawlWebsite(startUrl) {
  const baseDomain = getBaseDomain(startUrl);
  if (!baseDomain) {
    throw new Error('Invalid URL provided');
  }
  
  console.log(`Starting crawl from: ${startUrl}`);
  console.log(`Base domain: ${baseDomain}\n`);
  
  // Phase 1: Discover all URLs (hash fragments are stripped during normalization)
  const allUrls = await discoverUrls(startUrl, baseDomain);
  
  if (allUrls.size === 0) {
    console.error('No URLs were discovered.');
    return [];
  }
  
  console.log(`\n✓ Discovery complete: Found ${allUrls.size} unique page(s)\n`);
  
  // Phase 2: Convert all discovered URLs to markdown (with final normalization)
  const pages = await convertUrlsToMarkdown(allUrls, baseDomain);
  
  return pages;
}

module.exports = {
  crawlWebsite
};
