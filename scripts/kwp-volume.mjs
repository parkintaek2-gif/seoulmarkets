#!/usr/bin/env node
// kwp-volume.mjs — Google Ads Keyword Planner, "get search volume and forecasts": types the keywords, starts, and prints the result table text. Read-only use of the planner: it never presses campaign, billing or reactivation controls. The tab is closed at the end.
// usage: node scripts/kwp-volume.mjs <authuser> <out-dir> <keyword> [...]     (env KWP_STEP=1 stops after the form is filled and saves a screenshot)
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , au, outDir, ...kws] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: process.env.CDP_ROOT || 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 180000 });
const p = await b.newPage();
const shot = (n) => p.screenshot({ path: outDir + '/kwp-' + n + '.png' }).catch(() => {});
const clickText = async (re, sel = 'div, span, button, material-button') => {
  const pt = await p.evaluate((src, sel) => { const re = new RegExp(src); const els = [...document.querySelectorAll(sel)].filter((e) => re.test((e.innerText || '').trim()) && e.getBoundingClientRect().width > 0); els.sort((a, b) => (a.innerText || '').length - (b.innerText || '').length); const e = els[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, t: (e.innerText || '').slice(0, 40) }; }, re.source, sel);
  if (!pt) return null; await p.mouse.click(pt.x, pt.y); return pt.t;
};
try {
  await p.setViewport({ width: 1500, height: Number(process.env.KWP_H || 1000) });
  await p.goto('https://ads.google.com/aw/keywordplanner/home?ocid=1352499482&euid=805995545&__u=2221442705&uscid=1352499482&__c=2498070218&authuser=' + au + '&sf=kp&enableAllBrowsers=1', { waitUntil: 'domcontentloaded', timeout: 60000 }); await wait(12000);
  console.log('card: ' + await clickText(/^검색량 및 예상 실적 조회하기$/)); await wait(4000);
  const ta = await p.$('textarea');
  if (!ta) { console.log('no textarea'); await shot('no-textarea'); process.exit(0); }
  await ta.click(); await p.keyboard.type(kws.join('\n'), { delay: 4 }); await wait(1500);
  await shot('1-filled');
  if (process.env.KWP_STEP === '1') { console.log('stopped after filling'); }
  else {
    console.log('start: ' + await clickText(/^시작하기$/)); await wait(15000);
    /* location: env KWP_LOC = a place name as the planner lists it (e.g. 미국). The default of the account is 대한민국. */
    if (process.env.KWP_LOC) {
      console.log('loc chip: ' + await clickText(/^대한민국$/)); await wait(3000);
      await shot('loc-1-dialog');
      const box = await p.$('material-dialog input, [role=dialog] input');
      if (box) { await box.click(); await p.keyboard.type(process.env.KWP_LOC, { delay: 40 }); await wait(3500); await p.keyboard.press('Enter'); await wait(2000); }
      else console.log('no location input');
      /* take the account default (대한민국) out: press the remove mark at the right end of its row */
      const rm = await p.evaluate(() => { const row = [...document.querySelectorAll('material-dialog *, [role=dialog] *')].filter((e) => (e.innerText || '').trim().startsWith('대한민국 국가') && e.getBoundingClientRect().width > 300).sort((x, y) => x.getBoundingClientRect().width - y.getBoundingClientRect().width)[0]; if (!row) return null; const r = row.getBoundingClientRect(); return { x: r.right - 20, y: r.y + r.height / 2 }; });
      if (rm) { await p.mouse.click(rm.x, rm.y); await wait(1500); } else console.log('default location row not found');
      console.log('picked: ' + (await p.evaluate(() => { const d = document.querySelector('material-dialog, [role=dialog]'); return d ? d.innerText.replace(/s+/g, ' ').slice(0, 160) : ''; })));
      await shot('loc-3-picked');
      if (process.env.KWP_STEP !== 'loc') { console.log('save: ' + await clickText(/^저장$/)); await wait(12000); }
    }
    await shot('2-result');
    console.log('url ' + p.url().split('?')[0]);
    const t = await p.evaluate(() => document.body.innerText.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n'));
    console.log(t.slice(0, 40000).replace(/[\w.+-]+@[\w.-]+/g, '(mail)'));
  }
} finally { await p.close().catch(() => {}); b.disconnect(); }
