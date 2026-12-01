#!/usr/bin/env node
// jb-sheet-fix-cell.mjs — jbnews "기사-보도자료" sheet: put given values into given cells one by one, reading each cell before and after.
// Used to repair a cell the daily tool wrote wrongly. usage: node scripts/jb-sheet-fix-cell.mjs A8=나경화 C8=7 [--dry]
import { 새탭에서, 자리잡기 } from './lib/cdp.mjs';
import { 시트손 } from './lib/gs-type.mjs';
const id = '18rEcErHG_PyVPy94ycAqSFLwXcXxtl-FXCoJkQ9tWpA', gid = process.env.JB_GID || '1747466165', tab = process.env.JB_TAB || '기사-보도자료';   // JB_GID + JB_TAB: another tab of the same sheet
const dry = process.argv.includes('--dry');
const jobs = process.argv.slice(2).filter((a) => /^[A-Z]{1,2}\d+=/.test(a)).map((a) => { const i = a.indexOf('='); return { cell: a.slice(0, i), value: a.slice(i + 1) }; });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
await 새탭에서('https://docs.google.com/spreadsheets/d/' + id + '/edit#gid=' + gid, async (c) => {
  const h = 시트손(c);
  await 자리잡기(c, { 최대: 60000 }); await wait(9000);
  await c.보내기('Page.bringToFront', {}).catch(() => {});
  for (const j of jobs) {
    const col = j.cell.match(/^[A-Z]+/)[0], row = Number(j.cell.match(/\d+$/)[0]);
    const before = await h.go(j.cell);
    console.log(j.cell + ' before: tab=' + before.tab + ' box=' + before.box + ' value=' + JSON.stringify(before.bar));
    if (before.tab !== tab || before.box !== j.cell) { console.log('  STOP not on the cell'); bad += 1; continue; }
    if (dry) continue;
    await wait(600);
    const r = await h.typeDown(col, row, [j.value], tab);
    await wait(500);
    const after = await h.go(j.cell);
    const ok = after.bar === String(j.value);
    console.log('  typed ' + JSON.stringify(r) + ' · after value=' + JSON.stringify(after.bar) + (ok ? ' OK' : ' MISMATCH'));
    if (!ok) bad += 1;
    await wait(800);
  }
  await wait(5000);
});
process.exit(bad ? 1 : 0);
