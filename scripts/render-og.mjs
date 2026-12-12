#!/usr/bin/env node
// Renders public/og.svg to public/og.png (1200 x 630) in headless Chromium with the site's own
// Space Grotesk and IBM Plex Mono, so the image matches the SVG. Run from the site checkout after
// `npm ci`; Playwright comes from another checkout that has it, such as HiveXUI:
//   node scripts/render-og.mjs --playwright-from ../HiveXUI
// It writes a wrapper page to output/og-wrapper.html and opens it from disk, because a page set
// from a string may not load the capture and the fonts from file:// URLs.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values: args } = parseArgs({ options: { 'playwright-from': { type: 'string' } } });
if (!args['playwright-from']) throw new Error('--playwright-from is required');
const { chromium } = createRequire(resolve(args['playwright-from']) + '/')('@playwright/test');
const site = process.cwd();
const font = (pkg, weight) => `file://${site}/node_modules/@fontsource/${pkg}/files/${pkg}-latin-${weight}-normal.woff2`;
const html = `<!doctype html><html><head><base href="file://${site}/public/"><style>
@font-face{font-family:'Space Grotesk';font-weight:700;src:url(${font('space-grotesk', 700)})}
@font-face{font-family:'Space Grotesk';font-weight:400;src:url(${font('space-grotesk', 400)})}
@font-face{font-family:'IBM Plex Mono';font-weight:400;src:url(${font('ibm-plex-mono', 400)})}
html,body{margin:0;background:#000}</style></head><body>${readFileSync(join(site, 'public/og.svg'), 'utf8')}</body></html>`;
mkdirSync(join(site, 'output'), { recursive: true });
const wrapper = join(site, 'output/og-wrapper.html');
writeFileSync(wrapper, html);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto('file://' + wrapper, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(800);
await page.locator('svg').first().screenshot({ path: join(site, 'public/og.png') });
await browser.close();
console.log('Wrote public/og.png');
