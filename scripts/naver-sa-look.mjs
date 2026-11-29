#!/usr/bin/env node
// naver-sa-look.mjs — read-only: opens a Naver address in a new tab, prints the final address and page text, optional screenshot. Clicks nothing.
// usage: node scripts/naver-sa-look.mjs <url> [out.png] [chars=1500]
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , url, out, n] = process.argv;
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 120000 });
const page = await b.newPage();
try {
  await page.setViewport({ width: 1400, height: 1000 });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await new Promise((r) => setTimeout(r, 6000));
  console.log('at ' + page.url());
  console.log((await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '))).slice(0, Number(n || 1500)));
  if (out) fs.writeFileSync(out, await page.screenshot());
} finally { await page.close().catch(() => {}); b.disconnect(); }
