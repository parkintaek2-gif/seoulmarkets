#!/usr/bin/env node
// bing-wmt-addsite2.mjs — Bing Webmaster Tools when a site already exists: open the site picker, choose "Add a site",
// add the new site by hand and verify it with the HTML meta tag that is already live on that site.
// usage: node scripts/bing-wmt-addsite2.mjs <https://newsite>
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const site = process.argv[2];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 240000 });
const page = await b.newPage();
const clickText = (re, last = false) => page.evaluate((src, l) => { const r = new RegExp(src, 'i'); const all = [...document.querySelectorAll('button, a, [role=button], [role=menuitem], [role=option], [role=combobox], li, div[tabindex], span[tabindex]')].filter((x) => r.test((x.innerText || x.getAttribute('aria-label') || '').trim()) && x.getBoundingClientRect().width > 0 && !x.disabled); const e = l ? all[all.length - 1] : all[0]; if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, re.source, last);
const text = async (n = 900) => (await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '))).slice(0, n);
const shot = async (name) => fs.writeFileSync(process.env.TEMP + '/' + name, await page.screenshot());
try {
  await page.goto('https://www.bing.com/webmasters/home', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await wait(8000);
  console.log('picker click: ' + await clickText(/^klifemap\.ai\/?$/));
  await wait(2500);
  await shot('bing-picker.png');
  console.log('add-a-site click: ' + await clickText(/add a site|add site/i, true));
  await wait(5000);
  console.log('screen: ' + (await text(500)));
  const inputs = await page.$$('input[type=text], input[type=url], input:not([type])');
  let el = null;
  for (const i of inputs) { const ph = await i.evaluate((e) => (e.placeholder || '') + ' ' + (e.getAttribute('aria-label') || '')); const box = await i.boundingBox(); if (box && box.width > 0 && /site url|enter your site/i.test(ph)) el = i; }
  console.log('manual box found: ' + !!el);
  if (el) {
    await el.click({ clickCount: 3 }); await el.type(site, { delay: 15 });
    await wait(800);
    console.log('add click: ' + await clickText(/^add$/, true));
    await wait(9000);
    console.log('meta option click: ' + await clickText(/HTML Meta Tag/));
    await wait(3000);
    const n = await page.evaluate(() => [...document.querySelectorAll('button, [role=button]')].filter((x) => /^verify$/i.test((x.innerText || '').trim()) && x.getBoundingClientRect().width > 0 && !x.disabled).length);
    console.log('verify buttons visible: ' + n + ' · verify click: ' + await clickText(/^verify$/, true));
    await wait(14000);
    const t = await page.evaluate(() => ({ at: location.href, text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300) }));
    console.log('after verify: ' + t.at + ' :: ' + t.text);
  }
  await shot('bing-add2.png');
} finally { await page.close().catch(() => {}); b.disconnect(); }
