#!/usr/bin/env node
// jb-search-list.mjs — read-only: lists the CMS article-search rows for one reporter and period (all sections), so the count can be checked row by row.
// usage: node scripts/jb-search-list.mjs <reporter name> <from YYYY-MM-DD> <to YYYY-MM-DD> [section code, default all]
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
import { 검색화면, 서식채우기글, 검색누르기글 } from './중부매일-기사검색.mjs';
const [, , who, from, to, section = ''] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const code = '(async () => { const out = []; let total = null; for (let p = 1; p <= 10; p++) { const u = "./articleList.html?sc_section_code=' + section + '&sc_sub_section_code=&sc_serial_code=&sc_area=A&sc_level=&sc_article_type=&sc_view_level=&sc_sdate=' + from + '&sc_edate=' + to + '&sc_serial_number=&sc_word=&sc_word2=&sc_andor=OR&sc_order_by=E&view_type=sm&box_idxno=&sc_multi_code=&sc_is_image=&sc_is_movie=&sc_user_name=" + encodeURIComponent(' + JSON.stringify(who) + ') + "&sc_article_source=&sc_send_id=&page=" + p; const r = await fetch(u, { credentials: "include" }); if (!r.ok) return JSON.stringify({ err: "HTTP " + r.status }); const d = new DOMParser().parseFromString(await r.text(), "text/html"); const t = d.body ? d.body.textContent : ""; const i = t.indexOf("전체"); if (total === null && i >= 0) total = t.slice(i, i + 20).split(" ").join(""); const rows = [...d.querySelectorAll("ul.type2 > li")]; if (!rows.length) break; for (const li of rows) { const a = li.querySelector("a[href*=idxno]"); const id = a ? (a.getAttribute("href").split("idxno=")[1] || "").split("&")[0] : ""; out.push(id + " | " + li.textContent.split(String.fromCharCode(10)).map((x) => x.trim()).filter(Boolean).join(" / ").slice(0, 170)); } if (rows.length < 20) break; } return JSON.stringify({ total, out }); })()';
await 새탭에서(검색화면, async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await wait(3000);
  await 재기(c, 서식채우기글({ 기자: who, 섹션: 'S1N31', 부터: from, 까지: to }), 25000);
  const pressed = String(await 재기(c, 검색누르기글, 25000));
  if (pressed !== '눌렀다') { console.log('could not press search: ' + pressed); return; }
  await wait(7000); await 자리잡기(c, { 최대: 40000 });
  const r = JSON.parse(String(await 재기(c, code, 60000)));
  if (r.err) { console.log(r.err); return; }
  console.log(who + ' ' + from + '~' + to + ' · ' + r.total + ' · rows ' + r.out.length);
  for (const l of r.out) console.log(l);
});
