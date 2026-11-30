#!/usr/bin/env node
// sns-followers-look.mjs — read-only: opens public Facebook page / X profile addresses in a new Chrome tab and prints the page title and the text around the follower count.
// usage: node scripts/sns-followers-look.mjs <url> [...]
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null });
const p = await b.newPage();
try {
  for (const url of process.argv.slice(2)) {
    try {
      await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }); await wait(6000);
      const r = await p.evaluate(() => {
        const t = document.body.innerText.replace(/\s+/g, ' ');
        const hits = [...t.matchAll(/.{0,40}(팔로워|Followers|followers|좋아요 [\d.,]+|likes).{0,40}/g)].slice(0, 4).map((m) => m[0]);
        const meta = (document.querySelector('meta[name="description"], meta[property="og:description"]') || {}).content || '';
        return { title: document.title, hits, meta: meta.slice(0, 160), head: t.slice(0, 160) };
      });
      console.log('== ' + url + '\n title: ' + r.title + '\n meta: ' + r.meta + '\n hits: ' + r.hits.join(' ## ') + (r.hits.length ? '' : '\n head: ' + r.head));
    } catch (e) { console.log('== ' + url + ' ERR ' + String(e.message).slice(0, 80)); }
  }
} finally { await p.close().catch(() => {}); b.disconnect(); }
