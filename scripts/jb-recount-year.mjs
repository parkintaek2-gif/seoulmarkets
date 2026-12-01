#!/usr/bin/env node
// jb-recount-year.mjs — read-only: for the named reporters, counts 전체 and 보도자료 (CMS 기사검색 「전체 N건」) for each month of a year.
// Same method as jb-sheet-daily.mjs (검색섹션 전체 / 보도자료 S1N31 + 기자명 + 기간). Nothing is saved in the CMS or the sheet.
// The search also counts unapproved articles; this tool does not subtract them and says so in its output.
// usage: node scripts/jb-recount-year.mjs <out.json> <year> <fromMonth> <toMonth> <기자1> [기자2 ...]
import fs from 'node:fs';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
import { 검색화면, 서식채우기글, 검색누르기글 } from './중부매일-기사검색.mjs';

const [out, y, m1, m2, ...who] = process.argv.slice(2);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const two = (n) => String(n).padStart(2, '0');
const span = (m) => ({ from: y + '-' + two(m) + '-01', to: y + '-' + two(m) + '-' + two(new Date(Number(y), m, 0).getDate()) });
const js = (name, section, g) => `(async () => {
  const u = './articleList.html?sc_section_code=${section}&sc_sub_section_code=&sc_serial_code=&sc_area=A&sc_level=&sc_article_type=&sc_view_level=&sc_sdate=${g.from}&sc_edate=${g.to}&sc_serial_number=&sc_word=&sc_word2=&sc_andor=OR&sc_order_by=E&view_type=sm&box_idxno=&sc_multi_code=&sc_is_image=&sc_is_movie=&sc_user_name=' + encodeURIComponent(${JSON.stringify(name)}) + '&sc_article_source=&sc_send_id=&page=1';
  const r = await fetch(u, { credentials: 'include' }); if (!r.ok) return JSON.stringify({ err: 'HTTP ' + r.status });
  const d = new DOMParser().parseFromString(await r.text(), 'text/html');
  const m = (d.body ? d.body.textContent : '').match(/전체\\s*([\\d,]+)\\s*건/);
  return JSON.stringify({ n: m ? Number(m[1].replace(/,/g, '')) : null, form: !!d.querySelector('#sc_user_name, [name=sc_user_name]') });
})()`;

const res = {};
await 새탭에서(검색화면, async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await wait(3000);
  const g0 = span(Number(m1));
  await 재기(c, 서식채우기글({ 기자: who[0], 섹션: 'S1N31', 부터: g0.from, 까지: g0.to }), 25000);
  if (String(await 재기(c, 검색누르기글, 25000)) !== '눌렀다') { res.err = 'search button not pressed'; return; }
  await wait(7000); await 자리잡기(c, { 최대: 40000 });
  for (const name of who) {
    res[name] = {};
    for (let m = Number(m1); m <= Number(m2); m += 1) {
      const g = span(m); const cell = {};
      for (const [k, sec] of [['all', ''], ['press', 'S1N31']]) {
        let r; try { r = JSON.parse(String(await 재기(c, js(name, sec, g), 40000))); } catch (e) { r = { err: String(e.message).slice(0, 60) }; }
        cell[k] = r.err || r.n === null ? null : r.n; if (r.err || r.n === null) cell[k + 'Err'] = r.err || ('no count (form ' + r.form + ')');
        await wait(900);
      }
      res[name][m] = cell;
    }
    fs.writeFileSync(out, JSON.stringify(res, null, 1));
    console.log(name + ' | ' + Object.entries(res[name]).map(([m, v]) => m + '월 ' + v.all + '/' + v.press).join(' · '));
  }
});
fs.writeFileSync(out, JSON.stringify(res, null, 1));
console.log(res.err ? 'ERR ' + res.err : 'done (search counts include unapproved articles)');
