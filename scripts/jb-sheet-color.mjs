#!/usr/bin/env node
// jb-sheet-color.mjs — jbnews "기사-보도자료" sheet: red text for reporters whose monthly "일반" count is over 70 (boss, 2026-11-29).
// Reads the sheet values first (gviz), then colours the month's 전체 and 일반 cells of every row over the limit. Numbers are not touched.
// usage: node scripts/jb-sheet-color.mjs [--dry] [--shot out.png]      extra cells: --red B9 D9   --black B9
import fs from 'node:fs';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
import { 시트손 } from './lib/gs-type.mjs';
const id = '18rEcErHG_PyVPy94ycAqSFLwXcXxtl-FXCoJkQ9tWpA', gid = process.env.JB_GID || '1747466165', tab = process.env.JB_TAB || '11월~ 기사량';
const LIMIT = 70;
const dry = process.argv.includes('--dry');
const shot = process.argv.includes('--shot') ? process.argv[process.argv.indexOf('--shot') + 1] : '';
const listAfter = (flag) => { const i = process.argv.indexOf(flag); const out = []; if (i > 0) for (const a of process.argv.slice(i + 1)) { if (!/^[A-Z]{1,2}\d+$/.test(a)) break; out.push(a); } return out; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rows = await 새탭에서('https://docs.google.com/spreadsheets/d/' + id + '/gviz/tq?tqx=out:html&headers=0&sheet=' + encodeURIComponent(tab), async (c) => {
  await 자리잡기(c, { 최대: 60000 }); await wait(3000);
  return JSON.parse(String(await 재기(c, `(() => JSON.stringify([...document.querySelectorAll('table tr')].map((tr) => [...tr.children].map((td) => td.textContent.trim()))))()`, 60000)));
});
// gviz row 0 is its own header line; sheet row n is rows[n]. Columns: A name, B/C/D = month 1 all/press/general, E/F/G = month 2.
const head = rows.findIndex((r) => r[0] === '기자명');
const only = !!process.env.JB_ONLY_LIST; // another tab: colour only the cells given on the command line
if (head < 0 && !only) { console.log('STOP no header row'); process.exit(1); }
const red = listAfter('--red'), black = listAfter('--black');
const names = [];
for (let i = head + 1; !only && i < rows.length; i++) {
  const r = rows[i]; if (!r[0] || r[0] === '합계') continue;
  const sheetRow = i - head + 1;
  for (const [all, gen] of [['B', 3], ['E', 6]]) {
    const v = Number(String(r[gen] || '').replace(/,/g, ''));
    if (r[gen] !== '' && Number.isFinite(v) && v > LIMIT) { red.push(all + sheetRow, 'ABCDEFG'[gen] + sheetRow); names.push(r[0] + ' ' + v); }
  }
}
console.log('over ' + LIMIT + ': ' + (names.join(' · ') || 'none'));
console.log('red cells: ' + red.join(' ') + (black.length ? ' | black cells: ' + black.join(' ') : ''));
if (dry) process.exit(0);
let bad = 0;
await 새탭에서('https://docs.google.com/spreadsheets/d/' + id + '/edit#gid=' + gid, async (c) => {
  const h = 시트손(c);
  await 자리잡기(c, { 최대: 60000 }); await wait(9000);
  await c.보내기('Page.bringToFront', {}).catch(() => {});
  const click = async (x, y) => { for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) { await c.보내기('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 }); await wait(120); } };
  const find = (re) => 재기(c, `(() => { const e = [...document.querySelectorAll('[aria-label]')].find((x) => ${re}.test((x.getAttribute('aria-label') || '').trim()) && x.getBoundingClientRect().width > 0); if (!e) return ''; const r = e.getBoundingClientRect(); return JSON.stringify({ x: r.x + r.width / 2, y: r.y + r.height / 2 }); })()`, 20000);
  for (const [cells, re, word] of [[red, '/^(빨간색|red)$/i', 'red'], [black, '/^(검은색|black)$/i', 'black']]) {
    for (const cell of cells) {
      const s = await h.go(cell);
      if (s.tab !== tab || s.box !== cell) { console.log(cell + ' STOP not on the cell'); bad += 1; continue; }
      const b = String(await find('/^(텍스트 색상|Text color)$/i'));
      if (!b) { console.log(cell + ' STOP no colour button'); bad += 1; continue; }
      const bp = JSON.parse(b); await click(bp.x, bp.y); await wait(900);
      const sw = String(await find(re));
      if (!sw) { console.log(cell + ' STOP no swatch'); bad += 1; continue; }
      const sp = JSON.parse(sw); await click(sp.x, sp.y); await wait(700);
      const after = await h.go(cell);
      console.log(cell + ' ' + word + ' · value kept: ' + (after.bar === s.bar ? 'yes' : 'NO ' + JSON.stringify(after.bar)));
      if (after.bar !== s.bar) bad += 1;
    }
  }
  await h.go('A1'); await wait(3000);
  if (shot) { const p = await c.보내기('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(shot, Buffer.from(p.data, 'base64')); console.log('shot ' + shot); }
  await wait(3000);
});
process.exit(bad ? 1 : 0);
