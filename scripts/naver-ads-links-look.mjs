#!/usr/bin/env node
// naver-ads-links-look.mjs — read-only: opens a Naver Ads page in Chrome 9222 (new tab, closed at the end), optionally clicks one menu label, and prints links / menu items matching a pattern. Never presses charge or ad-creation controls.
// usage: node scripts/naver-ads-links-look.mjs <url> <pattern> [menu label to click first] [out.png]
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , url, pat, menu, out] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null });
const p = await b.newPage();
try {
  await p.setViewport({ width: 1500, height: 1000 });
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await wait(8000);
  if (menu) {
    const pt = await p.evaluate((m) => { const e = [...document.querySelectorAll('a, button, span, div')].filter((x) => (x.innerText || '').trim() === m && x.getBoundingClientRect().width > 0)[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, menu);
    console.log('menu ' + menu + ': ' + (pt ? 'clicked' : 'not found')); if (pt) { await p.mouse.click(pt.x, pt.y); await wait(4000); }
  }
  console.log('url ' + p.url());
  const r = await p.evaluate((src) => { const re = new RegExp(src, 'i'); return [...document.querySelectorAll('a[href], button, [role=menuitem]')].filter((a) => re.test((a.innerText || '') + ' ' + (a.getAttribute('href') || ''))).map((a) => (a.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30) + ' -> ' + (a.getAttribute('href') || '(button)')).slice(0, 30); }, pat);
  console.log([...new Set(r)].join('\n'));
  if (out) await p.screenshot({ path: out });
} finally { await p.close().catch(() => {}); b.disconnect(); }
