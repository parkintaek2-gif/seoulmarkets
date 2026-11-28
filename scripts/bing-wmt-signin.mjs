#!/usr/bin/env node
// bing-wmt-signin.mjs — opens Bing Webmaster Tools and signs in with the Google account already signed in to this Chrome profile.
// No password is typed or read. Stops and reports if a password, a security check or an unexpected screen appears.
// usage: node scripts/bing-wmt-signin.mjs [--google-account admin@klifedesign.net]
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const account = process.argv.includes('--google-account') ? process.argv[process.argv.indexOf('--google-account') + 1] : 'admin@klifedesign.net';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 240000 });
const page = await b.newPage();
const opened = [];
b.on('targetcreated', async (t) => { try { const p = await t.page(); if (p && p !== page) opened.push(p); } catch { /* not a page */ } });
const say = async (p, label) => { const t = await p.evaluate(() => ({ at: location.href, text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 400) })).catch(() => ({ at: '(closed)', text: '' })); console.log(label + ' ' + t.at.slice(0, 110) + ' :: ' + t.text.slice(0, 260)); return t; };
const clickText = (p, re) => p.evaluate((src) => { const r = new RegExp(src, 'i'); const e = [...document.querySelectorAll('button, a, [role=button], div[tabindex], li[role=link], div[data-identifier]')].find((x) => r.test((x.innerText || x.getAttribute('aria-label') || x.getAttribute('data-identifier') || '').trim()) && x.getBoundingClientRect().width > 0); if (!e) return false; e.click(); return true; }, re.source);
try {
  await page.goto('https://www.bing.com/webmasters/about', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await wait(5000);
  console.log('sign-in click: ' + await clickText(page, /^sign in$/));
  await wait(5000);
  await say(page, 'after sign-in click');
  const g = await page.evaluate(() => { const e = [...document.querySelectorAll('*')].filter((x) => (x.innerText || '').trim() === 'Google' && x.getBoundingClientRect().width > 0).sort((a, z) => a.getBoundingClientRect().width - z.getBoundingClientRect().width)[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  if (g) await page.mouse.click(g.x, g.y);
  else {
    // the chooser is drawn inside a frame the page script cannot read: click where the Google row sits (second row of the centred dialog)
    const w = await page.evaluate(() => window.innerWidth);
    await page.mouse.click(w / 2, 337);
  }
  console.log('google option click: ' + (g ? 'by text' : 'by position'));
  await wait(8000);
  const pop = opened.find((p) => !p.isClosed()) || page;
  let s = await say(pop, 'google screen');
  if (/accounts\.google\.com/.test(s.at)) {
    console.log('account click: ' + await clickText(pop, new RegExp(account.replace(/[.@]/g, '\\$&'))));
    await wait(8000);
    s = await say(pop, 'after account');
    if (!pop.isClosed() && /accounts\.google\.com/.test(s.at) && /계속|Continue|허용|Allow/.test(s.text) && !/비밀번호|password/i.test(s.text)) {
      console.log('continue click: ' + await clickText(pop, /^(계속|Continue|허용|Allow)$/));
      await wait(9000);
      await say(pop, 'after continue');
    }
  }
  await wait(4000);
  const end = await say(page, 'bing page now');
  fs.writeFileSync((process.env.TEMP || '.') + '/bing-wmt.png', await page.screenshot());
  console.log('signed in: ' + (/webmasters\/(home|welcome|addsite|sites)/.test(end.at) || /Add a site|Import|사이트 추가|My Sites/i.test(end.text)));
} finally { for (const p of opened) { if (!p.isClosed() && p !== page) await p.close().catch(() => {}); } await page.close().catch(() => {}); b.disconnect(); }
