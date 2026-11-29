#!/usr/bin/env node
// kakao-channel-look.mjs — read-only: opens public Kakao channel pages (pf.kakao.com/_id) in a new tab and prints the channel name and the friend count shown on the page.
// usage: node scripts/kakao-channel-look.mjs <_id or url> [...]
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null });
const p = await b.newPage();
try {
  for (const a of process.argv.slice(2)) {
    const url = a.startsWith('http') ? a : 'https://pf.kakao.com/' + a;
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }); await wait(3500);
    const t = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 260));
    console.log(url + ' | ' + (await p.title()) + ' | ' + t);
  }
} finally { await p.close().catch(() => {}); b.disconnect(); }
