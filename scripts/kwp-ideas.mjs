#!/usr/bin/env node
// kwp-ideas.mjs — Google Ads Keyword Planner, "discover new keywords": types seed words, opens the results and prints the idea table (keyword, monthly range, change, competition). Never presses campaign, billing or reactivation controls. The tab is closed at the end.
// usage: [KWP_LOC=미국] [KWP_STEP=1] node scripts/kwp-ideas.mjs <authuser> <out-dir> <seed> [...]
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , au, outDir, ...seeds] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: process.env.CDP_ROOT || 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 240000 });
const p = await b.newPage();
const shot = (n) => p.screenshot({ path: outDir + '/kwi-' + n + '.png' }).catch(() => {});
const clickText = async (re, sel = 'div, span, button, material-button, a') => {
  const pt = await p.evaluate((src, sel) => { const re = new RegExp(src); const els = [...document.querySelectorAll(sel)].filter((e) => re.test((e.innerText || '').trim()) && e.getBoundingClientRect().width > 0); els.sort((a, b) => (a.innerText || '').length - (b.innerText || '').length); const e = els[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, t: (e.innerText || '').slice(0, 40) }; }, re.source, sel);
  if (!pt) return null; await p.mouse.click(pt.x, pt.y); return pt.t;
};
try {
  await p.setViewport({ width: 1500, height: 1000 });
  await p.goto('https://ads.google.com/aw/keywordplanner/home?ocid=1352499482&euid=805995545&__u=2221442705&uscid=1352499482&__c=2498070218&authuser=' + au + '&sf=kp&enableAllBrowsers=1', { waitUntil: 'domcontentloaded', timeout: 60000 }); await wait(12000);
  console.log('card: ' + await clickText(/^새 키워드 찾기$/)); await wait(4000);
  const box = await p.$('material-dialog input[type=text], [role=dialog] input[type=text], .search-input input, input[aria-label*="키워드"], input[type=text]');
  if (!box) { console.log('no seed input'); await shot('no-input'); process.exit(0); }
  await box.click();
  for (const s of seeds) { await p.keyboard.type(s, { delay: 8 }); await p.keyboard.press('Enter'); await wait(500); }
  await shot('1-seeds');
  if (process.env.KWP_STEP === '1') { console.log('stopped after seeds'); }
  else {
    console.log('go: ' + await clickText(/^결과 보기$/)); await wait(16000);
    if (process.env.KWP_LOC) {
      console.log('loc chip: ' + await clickText(/^대한민국$/)); await wait(3000);
      const lb = await p.$('material-dialog input, [role=dialog] input');
      if (lb) { await lb.click(); await p.keyboard.type(process.env.KWP_LOC, { delay: 40 }); await wait(3500); await p.keyboard.press('Enter'); await wait(2000); }
      console.log('save: ' + await clickText(/^저장$/)); await wait(16000);
    }
    await shot('2-ideas');
    const t = await p.evaluate(() => document.body.innerText.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n'));
    console.log(t.slice(0, 60000).replace(/[\w.+-]+@[\w.-]+/g, '(mail)'));
  }
} finally { await p.close().catch(() => {}); b.disconnect(); }
