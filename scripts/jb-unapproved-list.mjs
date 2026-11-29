#!/usr/bin/env node
// jb-unapproved-list.mjs — read-only: reads the CMS approval screen and prints its rows (article number, text), plus the screen's filter fields.
// usage: node scripts/jb-unapproved-list.mjs [extra query string, e.g. "&sc_recognition=C"]
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const url = 'https://cms.jbnews.com/news/adminArticleIntegrationRecognition.html?sc_area=RW' + (process.argv[2] || '');
await 새탭에서(url, async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await wait(4000);
  const code = '(() => { const sel = [...document.querySelectorAll("select")].map((e) => "select " + e.name + ": " + [...e.options].map((o) => o.value + "=" + o.textContent.trim() + (o.selected ? "*" : "")).join(", ").slice(0, 260)); const rows = [...document.querySelectorAll("tr[data-article_idxno]")].map((tr) => tr.getAttribute("data-article_idxno") + " | " + tr.textContent.split(String.fromCharCode(10)).map((x) => x.trim()).filter(Boolean).join(" / ").slice(0, 200)); const t = document.body.textContent; const i = t.indexOf("전체"); return JSON.stringify({ sel, rows, total: i >= 0 ? t.slice(i, i + 30).split(String.fromCharCode(10)).join(" ") : null, at: location.href }); })()';
  const r = JSON.parse(String(await 재기(c, code, 30000)));
  console.log(r.at + ' · ' + r.total + ' · rows ' + r.rows.length);
  for (const l of r.sel) console.log(l);
  for (const l of r.rows) console.log(l);
});
