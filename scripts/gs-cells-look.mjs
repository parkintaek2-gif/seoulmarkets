#!/usr/bin/env node
// gs-cells-look.mjs — read-only: goes to cells of one tab (by gid) and prints what the formula bar shows. Types nothing.
// usage: node scripts/gs-cells-look.mjs <sheet id> <gid> <cell> [cell…]
import { 새탭에서, 자리잡기 } from './lib/cdp.mjs';
import { 시트손 } from './lib/gs-type.mjs';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , id, gid, ...cells] = process.argv;
await 새탭에서('https://docs.google.com/spreadsheets/d/' + id + '/edit#gid=' + gid, async (c) => {
  const h = 시트손(c);
  await 자리잡기(c, { 최대: 60000 }); await wait(7000);
  await c.보내기('Page.bringToFront', {}).catch(() => {});
  for (const cell of cells) { const s = await h.go(cell); console.log(cell + ' | tab ' + s.tab + ' | box ' + s.box + ' | bar ' + JSON.stringify(s.bar)); }
});
