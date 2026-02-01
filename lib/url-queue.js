const { Readable } = require('stream');
const { normalizeUrl, shouldIgnorePath } = require('./url-utils');

/**
 * URL Queue Stream - emits normalized URLs to be processed
 */
class UrlQueue extends Readable {
  constructor(startUrl, baseDomain, options = {}) {
    super({ objectMode: true, ...options });
    this.baseDomain = baseDomain;
    this.ignorePaths = options.ignorePaths || [];
    this.queue = [];
    this.allUrls = new Set(); // All discovered URLs (normalized)
    this.visitedUrls = new Set(); // Visited URLs (normalized)
    this.isEnding = false;
    this.endTimeout = null;
    this.waitingForData = false;
    
    // Normalize and add start URL (check if it should be ignored)
    const normalizedStartUrl = normalizeUrl(startUrl, baseDomain);
    if (normalizedStartUrl && !shouldIgnorePath(normalizedStartUrl, this.ignorePaths)) {
      this.allUrls.add(normalizedStartUrl);
      this.queue.push(normalizedStartUrl);
    }
  }

  _read() {
    this.waitingForData = false;
    
    // Clear any pending end timeout since we're reading again
    if (this.endTimeout) {
      clearTimeout(this.endTimeout);
      this.endTimeout = null;
      this.isEnding = false;
    }
    
    if (this.queue.length > 0) {
      const url = this.queue.shift();
      if (!url) {
        setImmediate(() => this._read());
        return;
      }
      
      const normalized = normalizeUrl(url, this.baseDomain);
      
      if (normalized && !this.visitedUrls.has(normalized)) {
        this.visitedUrls.add(normalized);
        this.push(normalized);
      } else {
        // Continue reading if URL was already visited
        setImmediate(() => this._read());
      }
    } else {
      // Queue is empty, wait a bit to see if new URLs are added
      // Check multiple times before ending to give async fetches time to complete
      this.waitingForData = true;
      
      // First check after 1 second
      setTimeout(() => {
        if (this.queue.length > 0 && !this.isEnding) {
          this.waitingForData = false;
          this._read();
        } else if (this.queue.length === 0 && !this.isEnding) {
          // Still empty, check again after another 2 seconds
          this.endTimeout = setTimeout(() => {
            if (this.queue.length === 0 && !this.isEnding) {
              this.isEnding = true;
              this.push(null);
            } else if (this.queue.length > 0 && !this.isEnding) {
              this.waitingForData = false;
              this._read();
            }
          }, 2000);
        }
      }, 1000);
    }
  }

  /**
   * Add new URLs to the queue (normalized)
   * @param {Set<string>|Array<string>} urls - URLs to add
   */
  addUrls(urls) {
    let addedAny = false;
    let addedCount = 0;
    for (const url of urls) {
      const normalized = normalizeUrl(url, this.baseDomain);
      // Check if URL should be ignored and if it's not already discovered/visited
      if (normalized && 
          !shouldIgnorePath(normalized, this.ignorePaths) &&
          !this.allUrls.has(normalized) && 
          !this.visitedUrls.has(normalized)) {
        this.allUrls.add(normalized);
        this.queue.push(normalized);
        addedAny = true;
        addedCount++;
      }
    }
    
    // If we added URLs and the stream is waiting, trigger a read
    if (addedAny) {
      // Clear end timeout since we have new URLs
      if (this.endTimeout) {
        clearTimeout(this.endTimeout);
        this.endTimeout = null;
        this.isEnding = false;
      }
      
      // Trigger read if stream is waiting for data or if we have URLs in queue
      if (this.waitingForData || this.queue.length > 0) {
        this.waitingForData = false;
        // Use process.nextTick to ensure it happens after current execution
        process.nextTick(() => {
          if (this.queue.length > 0 && !this.isEnding) {
            this._read();
          }
        });
      }
    }
  }

  /**
   * Get all discovered URLs
   * @returns {Set<string>} Set of all normalized URLs
   */
  getAllUrls() {
    return this.allUrls;
  }

  /**
   * Get visited URLs
   * @returns {Set<string>} Set of visited normalized URLs
   */
  getVisitedUrls() {
    return this.visitedUrls;
  }
  
  /**
   * Clean up timeouts
   */
  _destroy(err, callback) {
    if (this.endTimeout) {
      clearTimeout(this.endTimeout);
    }
    callback(err);
  }
}

module.exports = {
  UrlQueue
};
