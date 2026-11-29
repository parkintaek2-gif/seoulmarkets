#!/usr/bin/env node
// naver-sa-sitemap-bisect.mjs — finds which sitemap entry Naver Search Advisor rejects.
// The site serves /sitemap-naver.xml?from=a&to=b (entries a..b-1). Naver validates the address it is given but stores it
// without the query, so before every test the stored "sitemap-naver.xml" row is deleted. Stops if a captcha box appears.
// usage: node scripts/naver-sa-sitemap-bisect.mjs https://klifemap.ai <from> <to>
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , site, A, B] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 120000 });
const page = await b.newPage();
let lastDialog = '';
page.on('dialog', async (d) => { lastDialog = d.message().replace(/\s+/g, ' ').slice(0, 120); await d.accept().catch(() => {}); });
const pageUrl = 'https://searchadvisor.naver.com/console/site/request/sitemap?site=' + encodeURIComponent(site);
const text = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const open = async () => { await page.goto(pageUrl, { waitUntil: 'domcontentloaded', timeout: 60000 }); await wait(8000); };
const removeRow = async () => {
  const p = await page.evaluate(() => { const row = [...document.querySelectorAll('tr')].find((r) => /sitemap-naver\.xml/.test(r.innerText || '')); if (!row) return null; const btn = row.querySelector('button, a, i'); const e = [...row.querySelectorAll('button, a, i')].pop(); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (!p) return false;
  await page.mouse.click(p.x, p.y); await wait(1500);
  // a confirm layer may appear: press its 확인 / 삭제 button if there is one
  const ok = await page.evaluate(() => { const e = [...document.querySelectorAll('.v-dialog button, [role=dialog] button')].filter((x) => /확인|삭제/.test(x.innerText || '') && x.getBoundingClientRect().width > 0).pop(); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (ok) { await page.mouse.click(ok.x, ok.y); }
  await wait(3500);
  return true;
};
const test = async (from, to) => {
  await open();
  if (/sitemap-naver\.xml/.test((await text()).split('제출된 사이트맵')[1] || '')) { await removeRow(); await open(); if (/sitemap-naver\.xml/.test((await text()).split('제출된 사이트맵')[1] || '')) return 'CANNOT-DELETE'; }
  const box = (await page.evaluateHandle(() => [...document.querySelectorAll('input[type=text], input:not([type])')].filter((e) => e.getBoundingClientRect().width > 100).pop() || null)).asElement();
  if (!box) return 'NO-INPUT';
  await box.click(); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace');
  await box.type(site + '/sitemap-naver.xml?from=' + from + '&to=' + to, { delay: 10 }); await wait(400);
  const btn = await page.evaluate(() => { const e = [...document.querySelectorAll('button')].filter((x) => (x.innerText || '').trim() === '확인' && x.getBoundingClientRect().width > 0)[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  lastDialog = '';
  await page.mouse.click(btn.x, btn.y); await wait(5000);
  if (/보안절차|이미지에 보이는/.test(await text())) return 'CAPTCHA';
  if (/형식이 올바르지/.test(lastDialog)) return 'BAD ' + lastDialog;
  if (lastDialog) return 'OTHER ' + lastDialog;
  return /sitemap-naver\.xml/.test((await text()).split('제출된 사이트맵')[1] || '') ? 'OK' : 'UNKNOWN';
};
try {
  await page.setViewport({ width: 1400, height: 1000 });
  let lo = Number(A), hi = Number(B);
  const whole = await test(lo, hi); console.log(lo + '..' + hi + ' ' + whole);
  if (whole.startsWith('BAD')) {
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      const r = await test(lo, mid); console.log(lo + '..' + mid + ' ' + r);
      if (r.startsWith('BAD')) hi = mid; else if (r === 'OK') lo = mid; else { console.log('STOP ' + r); break; }
    }
    console.log('RESULT entry index ' + lo + ' (range ' + lo + '..' + hi + ')');
  }
} finally { await page.close().catch(() => {}); b.disconnect(); }
