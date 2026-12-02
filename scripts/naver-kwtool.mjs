#!/usr/bin/env node
// naver-kwtool.mjs — Naver Ads «키워드 도구»: opens it from the dashboard menu, types up to five keywords, presses 조회하기 and prints the result rows (related keyword, monthly searches PC / mobile, competition). Read-only use: it never presses charge, ad-creation or "add to group" controls. The tab is closed at the end.
// usage: [NKW_STEP=open] node scripts/naver-kwtool.mjs <out-dir> <keyword> [... up to 5]
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , outDir, ...kws] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: process.env.CDP_ROOT || 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 240000 });
const p = await b.newPage();
const shot = (n) => p.screenshot({ path: outDir + '/nkw-' + n + '.png' }).catch(() => {});
const clickExact = async (label) => { const pt = await p.evaluate((m) => { const e = [...document.querySelectorAll('a, button, span, div')].filter((x) => (x.innerText || '').trim() === m && x.getBoundingClientRect().width > 0).pop(); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, label); if (!pt) return false; await p.mouse.click(pt.x, pt.y); return true; };
try {
  await p.setViewport({ width: 1600, height: Number(process.env.NKW_H || 1000) });
  await p.goto(process.env.NKW_URL || 'https://ads.naver.com/manage/ad-accounts/222347/dashboard', { waitUntil: 'domcontentloaded', timeout: 60000 }); await wait(8000);
  if (!process.env.NKW_URL) { console.log('도구: ' + await clickExact('도구')); await wait(2500); console.log('키워드 도구: ' + await clickExact('키워드 도구')); await wait(9000); }
  const pages = await b.pages(); const last = pages[pages.length - 1];
  console.log('url ' + p.url() + (last !== p ? ' · newest tab ' + last.url() : ''));
  await shot('1-open');
  if (process.env.NKW_STEP === 'open') { console.log((await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 800)))); }
  else {
    const ta = await p.$('textarea');
    if (!ta) { console.log('no textarea'); process.exit(0); }
    await ta.click(); await p.keyboard.type(kws.slice(0, 5).join('\n'), { delay: 10 }); await wait(800);
    console.log('조회하기: ' + await clickExact('조회하기')); await wait(9000);
    await shot('2-result');
    const t = await p.evaluate(() => document.body.innerText.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n'));
    console.log(t.slice(0, 60000));
  }
} finally { await p.close().catch(() => {}); b.disconnect(); }
