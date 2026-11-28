#!/usr/bin/env node
// bing-wmt-user.mjs — Bing Webmaster Tools (signed in, site verified): open "User management" and, with --add, add one user as administrator.
// usage: node scripts/bing-wmt-user.mjs <https://site/> [--add someone@example.com]
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const site = process.argv[2];
const add = process.argv.includes('--add') ? process.argv[process.argv.indexOf('--add') + 1] : '';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 240000 });
const page = await b.newPage();
const clickText = (re, last = true) => page.evaluate((src, l) => { const r = new RegExp(src, 'i'); const all = [...document.querySelectorAll('button, a, [role=button], [role=menuitem], [role=option], li, span')].filter((x) => r.test((x.innerText || '').trim()) && x.getBoundingClientRect().width > 0 && !x.disabled); const e = l ? all.pop() : all[0]; if (!e) return false; e.click(); return true; }, re.source, last);
const body = async (label, n = 1200) => { const t = await page.evaluate(() => ({ at: location.href, text: document.body.innerText.replace(/\s+/g, ' ') })); const i = t.text.lastIndexOf('User management'); console.log(label + ' ' + t.at.slice(0, 120) + ' :: ' + t.text.slice(Math.max(0, i), i + n)); };
try {
  await page.goto('https://www.bing.com/webmasters/home?siteUrl=' + site, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await wait(8000);
  console.log('menu click: ' + await clickText(/^user management$/, false));
  await wait(7000);
  await body('screen');
  if (add) {
    console.log('add-user click: ' + await clickText(/^add user$/));
    await wait(3000);
    const inputs = await page.$$('input[type=text], input[type=email], input:not([type])');
    const visible = [];
    for (const i of inputs) { const box = await i.boundingBox(); if (box && box.width > 0) visible.push(i); }
    console.log('inputs visible: ' + visible.length);
    const el = visible[visible.length - 1];
    if (el) {
      await el.click({ clickCount: 3 }); await el.type(add, { delay: 15 });
      await wait(800);
      await body('dialog', 700);
      fs.writeFileSync(process.env.TEMP + '/bing-user.png', await page.screenshot());
    }
  }
} finally { if (!add) await page.close().catch(() => {}); b.disconnect(); }
