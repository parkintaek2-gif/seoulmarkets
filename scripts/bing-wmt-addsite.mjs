#!/usr/bin/env node
// bing-wmt-addsite.mjs — Bing Webmaster Tools (already signed in): add a site by hand and read the verification choices,
// or press "Verify" after the verification tag is live. Grants nothing on the Google side.
// usage: node scripts/bing-wmt-addsite.mjs <https://site> --start      type the site, press Add, print the verification screen
//        node scripts/bing-wmt-addsite.mjs <https://site> --verify     choose the meta-tag method and press Verify
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const site = process.argv[2];
const mode = process.argv.includes('--verify') ? 'verify' : 'start';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 240000 });
const page = await b.newPage();
const say = async (label) => { const t = await page.evaluate(() => ({ at: location.href, text: document.body.innerText.replace(/\s+/g, ' ') })); console.log(label + ' ' + t.at.slice(0, 110) + ' :: ' + t.text.slice(0, 1500)); return t; };
const clickText = (re, nth = 0) => page.evaluate((src, n) => { const r = new RegExp(src, 'i'); const all = [...document.querySelectorAll('button, a, [role=button], [role=tab], label, div[tabindex], span[tabindex]')].filter((x) => r.test((x.innerText || x.getAttribute('aria-label') || '').trim()) && x.getBoundingClientRect().width > 0 && !x.disabled); const e = all[n]; if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, re.source, nth);
try {
  await page.goto('https://www.bing.com/webmasters/home', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await wait(7000);
  // the manual box: an input that takes the site URL
  const typed = await page.evaluate(() => { const i = [...document.querySelectorAll('input[type=text], input[type=url], input:not([type])')].filter((e) => e.getBoundingClientRect().width > 0); return i.map((e) => (e.placeholder || e.getAttribute('aria-label') || e.name || '')).join(' | '); });
  console.log('inputs: ' + typed);
  const box = await page.evaluateHandle(() => [...document.querySelectorAll('input[type=text], input[type=url], input:not([type])')].filter((e) => e.getBoundingClientRect().width > 0 && /url|site|http/i.test((e.placeholder || '') + (e.getAttribute('aria-label') || '') + (e.name || ''))).pop() || null);
  const el = box.asElement();
  if (mode === 'verify') {
    // the site is already listed: open its "Verify now", choose the meta-tag method, press that method's Verify
    console.log('verify-now click: ' + await clickText(/^verify now$/));
    await wait(6000);
    console.log('meta option click: ' + await clickText(/HTML Meta Tag/));
    await wait(3000);
    const n = await page.evaluate(() => [...document.querySelectorAll('button, [role=button]')].filter((x) => /^verify$/i.test((x.innerText || '').trim()) && x.getBoundingClientRect().width > 0 && !x.disabled).length);
    console.log('verify buttons visible: ' + n);
    console.log('verify click: ' + await clickText(/^verify$/, Math.max(0, n - 1)));
    await wait(14000);
    await say('after verify');
    fs.writeFileSync(process.env.TEMP + '/bing-add.png', await page.screenshot());
  } else if (!el) { await say('no manual box'); fs.writeFileSync(process.env.TEMP + '/bing-add.png', await page.screenshot()); }
  else {
    await el.click({ clickCount: 3 }); await el.type(site, { delay: 15 });
    await wait(800);
    console.log('add click: ' + await clickText(/^add$/));
    await wait(9000);
    const s = await say('after add');
    const tag = await page.evaluate(() => { const m = document.body.innerHTML.match(/msvalidate\.01[^>]{0,40}content=(?:&quot;|")([A-F0-9]{20,40})/i) || document.body.innerText.match(/content="([A-F0-9]{20,40})"/i); return m ? m[1] : ''; });
    console.log('meta code on screen: ' + (tag || '(not visible yet)'));
    if (!tag || mode === 'verify') {
      console.log('meta option click: ' + await clickText(/HTML Meta Tag|meta tag/));
      await wait(3000);
      const tag2 = await page.evaluate(() => { const t = document.body.innerText + ' ' + [...document.querySelectorAll('input, textarea')].map((e) => e.value).join(' '); const m = t.match(/content="([A-F0-9]{20,40})"/i); return m ? m[1] : ''; });
      console.log('meta code: ' + (tag2 || '(none)'));
    }
    if (mode === 'verify') {
      console.log('verify click: ' + await clickText(/^verify$/, 0));
      await wait(12000);
      await say('after verify');
    }
    fs.writeFileSync(process.env.TEMP + '/bing-add.png', await page.screenshot());
  }
} finally { await page.close().catch(() => {}); b.disconnect(); }
