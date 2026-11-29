#!/usr/bin/env node
// page-entry-look.mjs — read-only: opens a page at phone width, reports where the saju/astro entry box sits and whether it is visible, saves a full-page screenshot.
// usage: node scripts/page-entry-look.mjs <url> <out.png>
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , url, out] = process.argv;
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 120000 });
const page = await b.newPage();
try {
  await page.setViewport({ width: 420, height: 900, deviceScaleFactor: 1, isMobile: true });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await new Promise((r) => setTimeout(r, 7000));
  console.log(JSON.stringify(await page.evaluate(() => { const H = document.documentElement.scrollHeight; return { pageHeight: H, boxes: [...document.querySelectorAll('[data-saju-astro-entry], .saju-ip, [data-paid-slot], .paid-entry, [class*=paid]')].slice(0, 8).map((e) => { const r = e.getBoundingClientRect(); return { sel: e.tagName + '.' + String(e.className).slice(0, 30) + (e.hasAttribute('data-saju-astro-entry') ? '[entry]' : ''), top: Math.round(r.top + scrollY), h: Math.round(r.height), display: getComputedStyle(e).display, text: (e.innerText || '').replace(/\s+/g, ' ').slice(0, 90) }; }) }; })));
  if (out) fs.writeFileSync(out, await page.screenshot({ fullPage: true }));
} finally { await page.close().catch(() => {}); b.disconnect(); }
