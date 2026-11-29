#!/usr/bin/env node
// naver-sa-open-verify.mjs — opens the Search Advisor ownership page of one site, presses 소유확인 so the captcha box shows,
// and LEAVES THE TAB OPEN in front for the boss to type the captcha. The captcha itself is not read or typed here.
// usage: node scripts/naver-sa-open-verify.mjs https://klifemap.ai
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const site = process.argv[2];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 120000 });
const page = await b.newPage();
await page.goto('https://searchadvisor.naver.com/console/verify?site=' + encodeURIComponent(site), { waitUntil: 'domcontentloaded', timeout: 60000 });
await wait(6000);
const p = await page.evaluate(() => { const e = [...document.querySelectorAll('button, a, span')].filter((x) => (x.innerText || '').trim() === '소유확인' && x.getBoundingClientRect().width > 0).pop(); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
console.log('button ' + JSON.stringify(p) + ' at ' + page.url());
if (p) { await page.mouse.click(p.x, p.y); await wait(3000); }
console.log('captcha box shown: ' + await page.evaluate(() => /보안절차|이미지에 보이는/.test(document.body.innerText)));
await page.bringToFront();
b.disconnect();
