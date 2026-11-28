#!/usr/bin/env node
// jb-slot-latest-run.mjs — reads what the latest run of a scheduled round (jbnews Claude account) wrote. Read-only.
// Opens the scheduled-task page, finds the newest session link in the sidebar whose name matches, opens it and prints the assistant messages.
// usage: node scripts/jb-slot-latest-run.mjs <trigger id> "<sidebar name part, e.g. 스포츠 11시>" [out.txt]
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , trig, name, out] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 240000 });
const page = await b.newPage();
try {
  await page.goto('https://claude.ai/scheduled-task/' + trig, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await wait(9000);
  const links = await page.evaluate((n) => [...document.querySelectorAll('a[href]')].filter((a) => (a.textContent || '').includes(n)).map((a) => ({ href: a.href, text: (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) })), name);
  console.log('links matching: ' + links.length);
  for (const l of links.slice(0, 6)) console.log('  ' + l.text + ' -> ' + l.href);
  // the run history rows are not links: click the top row ("오늘 … · 수동" or a dated row) and follow where the page goes
  const row = await page.evaluate(() => {
    const isRow = (t) => /^(오늘|어제|\d+월 \d+일)\s*(오전|오후)\s*\d+:\d+/.test(t.trim()) && !/다음 실행/.test(t);
    const all = [...document.querySelectorAll('*')].filter((e) => isRow(e.textContent || '') && ![...e.children].some((c) => isRow(c.textContent || '')));
    const top = all.map((e) => ({ e, r: e.getBoundingClientRect() })).filter((s) => s.r.width > 0).sort((a, z) => a.r.y - z.r.y)[0];
    if (!top) return null;
    top.e.scrollIntoView({ block: 'center' });
    const r = top.e.getBoundingClientRect();
    return { text: top.e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40), x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  console.log('top history row: ' + JSON.stringify(row));
  const first = row ? { href: '' } : null;
  if (!first) { console.log('STOP no history row'); } else {
    await page.mouse.click(row.x, row.y);
    await wait(15000);
    const r = await page.evaluate(() => {
      const msgs = [...document.querySelectorAll('[data-testid="assistant-message"], .font-claude-message, [data-is-streaming]')].map((e) => e.innerText || '');
      return { at: location.href, title: document.title, n: msgs.length, msgs, body: document.body.innerText.slice(-6000) };
    });
    console.log('at ' + r.at + ' · ' + r.title + ' · messages ' + r.n);
    const text = r.n ? r.msgs.join('\n\n=====\n\n') : r.body;
    if (out) fs.writeFileSync(out, text, 'utf8');
    console.log(text.slice(-3500));
  }
} finally { await page.close().catch(() => {}); b.disconnect(); }
