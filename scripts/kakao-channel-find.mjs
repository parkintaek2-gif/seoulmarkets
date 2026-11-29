#!/usr/bin/env node
// kakao-channel-find.mjs — read-only: for each outlet name, runs a web search limited to pf.kakao.com (Bing, then Google) in a new tab and prints channel links with their result titles.
// usage: node scripts/kakao-channel-find.mjs <name> [...]
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null });
const p = await b.newPage();
const grab = () => p.evaluate(() => [...document.querySelectorAll('a[href*="pf.kakao.com/_"]')].map((a) => (a.href.match(/pf\.kakao\.com\/_[A-Za-z0-9]+/) || [''])[0] + ' «' + (a.innerText || '').replace(/\s+/g, ' ').slice(0, 50) + '»').filter((x) => x.startsWith('pf')));
try {
  for (const name of process.argv.slice(2)) {
    const q = encodeURIComponent('site:pf.kakao.com ' + (process.env.KK_QUOTE ? '"카카오톡채널 - ' + name + '"' : name));
    let out = [];
    for (const u of (process.env.KK_QUOTE ? ['https://www.google.com/search?q=' + q, 'https://www.bing.com/search?q=' + q] : ['https://www.bing.com/search?q=' + q, 'https://www.google.com/search?q=' + q])) {
      try { await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 30000 }); await wait(2500); out = out.concat(await grab()); } catch (e) {}
      if (out.length) break;
    }
    console.log(name + ' | ' + ([...new Set(out)].slice(0, 5).join(' || ') || 'none'));
  }
} finally { await p.close().catch(() => {}); b.disconnect(); }
