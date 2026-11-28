#!/usr/bin/env node
// bing-wmt-sitemap.mjs — Bing Webmaster Tools (signed in, site verified): submit sitemaps for a site and print the sitemap table.
// usage: node scripts/bing-wmt-sitemap.mjs <https://site/> [<sitemap url> ...]      with no sitemap it only prints the table
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , site, ...maps] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 240000 });
const page = await b.newPage();
const clickText = (re) => page.evaluate((src) => { const r = new RegExp(src, 'i'); const e = [...document.querySelectorAll('button, a, [role=button]')].filter((x) => r.test((x.innerText || '').trim()) && x.getBoundingClientRect().width > 0 && !x.disabled).pop(); if (!e) return false; e.click(); return true; }, re.source);
try {
  await page.goto('https://www.bing.com/webmasters/sitemaps?siteUrl=' + site, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await wait(8000);
  for (const m of maps) {
    console.log('open dialog: ' + await clickText(/^submit sitemap$/));
    await wait(2500);
    const box = await page.evaluateHandle(() => [...document.querySelectorAll('input[type=text], input[type=url], input:not([type])')].filter((e) => e.getBoundingClientRect().width > 0).pop() || null);
    const el = box.asElement();
    if (!el) { console.log('STOP no input for ' + m); break; }
    await el.click({ clickCount: 3 }); await el.type(m, { delay: 10 });
    await wait(700);
    console.log(m + ' submit: ' + await clickText(/^submit$/));
    await wait(6000);
  }
  await page.reload({ waitUntil: 'domcontentloaded' }); await wait(9000);
  const t = await page.evaluate(() => { const s = document.body.innerText.replace(/\n\s*\n+/g, '\n'); const i = s.indexOf('Known sitemaps'); return s.slice(i, i + 1500); });
  console.log(t);
  fs.writeFileSync(process.env.TEMP + '/bing-sitemaps.png', await page.screenshot());
} finally { await page.close().catch(() => {}); b.disconnect(); }
