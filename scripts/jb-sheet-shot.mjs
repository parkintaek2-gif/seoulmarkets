#!/usr/bin/env node
// jb-sheet-shot.mjs — read-only: opens the jbnews sheet, moves to a cell so that area is on screen, saves a screenshot.
// usage: node scripts/jb-sheet-shot.mjs <cell> <out.png>
import fs from 'node:fs';
import { 새탭에서, 자리잡기 } from './lib/cdp.mjs';
import { 시트손 } from './lib/gs-type.mjs';
const id = '18rEcErHG_PyVPy94ycAqSFLwXcXxtl-FXCoJkQ9tWpA', gid = process.env.JB_GID || '1747466165';
const [, , cell, out] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await 새탭에서('https://docs.google.com/spreadsheets/d/' + id + '/edit#gid=' + gid, async (c) => {
  const h = 시트손(c);
  await 자리잡기(c, { 최대: 60000 }); await wait(9000);
  await c.보내기('Page.bringToFront', {}).catch(() => {});
  await c.보내기('Emulation.setDeviceMetricsOverride', { width: 1100, height: 1300, deviceScaleFactor: 1, mobile: false });
  await wait(2500);
  console.log(JSON.stringify(await h.go(cell)));
  await wait(2000);
  const p = await c.보내기('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(out, Buffer.from(p.data, 'base64'));
  await c.보내기('Emulation.clearDeviceMetricsOverride', {}).catch(() => {});
});
