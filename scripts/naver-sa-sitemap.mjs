#!/usr/bin/env node
// naver-sa-sitemap.mjs — Naver Search Advisor (signed in, site verified): submits sitemap paths one by one and reads the list back.
// Stops without retrying if a captcha box appears. usage: node scripts/naver-sa-sitemap.mjs https://klifemap.ai sitemap.xml sitemap-core.xml ...
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , site, ...paths] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 120000 });
const page = await b.newPage();
page.on('dialog', async (d) => { console.log('dialog: ' + d.message().slice(0, 120)); await d.accept().catch(() => {}); });
try {
  await page.setViewport({ width: 1400, height: 1000 });
  await page.goto('https://searchadvisor.naver.com/console/site/request/sitemap?site=' + encodeURIComponent(site), { waitUntil: 'domcontentloaded', timeout: 60000 });
  await wait(10000);
  const listed = async () => (await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '))).split('제출된 사이트맵')[1] || '';
  for (const p of paths) {
    if ((await listed()).includes('/' + p + ' ')) { console.log(p + ' already listed'); continue; }
    const box = await page.evaluateHandle(() => [...document.querySelectorAll('input[type=text], input:not([type])')].filter((e) => e.getBoundingClientRect().width > 100).pop() || null);
    const el = box.asElement(); if (!el) { console.log('STOP no input box'); break; }
    await el.click(); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); await wait(300);
    await el.type((site.endsWith('/') ? site.slice(0, -1) : site) + '/' + p, { delay: 15 }); await wait(500);
    const btn = await page.evaluate(() => { const e = [...document.querySelectorAll('button')].filter((x) => (x.innerText || '').trim() === '확인' && x.getBoundingClientRect().width > 0)[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    if (!btn) { console.log('STOP no 확인 button'); break; }
    await page.mouse.click(btn.x, btn.y); await wait(4000);
    if (await page.evaluate(() => /보안절차|이미지에 보이는/.test(document.body.innerText))) { console.log('STOP captcha box at ' + p); fs.writeFileSync(process.env.TEMP + '/naver-sa-sitemap.png', await page.screenshot()); break; }
    console.log(p + ' submitted · listed: ' + (await listed()).includes(p));
  }
  console.log('list now: ' + (await listed()).slice(0, 500));
  fs.writeFileSync(process.env.TEMP + '/naver-sa-sitemap.png', await page.screenshot());
} finally { await page.close().catch(() => {}); b.disconnect(); }
