#!/usr/bin/env node
// naver-sa-sitemap-delete.mjs — Naver Search Advisor: removes ONE submitted sitemap row whose name matches exactly, reads the list back.
// usage: node scripts/naver-sa-sitemap-delete.mjs https://klifemap.ai sitemap-naver.xml
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , site, name] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 120000 });
const page = await b.newPage();
page.on('dialog', async (d) => { console.log('dialog: ' + d.message().slice(0, 100)); await d.accept().catch(() => {}); });
try {
  await page.setViewport({ width: 1400, height: 1000 });
  const url = 'https://searchadvisor.naver.com/console/site/request/sitemap?site=' + encodeURIComponent(site);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await wait(9000);
  const rows = () => page.evaluate(() => [...document.querySelectorAll('tr')].map((r) => (r.innerText || '').replace(/\s+/g, ' ').trim()).filter((t) => /\.xml/.test(t)));
  console.log('before: ' + JSON.stringify(await rows()));
  const p = await page.evaluate((n) => { const row = [...document.querySelectorAll('tr')].find((r) => ((r.querySelector('td') || {}).innerText || '').trim() === n); if (!row) return null; const e = [...row.querySelectorAll('button, a, i')].pop(); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, name);
  if (!p) { console.log('row not found: ' + name); }
  else {
    await page.mouse.click(p.x, p.y); await wait(1500);
    const ok = await page.evaluate(() => { const e = [...document.querySelectorAll('.v-dialog button, [role=dialog] button')].filter((x) => /확인|삭제/.test(x.innerText || '') && x.getBoundingClientRect().width > 0).pop(); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    if (ok) await page.mouse.click(ok.x, ok.y);
    await wait(3500);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await wait(9000);
    console.log('after: ' + JSON.stringify(await rows()));
  }
} finally { await page.close().catch(() => {}); b.disconnect(); }
