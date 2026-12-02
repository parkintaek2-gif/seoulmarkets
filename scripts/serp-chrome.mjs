#!/usr/bin/env node
// serp-chrome.mjs — first results page of Bing (default) or Google in Chrome 9222 for each query: prints the result hosts in order and where our domain stands. New tab, closed at the end.
// usage: [SERP_ENGINE=google] [SERP_MKT=en-US] node scripts/serp-chrome.mjs <our domain> <query> [...]
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , ours, ...qs] = process.argv;
const mkt = process.env.SERP_MKT || 'en-US'; const engine = process.env.SERP_ENGINE || 'bing';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: process.env.CDP_ROOT || 'http://127.0.0.1:9222', defaultViewport: null });
const p = await b.newPage();
try {
  for (const q of qs) {
    const url = engine === 'google' ? 'https://www.google.com/search?q=' + encodeURIComponent(q) + '&hl=' + mkt.slice(0, 2) + '&gl=' + mkt.slice(3).toLowerCase() + '&pws=0'
      : 'https://www.bing.com/search?q=' + encodeURIComponent(q) + '&setmkt=' + mkt + '&setlang=' + mkt.slice(0, 2) + '&cc=' + mkt.slice(3);
    try {
      await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }); await wait(2800);
      const hosts = await p.evaluate((engine) => {
        const sel = engine === 'google' ? '#search a[href^="http"] h3' : 'li.b_algo h2 a';
        const out = [];
        for (const e of document.querySelectorAll(sel)) { const a = engine === 'google' ? e.closest('a') : e; let h = ''; try { const u = new URL(a.href); h = u.hostname; if (/bing\.com$/.test(h)) { const c = a.closest('li') && a.closest('li').querySelector('cite'); h = c ? c.innerText.replace(/^https?:\/\//, '').split(/[\/ ›]/)[0] : h; } } catch (e2) {} if (h) out.push(h.replace(/^www\./, '')); }
        return out;
      }, engine);
      const blocked = !hosts.length ? await p.evaluate(() => /captcha|unusual traffic|비정상적인 트래픽/i.test(document.body.innerText)) : false;
      const pos = hosts.findIndex((h) => h.endsWith(ours));
      console.log(q + ' | ours ' + (pos < 0 ? '-' : '#' + (pos + 1)) + ' | ' + (blocked ? 'BLOCKED' : hosts.slice(0, 8).join(' · ')));
      if (blocked) break;
    } catch (e) { console.log(q + ' | ERR ' + String(e.message).slice(0, 60)); }
    await wait(1200);
  }
} finally { await p.close().catch(() => {}); b.disconnect(); }
