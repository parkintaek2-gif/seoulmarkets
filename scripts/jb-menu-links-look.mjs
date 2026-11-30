#!/usr/bin/env node
// jb-menu-links-look.mjs — read-only: opens a CMS page and prints the menu links whose text or address matches a pattern; with --text prints page text matching a second pattern.
// usage: node scripts/jb-menu-links-look.mjs <cms url> <link pattern> [--text <pattern>]
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const [, , url, pat] = process.argv;
const ti = process.argv.indexOf('--text'); const tpat = ti > 0 ? process.argv[ti + 1] : '';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await 새탭에서(url, async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await wait(3000);
  const out = await 재기(c, `(() => { const re = new RegExp(${JSON.stringify(pat)}, 'i'); const links = [...document.querySelectorAll('a[href]')].filter((a) => re.test(a.innerText + ' ' + a.getAttribute('href'))).map((a) => a.innerText.trim().replace(/\s+/g, ' ').slice(0, 30) + ' -> ' + a.getAttribute('href')).slice(0, 25); const t = ${JSON.stringify(tpat)} ? (document.body.innerText.match(new RegExp('.{0,80}(' + ${JSON.stringify(tpat)} + ').{0,120}', 'g')) || []).slice(0, 6).map((s) => s.replace(/\s+/g, ' ')) : []; return JSON.stringify({ title: document.title, links, text: t }, null, 1); })()`, 20000);
  console.log(out);
});
