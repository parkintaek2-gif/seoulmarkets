#!/usr/bin/env node
// jb-sheet-tab-look.mjs — read-only: prints every row of one tab of the jbnews sheet. usage: node scripts/jb-sheet-tab-look.mjs "<tab name>" [headers=0]
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const id = '18rEcErHG_PyVPy94ycAqSFLwXcXxtl-FXCoJkQ9tWpA';
const tab = process.argv[2]; const headers = process.argv[3] || '0';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rows = await 새탭에서('https://docs.google.com/spreadsheets/d/' + id + '/gviz/tq?tqx=out:html&headers=' + headers + '&sheet=' + encodeURIComponent(tab), async (c) => {
  await 자리잡기(c, { 최대: 60000 }); await wait(3000);
  return JSON.parse(String(await 재기(c, '(() => JSON.stringify([...document.querySelectorAll("table tr")].map((tr) => [...tr.children].map((td) => td.textContent.trim()))))()', 60000)));
});
console.log('rows ' + rows.length);
for (const r of rows) console.log(r.join(' | '));
