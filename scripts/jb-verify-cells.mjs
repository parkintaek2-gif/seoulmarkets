#!/usr/bin/env node
// jb-verify-cells.mjs — read-only: for given reporter+month cells, lists EVERY row of the CMS article search (all sections, and 보도자료)
// and reports: the "전체 N건" figure, rows actually read, rows whose byline is another reporter, rows per section label, and how many
// of the rows are on the approval (unapproved) screen. Nothing is saved in the CMS or the sheet.
// usage: node scripts/jb-verify-cells.mjs <out.json> <기자:YYYY-MM> [...]
import fs from 'node:fs';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
import { 검색화면, 서식채우기글, 검색누르기글 } from './중부매일-기사검색.mjs';

const [out, ...cells] = process.argv.slice(2);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const two = (n) => String(n).padStart(2, '0');
const span = (ym) => { const [y, m] = ym.split('-').map(Number); return { from: ym + '-01', to: ym + '-' + two(new Date(y, m, 0).getDate()) }; };

const approvalUrl = 'https://cms.jbnews.com/news/adminArticleIntegrationRecognition.html?sc_area=RW&sc_list_per_page=100';
const approvalJs = `(async () => { const ids = []; for (let p = 1; p <= 20; p++) {
  const r = await fetch(location.pathname + '?sc_area=RW&sc_list_per_page=100&page=' + p, { credentials: 'include' }); if (!r.ok) return JSON.stringify({ err: 'HTTP ' + r.status });
  const d = new DOMParser().parseFromString(await r.text(), 'text/html');
  const got = [...d.querySelectorAll('a[href*=idxno]')].map((a) => ((a.getAttribute('href') || '').match(/idxno=(\\d+)/) || [])[1]).filter(Boolean);
  const before = ids.length; for (const g of got) if (!ids.includes(g)) ids.push(g);
  if (ids.length === before) break; }
  return JSON.stringify({ ids }); })()`;

const listJs = (name, section, g) => `(async () => {
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const base = './articleList.html?sc_section_code=${section}&sc_sub_section_code=&sc_serial_code=&sc_area=A&sc_level=&sc_article_type=&sc_view_level='
    + '&sc_sdate=${g.from}&sc_edate=${g.to}&sc_serial_number=&sc_word=&sc_word2=&sc_andor=OR&sc_order_by=E&view_type=sm&box_idxno=&sc_multi_code=&sc_is_image=&sc_is_movie='
    + '&sc_user_name=' + encodeURIComponent(${JSON.stringify(name)}) + '&sc_article_source=&sc_send_id=';
  const read = async (p, total) => {
    const r = await fetch(base + '&page=' + p + (total === null ? '' : '&total=' + total), { credentials: 'include' });
    if (!r.ok) return { err: 'HTTP ' + r.status };
    const d = new DOMParser().parseFromString(await r.text(), 'text/html');
    const n = ((d.body ? d.body.textContent : '').match(/전체\\s*([\\d,]+)\\s*건/) || [])[1];
    const rows = [...d.querySelectorAll('ul.type2 > li')].filter((li) => li.querySelector('a[href*=idxno]')).map((li) => {
      const a = li.querySelector('a[href*=idxno]'); const m = (a.getAttribute('href') || '').match(/idxno=(\\d+)/);
      const by = li.querySelector('.byline'); const parts = by ? [...by.children].map((e) => (e.textContent || '').replace(/\\s+/g, ' ').trim()).filter(Boolean) : [];
      return { id: m ? m[1] : '', sec: parts[0] || '', who: parts[1] || '' };
    });
    return { n: n === undefined ? null : Number(n.replace(/,/g, '')), rows };
  };
  const first = await read(1, null); if (first.err) return JSON.stringify(first);
  const all = new Map(); for (const o of first.rows) if (o.id) all.set(o.id, o);
  const pages = first.n === null ? 1 : Math.ceil(first.n / 20);
  for (let p = 2; p <= pages; p += 1) { await pause(700); const r = await read(p, first.n); if (r.err) return JSON.stringify({ err: r.err + ' p' + p }); for (const o of r.rows) if (o.id) all.set(o.id, o); }
  return JSON.stringify({ n: first.n, rows: [...all.values()] });
})()`;

let unapproved = null;
await 새탭에서(approvalUrl, async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await wait(4000);
  try { const r = JSON.parse(String(await 재기(c, approvalJs, 90000))); unapproved = r.err ? null : new Set(r.ids); } catch { unapproved = null; }
});
console.log('unapproved screen rows: ' + (unapproved ? unapproved.size : 'NOT READ'));

const res = [];
await 새탭에서(검색화면, async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await wait(3000);
  const [n0, ym0] = cells[0].split(':'); const g0 = span(ym0);
  await 재기(c, 서식채우기글({ 기자: n0, 섹션: 'S1N31', 부터: g0.from, 까지: g0.to }), 25000);
  if (String(await 재기(c, 검색누르기글, 25000)) !== '눌렀다') { console.log('ERR search button'); return; }
  await wait(7000); await 자리잡기(c, { 최대: 40000 });
  for (const cell of cells) {
    const [name, ym] = cell.split(':'); const g = span(ym); const o = { name, ym };
    for (const [k, sec] of [['all', ''], ['press', 'S1N31']]) {
      let r; try { r = JSON.parse(String(await 재기(c, listJs(name, sec, g), 180000))); } catch (e) { r = { err: String(e.message).slice(0, 60) }; }
      if (r.err) { o[k] = { err: r.err }; continue; }
      const other = r.rows.filter((x) => !x.who.includes(name));
      const bySec = {}; for (const x of r.rows) bySec[x.sec] = (bySec[x.sec] || 0) + 1;
      o[k] = { shown: r.n, read: r.rows.length, otherByline: other.length, otherNames: [...new Set(other.map((x) => x.who))].slice(0, 5),
        unapproved: unapproved ? r.rows.filter((x) => unapproved.has(x.id)).length : null, bySec };
      await wait(800);
    }
    res.push(o); fs.writeFileSync(out, JSON.stringify(res, null, 1));
    const a = o.all || {}, p = o.press || {};
    console.log(name + ' ' + ym + ' | 전체 표기 ' + a.shown + ' 읽은 줄 ' + a.read + ' 다른 기자 ' + a.otherByline + ' 미승인 ' + a.unapproved
      + ' | 보도자료 표기 ' + p.shown + ' 읽은 줄 ' + p.read + ' 다른 기자 ' + p.otherByline + ' 미승인 ' + p.unapproved
      + ' | 섹션 ' + JSON.stringify(a.bySec || {}) + (a.otherNames && a.otherNames.length ? ' | 다른 이름 ' + a.otherNames.join(',') : ''));
  }
});
