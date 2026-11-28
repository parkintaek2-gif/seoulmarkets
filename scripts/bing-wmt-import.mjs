#!/usr/bin/env node
// bing-wmt-import.mjs — in Bing Webmaster Tools (already signed in), starts "Import from Google Search Console" and walks the Google consent
// with the account already signed in to this Chrome profile. No password is typed. Prints every screen it passes; stops on anything unexpected.
// usage: node scripts/bing-wmt-import.mjs [--look]      --look only prints the current Bing screen
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const account = 'admin@klifedesign.net';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 240000 });
const page = await b.newPage();
const opened = [];
b.on('targetcreated', async (t) => { try { const p = await t.page(); if (p && p !== page) opened.push(p); } catch { /* not a page */ } });
const say = async (p, label) => { const t = await p.evaluate(() => ({ at: location.href, text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 900) })).catch(() => ({ at: '(closed)', text: '' })); console.log(label + ' ' + t.at.slice(0, 100) + ' :: ' + t.text.slice(0, 700)); return t; };
const clickText = (p, re) => p.evaluate((src) => { const r = new RegExp(src, 'i'); const e = [...document.querySelectorAll('button, a, [role=button], div[tabindex], li[role=link], div[data-identifier], input[type=submit]')].find((x) => r.test((x.innerText || x.value || x.getAttribute('aria-label') || x.getAttribute('data-identifier') || '').trim()) && x.getBoundingClientRect().width > 0 && !x.disabled); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, re.source);
try {
  await page.goto('https://www.bing.com/webmasters/home', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await wait(7000);
  const first = await say(page, 'bing');
  if (!process.argv.includes('--look')) {
    console.log('import click: ' + await clickText(page, /^import$/));
    await wait(5000);
    await say(page, 'after import');
    console.log('continue click: ' + await clickText(page, /^continue$/));
    await wait(8000);
    for (let step = 0; step < 6; step += 1) {
      const pop = opened.filter((p) => !p.isClosed()).pop();
      if (!pop) break;
      const s = await say(pop, 'google ' + step);
      if (!/accounts\.google\.com/.test(s.at)) break;
      if (/비밀번호 입력|Enter your password/i.test(s.text)) { console.log('STOP password asked'); break; }
      if (/계정을 선택|Choose an account/i.test(s.text)) { console.log('  account: ' + await clickText(pop, new RegExp(account.replace(/[.@]/g, '\\$&')))); await wait(7000); continue; }
      // tick every unchecked permission box, then continue
      const ticked = await pop.evaluate(() => { let n = 0; for (const c of document.querySelectorAll('input[type=checkbox]')) { if (!c.checked && !c.disabled) { c.click(); n += 1; } } return n; });
      console.log('  boxes ticked: ' + ticked);
      const went = await clickText(pop, /^(계속|Continue|허용|Allow)$/);
      console.log('  continue: ' + went);
      if (!went) break;
      await wait(8000);
    }
    await wait(8000);
    await say(page, 'bing after consent');
    fs.writeFileSync((process.env.TEMP || '.') + '/bing-wmt-import.png', await page.screenshot());
  } else if (first) fs.writeFileSync((process.env.TEMP || '.') + '/bing-wmt-import.png', await page.screenshot());
} finally { for (const p of opened) { if (!p.isClosed() && p !== page) await p.close().catch(() => {}); } await page.close().catch(() => {}); b.disconnect(); }
