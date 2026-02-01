#!/usr/bin/env node

const fs = require('fs');
const { getBaseDomain } = require('./lib/url-utils');
const { crawlWebsite } = require('./lib/crawler');
const { combineMarkdown } = require('./lib/markdown-combiner');

/**
 * Main CLI entry point
 */
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.error('Usage: site-to-markdown <url> [output-file]');
    console.error('Example: site-to-markdown https://example.com output.md');
    process.exit(1);
  }
  
  const url = args[0];
  const outputFile = args[1] || 'output.md';
  
  try {
    const baseDomain = getBaseDomain(url);
    if (!baseDomain) {
      console.error('Invalid URL provided');
      process.exit(1);
    }
    
    const pages = await crawlWebsite(url);
    
    if (pages.length === 0) {
      console.error('No pages were successfully converted.');
      process.exit(1);
    }
    
    const combinedMarkdown = combineMarkdown(pages, baseDomain);
    
    fs.writeFileSync(outputFile, combinedMarkdown, 'utf8');
    
    console.log(`\n✓ Successfully converted ${pages.length} page(s) to ${outputFile}`);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = { crawlWebsite, combineMarkdown };
