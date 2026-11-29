#!/usr/bin/env node
// jb-sheet-year-sync.mjs — copies one month's per-reporter counts from the monthly tab ("11월~ 기사량") into the yearly tab
// ("기사량=지역+보도자료 후"): 전체, 보도자료 and 일반 (= 전체 − 보도자료; the yearly tab holds 일반 as a typed value, not a formula).
// boss 2026-11-29: "11월 거는 두 군데 같이 수정해". Before typing, the reporter name in column B of that row is checked; a mismatch skips the reporter.
// usage: node scripts/jb-sheet-year-sync.mjs <month 1-12> [--write]     (without --write it only prints the plan)
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
import { 시트손 } from './lib/gs-type.mjs';
const id = '18rEcErHG_PyVPy94ycAqSFLwXcXxtl-FXCoJkQ9tWpA', yearGid = '1129682248', yearTab = '기사량=지역+보도자료 후', monthTab = '11월~ 기사량';
const month = Number(process.argv[2]); const write = process.argv.includes('--write');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const table = (tab, headers) => 새탭에서('https://docs.google.com/spreadsheets/d/' + id + '/gviz/tq?tqx=out:html&headers=' + headers + '&sheet=' + encodeURIComponent(tab), async (c) => {
  await 자리잡기(c, { 최대: 60000 }); await wait(3000);
  return JSON.parse(String(await 재기(c, '(() => JSON.stringify([...document.querySelectorAll("table tr")].map((tr) => [...tr.children].map((td) => td.textContent.trim()))))()', 60000)));
});
const num = (x) => (x === '' || x === undefined ? null : Number(String(x).split(',').join('')));
// monthly tab: with headers=2 the first row is the labels joined with the first data row, e.g. "11월 전체 69"
const m = await table(monthTab, 2);
const head = m[0] || []; const allCol = head.findIndex((x) => x.startsWith(month + '월 전체')), pressCol = head.findIndex((x) => x.startsWith(month + '월 보도자료'));
if (allCol < 0 || pressCol < 0) { console.log('STOP: month columns not found in the monthly tab: ' + head.join(' | ')); process.exit(1); }
const want = new Map();
const firstName = head[0].split(' ').pop(); want.set(firstName, { all: num(head[allCol].split(' ').pop()), press: head[pressCol].split(' ').length > 2 ? num(head[pressCol].split(' ').pop()) : null });
for (const r of m.slice(1)) if (r[0] && r[0] !== '합계') want.set(r[0], { all: num(r[allCol]), press: num(r[pressCol]) });
// yearly tab: sheet row = table row + 1; column D is January
const y = await table(yearTab, 0); const col = String.fromCharCode(67 + month); const ci = 2 + month;
const plan = [];
for (let i = 0; i < y.length; i++) {
  const r = y[i]; if (r[2] !== '전체' || !r[1]) continue; const w = want.get(r[1]); if (!w || w.all === null) continue;
  const now = [num(r[ci]), num((y[i + 1] || [])[ci]), num((y[i + 2] || [])[ci])]; const to = [w.all, w.press, w.all - (w.press || 0)];
  if (now[0] === to[0] && now[1] === to[1] && now[2] === to[2]) continue;
  plan.push({ name: r[1], row: i + 1, now, to });
}
console.log('monthly tab reporters ' + want.size + ' · column ' + col + ' · rows to change ' + plan.length);
for (const p of plan) console.log(p.name + ' | ' + col + p.row + ' | ' + p.now.map((x) => x === null ? '-' : x).join('/') + ' -> ' + p.to.map((x) => x === null ? '-' : x).join('/'));
if (!write || !plan.length) process.exit(0);
let bad = 0;
await 새탭에서('https://docs.google.com/spreadsheets/d/' + id + '/edit#gid=' + yearGid, async (c) => {
  const h = 시트손(c);
  await 자리잡기(c, { 최대: 60000 }); await wait(7000);
  await c.보내기('Page.bringToFront', {}).catch(() => {});
  const hd = await h.go(col + '2'); if (hd.tab !== yearTab || hd.bar !== month + '월') { console.log('STOP: ' + col + '2 is not the month header (' + hd.tab + ' ' + hd.bar + ')'); bad++; return; }
  for (const p of plan) {
    const nm = await h.go('B' + p.row); if (nm.tab !== yearTab || nm.bar !== p.name) { console.log('SKIP ' + p.name + ': B' + p.row + ' holds ' + nm.bar); bad++; continue; }
    const cells = [[p.row, p.to[0], p.now[0]], [p.row + 1, p.to[1], p.now[1]], [p.row + 2, p.to[2], p.now[2]]].filter((x) => x[1] !== null && (x[1] !== x[2] || x[0] === p.row + 2));
    for (const [row, v] of cells) {
      if (row === p.row + 2) { const cur = await h.go(col + row); if (cur.bar === String(v) || String(cur.bar).startsWith("=")) continue; } // a formula there has already followed the two cells above
      const r = await h.typeDown(col, row, [v], yearTab); await wait(1800);
      let back = await h.go(col + row); let after = await h.go('B' + p.row); if (after.box !== 'B' + p.row || after.bar !== p.name) { await wait(1500); back = await h.go(col + row); await wait(500); after = await h.go('B' + p.row); } // one slow landing is re-read before it counts as a problem
      if (!r.ok || back.bar !== String(v) || after.bar !== p.name) { console.log('BAD ' + p.name + ' ' + col + row + ': typed ' + v + ', reads ' + back.bar + ', name cell ' + after.bar + (r.why ? ' · ' + r.why : '')); bad++; return; }
    }
    console.log('ok ' + p.name + ' ' + p.to.map((x) => x === null ? '-' : x).join('/'));
  }
});
console.log(bad ? 'FINISHED WITH ' + bad + ' PROBLEM(S)' : 'all written');
process.exit(bad ? 1 : 0);
