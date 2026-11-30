#!/usr/bin/env node
// sns-links-find.mjs — read-only: opens pages in a new Chrome tab and prints the Facebook / X(Twitter) links found in them.
// usage: node scripts/sns-links-find.mjs <url> [...]   (a search results address also works)
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null });
const p = await b.newPage();
try {
  for (const url of process.argv.slice(2)) {
    try {
      await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }); await wait(3500);
      const links = await p.evaluate(() => [...new Set((document.documentElement.innerHTML.match(/https?:\/\/(?:www\.|m\.|ko-kr\.)?(?:facebook\.com|twitter\.com|x\.com)\/[A-Za-z0-9_.%\/?=&;-]+/gi) || []).map((s) => s.replace(/&amp;.*/, '')))].filter((s) => !/sharer|share\?|intent|plugins|\/tr\?/.test(s)).slice(0, 12));
      console.log('== ' + url + '\n' + links.join('\n'));
    } catch (e) { console.log('== ' + url + ' ERR ' + String(e.message).slice(0, 80)); }
  }
} finally { await p.close().catch(() => {}); b.disconnect(); }
