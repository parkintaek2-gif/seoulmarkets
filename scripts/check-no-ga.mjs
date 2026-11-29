#!/usr/bin/env node
// check-no-ga.mjs — opens a page in a fresh context made the way our checks make it, and prints whether the site's GA loader skipped (window.__gaSkip).
// usage: node scripts/check-no-ga.mjs [url]
import { createRequire } from 'node:module';
import { noGa } from './lib/no-ga.mjs';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const url = process.argv[2] || 'https://klifemap.ai/horoscope.html';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null });
const ctx = noGa(await b.createBrowserContext());
let code = 1;
try {
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await new Promise((r) => setTimeout(r, 3000));
  const r = await p.evaluate(() => ({ skip: window.__gaSkip, tag: !!document.querySelector('script[src*="googletagmanager"]') }));
  console.log(url + ' · __gaSkip=' + JSON.stringify(r.skip) + ' · GA script loaded: ' + r.tag);
  code = r.skip === 'noga' && !r.tag ? 0 : 1;
  await p.close();
} finally { await ctx.close().catch(() => {}); b.disconnect(); }
process.exit(code);
