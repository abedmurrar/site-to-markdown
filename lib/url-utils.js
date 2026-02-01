const { URL } = require('url');

/**
 * Get base domain from URL (protocol + host)
 * @param {string} url - The URL to extract base domain from
 * @returns {string|null} Base domain or null if invalid
 */
function getBaseDomain(url) {
  try {
    const urlObj = new URL(url);
    return `${urlObj.protocol}//${urlObj.host}`;
  } catch (e) {
    return null;
  }
}

/**
 * Normalize URL by removing fragments, normalizing trailing slashes, etc.
 * This ensures URLs like /page/ and /page are treated as the same
 * @param {string} url - The URL to normalize
 * @param {string} baseUrl - Base URL for resolving relative URLs
 * @returns {string|null} Normalized URL or null if invalid
 */
function normalizeUrl(url, baseUrl) {
  try {
    if (!url) return null;
    
    const urlObj = new URL(url, baseUrl);
    
    // Remove fragment (hash) - always strip #anchor
    urlObj.hash = '';
    
    // Normalize trailing slash for paths
    // Keep root path as "/" but remove trailing slash from all other paths
    let pathname = urlObj.pathname;
    if (pathname && pathname.length > 1 && pathname.endsWith('/')) {
      pathname = pathname.slice(0, -1);
    }
    // Ensure empty pathname becomes "/" for consistency
    if (!pathname || pathname === '') {
      pathname = '/';
    }
    urlObj.pathname = pathname;
    
    // Return normalized URL string
    return urlObj.href;
  } catch (e) {
    return null;
  }
}

/**
 * Check if URL belongs to the same domain
 * @param {string} url - URL to check
 * @param {string} baseDomain - Base domain to compare against
 * @returns {boolean} True if same domain
 */
function isSameDomain(url, baseDomain) {
  try {
    const urlObj = new URL(url);
    const baseUrlObj = new URL(baseDomain);
    return urlObj.hostname === baseUrlObj.hostname;
  } catch (e) {
    return false;
  }
}

/**
 * Check if a URL path matches any of the ignored paths
 * @param {string} url - URL to check
 * @param {Array<string>} ignorePaths - Array of paths to ignore
 * @returns {boolean} True if the URL path should be ignored
 */
function shouldIgnorePath(url, ignorePaths) {
  if (!ignorePaths || ignorePaths.length === 0) {
    return false;
  }

  try {
    const urlObj = new URL(url);
    let pathname = urlObj.pathname;
    
    // Normalize pathname (remove trailing slash except for root)
    if (pathname.length > 1 && pathname.endsWith('/')) {
      pathname = pathname.slice(0, -1);
    }
    if (!pathname || pathname === '') {
      pathname = '/';
    }

    // Check if path matches any ignored path
    for (const ignorePath of ignorePaths) {
      let normalizedIgnorePath = ignorePath.trim();
      
      // Normalize ignore path (remove trailing slash except for root)
      if (normalizedIgnorePath.length > 1 && normalizedIgnorePath.endsWith('/')) {
        normalizedIgnorePath = normalizedIgnorePath.slice(0, -1);
      }
      if (!normalizedIgnorePath || normalizedIgnorePath === '') {
        normalizedIgnorePath = '/';
      }

      // Check for exact match or prefix match
      if (pathname === normalizedIgnorePath || pathname.startsWith(normalizedIgnorePath + '/')) {
        return true;
      }
    }

    return false;
  } catch (e) {
    return false;
  }
}

module.exports = {
  getBaseDomain,
  normalizeUrl,
  isSameDomain,
  shouldIgnorePath
};
