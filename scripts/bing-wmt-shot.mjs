#!/usr/bin/env node
// bing-wmt-shot.mjs — opens a Bing Webmaster Tools address, optionally clicks elements by their visible text in order, and saves a screenshot.
// Also prints every clickable element whose text matches --find. Read-only unless --click is given.
// usage: node scripts/bing-wmt-shot.mjs <url> <out.png> [--find "user"] [--click "User management" --click "Add user" ...]
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , url, out] = process.argv;
const clicks = process.argv.map((a, i) => (a === '--click' ? process.argv[i + 1] : null)).filter(Boolean);
const find = process.argv.includes('--find') ? process.argv[process.argv.indexOf('--find') + 1] : '';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 240000 });
const page = await b.newPage();
try {
  await page.setViewport({ width: 1440, height: 1100 });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await wait(9000);
  const hit = (text) => page.evaluate((t) => { const all = [...document.querySelectorAll('*')].filter((e) => (e.innerText || '').trim().toLowerCase() === t.toLowerCase() && e.getBoundingClientRect().width > 0).sort((a, z) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - z.getBoundingClientRect().width * z.getBoundingClientRect().height); const e = all[0]; if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, tag: e.tagName }; }, text);
  for (const c of clicks) { const p = await hit(c); console.log('click "' + c + '": ' + JSON.stringify(p)); if (!p) break; await page.mouse.click(p.x, p.y); await wait(5000); }
  if (find) console.log(JSON.stringify(await page.evaluate((t) => [...document.querySelectorAll('a, button, [role=button], [role=menuitem], [role=treeitem], li')].filter((e) => new RegExp(t, 'i').test(e.innerText || '') && e.getBoundingClientRect().width > 0).slice(0, 12).map((e) => ({ tag: e.tagName, text: (e.innerText || '').trim().slice(0, 50), href: e.getAttribute('href') || '' })), find)));
  console.log('at ' + page.url());
  console.log((await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '))).slice(-700));
  fs.writeFileSync(out, await page.screenshot());
} finally { await page.close().catch(() => {}); b.disconnect(); }
