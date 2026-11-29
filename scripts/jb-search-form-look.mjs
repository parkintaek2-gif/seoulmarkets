#!/usr/bin/env node
// jb-search-form-look.mjs — read-only: prints the CMS article-search form fields (select names and their options) and the markup of the first result row.
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
import { 검색화면 } from './중부매일-기사검색.mjs';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await 새탭에서(검색화면, async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await wait(3000);
  const code = '(() => { const f = [...document.querySelectorAll("select, input[type=radio], input[type=checkbox]")].map((e) => e.tagName === "SELECT" ? "select " + e.name + ": " + [...e.options].map((o) => o.value + "=" + o.textContent.trim()).join(", ").slice(0, 300) : e.type + " " + e.name + "=" + e.value + " " + ((e.parentElement && e.parentElement.textContent.trim().slice(0, 20)) || "")); const li = document.querySelector("ul.type2 > li"); return JSON.stringify({ f, row: li ? li.outerHTML.slice(0, 1500) : null }); })()';
  const r = JSON.parse(String(await 재기(c, code, 30000)));
  for (const l of r.f) console.log(l);
  console.log('ROW ' + r.row);
});
