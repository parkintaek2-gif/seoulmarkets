#!/usr/bin/env node
// kwp-look.mjs — read-only look at a Google Ads Keyword Planner page in Chrome 9222 (new tab, closed at the end): prints the final address, title and visible text, saves a screenshot.
// usage: node scripts/kwp-look.mjs <url> <out.png>
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , url, out] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: process.env.CDP_ROOT || 'http://127.0.0.1:9222', defaultViewport: null });
const p = await b.newPage();
try {
  await p.setViewport({ width: 1400, height: 950 });
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await wait(12000);
  console.log('url ' + p.url().replace(/[?&](ocid|euid|__u|uscid|__c|authuser)=[^&]*/g, '').slice(0, 160));
  console.log('title ' + (await p.title()));
  console.log((await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 900))).replace(/[\w.+-]+@[\w.-]+/g, '(mail)'));
  if (out) await p.screenshot({ path: out });
} finally { await p.close().catch(() => {}); b.disconnect(); }
