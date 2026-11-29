#!/usr/bin/env node
// gs-tab-names.mjs — read-only: prints the tab names of a Google Sheet (opens it in a new tab, closes it).
// usage: node scripts/gs-tab-names.mjs <sheet id>
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await 새탭에서('https://docs.google.com/spreadsheets/d/' + process.argv[2] + '/edit', async (c) => {
  await 자리잡기(c, { 최대: 60000 }); await wait(6000);
  console.log(String(await 재기(c, '(() => JSON.stringify([...document.querySelectorAll(".docs-sheet-tab-name")].map((e) => e.textContent)))()', 30000)));
});
