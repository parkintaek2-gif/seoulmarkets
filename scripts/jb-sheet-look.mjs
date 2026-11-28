#!/usr/bin/env node
// jb-sheet-look.mjs — read-only: prints the first rows of the jbnews "기사-보도자료" sheet exactly as the daily tool receives them.
// usage: node scripts/jb-sheet-look.mjs [rows=4]
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const n = Number(process.argv[2] || 4);
const id = '18rEcErHG_PyVPy94ycAqSFLwXcXxtl-FXCoJkQ9tWpA';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rows = await 새탭에서('https://docs.google.com/spreadsheets/d/' + id + '/gviz/tq?tqx=out:html&headers=' + (process.env.GVIZ_HEADERS || '0') + '&range=' + (process.env.GVIZ_RANGE || '') + '&sheet=' + encodeURIComponent('기사-보도자료'), async (c) => {
  await 자리잡기(c, { 최대: 60000 }); await wait(3000);
  return JSON.parse(String(await 재기(c, `(() => JSON.stringify([...document.querySelectorAll('table tr')].map((tr) => [...tr.children].map((td) => td.textContent.trim()))))()`, 60000)));
});
console.log('rows ' + rows.length + ' · columns in row 1: ' + (rows[1] || []).length);
for (let i = 0; i < Math.min(n + 1, rows.length); i += 1) console.log(i + ': ' + JSON.stringify(rows[i]));
console.log('last: ' + JSON.stringify(rows[rows.length - 1]));
