#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { getBaseDomain } = require('./lib/url-utils');
const { crawlWebsite } = require('./lib/crawler');

/**
 * Parse command line arguments
 * @param {Array<string>} args - Command line arguments
 * @returns {Object} Parsed arguments with url, outputFile, ignoreSelectors, and filterAttributes
 */
function parseArgs(args) {
  /** @type {{ url: string | null, outputFile: string, ignoreSelectors: string[], filterAttributes: Array<{attr: string, value: string}>, ignorePaths: string[] }} */
  const result = {
    url: null,
    outputFile: 'output.md',
    ignoreSelectors: [],
    filterAttributes: [],
    ignorePaths: []
  };
  
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    if (arg.startsWith('--ignore=')) {
      // Extract selector from --ignore=selector
      const selector = arg.substring('--ignore='.length);
      if (selector) {
        result.ignoreSelectors.push(selector);
      }
    } else if (arg === '--ignore') {
      // Handle --ignore selector (next argument)
      if (i + 1 < args.length) {
        result.ignoreSelectors.push(args[i + 1]);
        i++; // Skip next argument
      }
    } else if (arg.startsWith('--ignore-path=')) {
      // Extract path from --ignore-path=path
      const path = arg.substring('--ignore-path='.length);
      if (path) {
        result.ignorePaths.push(path);
      }
    } else if (arg === '--ignore-path') {
      // Handle --ignore-path path (next argument)
      if (i + 1 < args.length) {
        result.ignorePaths.push(args[i + 1]);
        i++; // Skip next argument
      }
    } else if (arg.startsWith('--filter=')) {
      // Extract filter from --filter=attribute=value
      const filter = arg.substring('--filter='.length);
      const equalIndex = filter.indexOf('=');
      if (equalIndex > 0 && equalIndex < filter.length - 1) {
        const attr = filter.substring(0, equalIndex).trim();
        const value = filter.substring(equalIndex + 1).trim();
        if (attr && value) {
          result.filterAttributes.push({ attr, value });
        }
      }
    } else if (arg === '--filter') {
      // Handle --filter attribute=value (next argument)
      if (i + 1 < args.length) {
        const filter = args[i + 1];
        const equalIndex = filter.indexOf('=');
        if (equalIndex > 0 && equalIndex < filter.length - 1) {
          const attr = filter.substring(0, equalIndex).trim();
          const value = filter.substring(equalIndex + 1).trim();
          if (attr && value) {
            result.filterAttributes.push({ attr, value });
          }
        }
        i++; // Skip next argument
      }
    } else if (!result.url) {
      // First non-flag argument is the URL
      result.url = arg;
    } else if (result.outputFile === 'output.md' && !arg.startsWith('--')) {
      // Second non-flag argument is the output file
      result.outputFile = arg;
    }
  }
  
  return result;
}

/**
 * Main CLI entry point
 */
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.error('Usage: site-to-markdown <url> [output-file] [--ignore=selector] [--filter=attr=value] [--ignore-path=path] ...');
    console.error('Example: site-to-markdown https://example.com output.md --ignore=nav --filter="data-role=main" --ignore-path=/api');
    process.exit(1);
  }
  
  const parsed = parseArgs(args);
  
  if (!parsed.url) {
    console.error('Error: URL is required');
    console.error('Usage: site-to-markdown <url> [output-file] [--ignore=selector] [--filter=attr=value] [--ignore-path=path] ...');
    process.exit(1);
  }
  
  const { url, outputFile, ignoreSelectors, filterAttributes, ignorePaths } = parsed;
  
  try {
    const baseDomain = getBaseDomain(url);
    if (!baseDomain) {
      console.error('Invalid URL provided');
      process.exit(1);
    }
    
    // Ensure out/ directory exists
    const outDir = path.join(process.cwd(), 'out');
    if (!fs.existsSync(outDir)) {
      fs.mkdirSync(outDir, { recursive: true });
    }
    
    // Resolve output file path to out/ directory
    const outputPath = path.join(outDir, outputFile);
    
    // Create write stream for async writing
    const writeStream = fs.createWriteStream(outputPath, { encoding: 'utf8' });
    
    // Handle stream errors
    writeStream.on('error', (error) => {
      console.error('Error writing to file:', error.message);
      process.exit(1);
    });
    
    // Start crawling and streaming
    const result = await crawlWebsite(url, writeStream, { ignoreSelectors, filterAttributes, ignorePaths });
    
    // Close the stream and wait for it to finish
    writeStream.end();
    
    // Wait for stream to finish writing
    await new Promise((resolve, reject) => {
      writeStream.once('finish', () => {
        resolve(undefined);
      });
      writeStream.once('error', (err) => {
        reject(err);
      });
    });
    
    if (result.pageCount === 0) {
      console.error('No pages were successfully converted.');
      process.exit(1);
    }
    
    console.log(`\n✓ Successfully converted ${result.pageCount} page(s) to ${outputPath}`);
    console.log(`  Total URLs discovered: ${result.allUrls.size}`);
    console.log(`  URLs visited: ${result.visitedUrls.size}`);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = { crawlWebsite };
