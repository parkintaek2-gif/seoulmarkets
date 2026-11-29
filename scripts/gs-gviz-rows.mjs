#!/usr/bin/env node
// gs-gviz-rows.mjs — read-only: prints the first rows of one tab of a Google Sheet, cell by cell.
// usage: node scripts/gs-gviz-rows.mjs <sheet id> <tab name> [rows=6]
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , id, tab, n = '6'] = process.argv;
await 새탭에서('https://docs.google.com/spreadsheets/d/' + id + '/gviz/tq?tqx=out:html&headers=' + (process.env.GH || '0') + '&sheet=' + encodeURIComponent(tab), async (c) => {
  await 자리잡기(c, { 최대: 60000 }); await wait(3000);
  const rows = JSON.parse(String(await 재기(c, '(() => JSON.stringify([...document.querySelectorAll("table tr")].map((tr) => [...tr.children].map((td) => td.textContent.trim()))))()', 60000)));
  console.log('rows ' + rows.length);
  for (const r of rows.slice(0, Number(n))) console.log(r.map((x) => x || '·').join(' | '));
  console.log('…'); for (const r of rows.slice(-3)) console.log(r.map((x) => x || '·').join(' | '));
});
