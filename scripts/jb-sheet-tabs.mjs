#!/usr/bin/env node
// jb-sheet-tabs.mjs — read-only: lists the tab names of the jbnews sheet.
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const id = '18rEcErHG_PyVPy94ycAqSFLwXcXxtl-FXCoJkQ9tWpA';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const names = await 새탭에서('https://docs.google.com/spreadsheets/d/' + id + '/edit', async (c) => {
  await 자리잡기(c, { 최대: 60000 }); await wait(6000);
  return String(await 재기(c, '(() => JSON.stringify([...document.querySelectorAll(".docs-sheet-tab-name")].map((e) => e.textContent)))()', 30000));
});
console.log(names);
