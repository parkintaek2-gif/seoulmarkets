#!/usr/bin/env node
// bing-wmt-adduser.mjs — Bing Webmaster Tools (signed in, site verified): add one user as Administrator on a site and read the list back.
// usage: node scripts/bing-wmt-adduser.mjs <https://site/> <email>
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , site, email] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 240000 });
const page = await b.newPage();
const hit = (text, largest = false) => page.evaluate((t, big) => { const all = [...document.querySelectorAll('*')].filter((e) => (e.innerText || '').trim().toLowerCase() === t.toLowerCase() && e.getBoundingClientRect().width > 0).sort((a, z) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - z.getBoundingClientRect().width * z.getBoundingClientRect().height); const e = big ? all[all.length - 1] : all[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, text, largest);
const list = async () => (await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '))).split('Users and permissions')[1] || '';
try {
  await page.setViewport({ width: 1440, height: 1100 });
  await page.goto('https://www.bing.com/webmasters/usermgmt?siteUrl=' + site, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await wait(9000);
  const before = await list();
  if (before.includes(email)) { console.log('already listed: ' + email); }
  else {
    let p = await hit('Add user'); if (!p) throw new Error('no Add user button'); await page.mouse.click(p.x, p.y); await wait(3000);
    const box = await page.evaluateHandle(() => [...document.querySelectorAll('input')].find((e) => /email/i.test(e.placeholder || '') && e.getBoundingClientRect().width > 0) || null);
    const el = box.asElement(); if (!el) throw new Error('no email box');
    await el.click({ clickCount: 3 }); await el.type(email, { delay: 15 }); await wait(600);
    p = await hit('Select user role'); if (!p) throw new Error('no role dropdown'); await page.mouse.click(p.x, p.y); await wait(1500);
    const roles = await page.evaluate(() => [...document.querySelectorAll('[role=option], [role=menuitem], .ms-Dropdown-item, button')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => (e.innerText || '').trim()).filter((t) => /admin|read|write/i.test(t)).slice(0, 8));
    console.log('roles offered: ' + JSON.stringify(roles));
    // the word "Administrator" also appears in the user table: take the dropdown option only
    p = await page.evaluate(() => { const e = [...document.querySelectorAll('[role=option], .ms-Dropdown-item')].find((x) => (x.innerText || '').trim() === 'Administrator' && x.getBoundingClientRect().width > 0); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    if (!p) throw new Error('no Administrator option'); await page.mouse.click(p.x, p.y); await wait(1200);
    const chosen = await page.evaluate(() => { const e = [...document.querySelectorAll('[role=combobox], .ms-Dropdown')].find((x) => x.getBoundingClientRect().width > 0); return e ? (e.innerText || '').trim() : ''; });
    console.log('role chosen: ' + chosen);
    if (!/Administrator/.test(chosen)) throw new Error('role not chosen');
    fs.writeFileSync(process.env.TEMP + '/bing-adduser-before.png', await page.screenshot());
    p = await hit('Add'); if (!p) throw new Error('no Add button'); await page.mouse.click(p.x, p.y); await wait(7000);
  }
  await page.reload({ waitUntil: 'domcontentloaded' }); await wait(8000);
  const after = await list();
  console.log('listed now: ' + after.slice(0, 500));
  console.log(after.includes(email) ? 'OK ' + email + ' is on ' + site : 'NOT LISTED ' + email);
  fs.writeFileSync(process.env.TEMP + '/bing-adduser-after.png', await page.screenshot());
} finally { await page.close().catch(() => {}); b.disconnect(); }
