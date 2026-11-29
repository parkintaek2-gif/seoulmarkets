#!/usr/bin/env node
// jb-unapproved-count.mjs — read-only: how many of each reporter's article-search rows are still unapproved, per period.
// boss 2026-11-29: "기자별로 전체기사 수에서 미승인기사 수는 제외해". The article search counts unapproved articles too
// (checked: 1515042, 1515238, 1515024 are on the approval screen and also in the search rows).
// Reads the approval screen (all pages), then for each reporter on it lists the search rows of the period and counts the overlap.
// usage (check only): node scripts/jb-unapproved-count.mjs 2026-11-01 2026-11-29
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
import { 검색화면, 서식채우기글, 검색누르기글 } from './중부매일-기사검색.mjs';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const NL = 'String.fromCharCode(10)';
const approvalUrl = 'https://cms.jbnews.com/news/adminArticleIntegrationRecognition.html?sc_area=RW&sc_list_per_page=100';
const approvalCode = '(async () => { const out = []; for (let p = 1; p <= 20; p++) { const r = await fetch(location.pathname + "?sc_area=RW&sc_list_per_page=100&page=" + p, { credentials: "include" }); if (!r.ok) return JSON.stringify({ err: "HTTP " + r.status }); const d = new DOMParser().parseFromString(await r.text(), "text/html"); const rows = [...d.querySelectorAll("tr[data-article_idxno]")]; if (!rows.length) break; for (const tr of rows) { const cells = tr.textContent.split(' + NL + ').map((x) => x.trim()).filter(Boolean); const who = (cells.find((x) => x.endsWith(" 기자")) || "").split(" 기자")[0]; out.push({ id: tr.getAttribute("data-article_idxno"), who, approveButton: tr.textContent.includes("승인") }); } if (rows.length < 100) break; } return JSON.stringify({ out }); })()';
const searchCode = (who, from, to, section) => '(async () => { const ids = []; for (let p = 1; p <= 40; p++) { const u = "./articleList.html?sc_section_code=' + section + '&sc_sub_section_code=&sc_serial_code=&sc_area=A&sc_level=&sc_article_type=&sc_view_level=&sc_sdate=' + from + '&sc_edate=' + to + '&sc_serial_number=&sc_word=&sc_word2=&sc_andor=OR&sc_order_by=E&view_type=sm&box_idxno=&sc_multi_code=&sc_is_image=&sc_is_movie=&sc_user_name=" + encodeURIComponent(' + JSON.stringify(who) + ') + "&sc_article_source=&sc_send_id=&page=" + p; const r = await fetch(u, { credentials: "include" }); if (!r.ok) return JSON.stringify({ err: "HTTP " + r.status }); const d = new DOMParser().parseFromString(await r.text(), "text/html"); const rows = [...d.querySelectorAll("ul.type2 > li a[href*=idxno]")].map((a) => (a.getAttribute("href").split("idxno=")[1] || "").split("&")[0]); const fresh = [...new Set(rows)].filter((x) => !ids.includes(x)); if (!fresh.length) break; ids.push(...fresh); } return JSON.stringify({ ids }); })()';

/** returns { list: [{id, who}], minus: { periodKey: { reporter: { all: n, press: n } } }, err } */
export async function countUnapproved(periods) {
  const res = { list: [], minus: {}, err: null };
  for (const k of Object.keys(periods)) res.minus[k] = {};
  await 새탭에서(approvalUrl, async (c) => {
    await 자리잡기(c, { 최대: 45000 }); await wait(4000);
    const r = JSON.parse(String(await 재기(c, approvalCode, 90000)));
    if (r.err) { res.err = 'approval screen: ' + r.err; return; }
    if (process.env.JB_DEBUG) console.log(JSON.stringify(r.out).slice(0, 600)); if (r.out.some((x) => !x.approveButton)) { res.err = "approval screen has a row without the approve button; the screen may not be the unapproved list"; return; }
    res.list = r.out.map((x) => ({ id: x.id, who: x.who }));
  });
  if (res.err || !res.list.length) return res;
  const names = [...new Set(res.list.map((x) => x.who).filter(Boolean))];
  const idSet = new Set(res.list.map((x) => x.id));
  await 새탭에서(검색화면, async (c) => {
    await 자리잡기(c, { 최대: 45000 }); await wait(3000);
    const first = Object.values(periods)[0];
    await 재기(c, 서식채우기글({ 기자: names[0], 섹션: 'S1N31', 부터: first.부터, 까지: first.까지 }), 25000);
    if (String(await 재기(c, 검색누르기글, 25000)) !== '눌렀다') { res.err = 'could not press search'; return; }
    await wait(7000); await 자리잡기(c, { 최대: 40000 });
    for (const [k, g] of Object.entries(periods)) for (const who of names) {
      const o = { all: 0, press: 0 };
      for (const [key, section] of [['all', ''], ['press', 'S1N31']]) {
        const r = JSON.parse(String(await 재기(c, searchCode(who, g.부터, g.까지, section), 120000)));
        if (r.err) { res.err = 'search ' + who + ': ' + r.err; return; }
        o[key] = r.ids.filter((id) => idSet.has(id)).length;
        await wait(700);
      }
      res.minus[k][who] = o;
    }
  });
  return res;
}

if (process.argv[1] && process.argv[1].endsWith('jb-unapproved-count.mjs')) {
  const [, , from, to] = process.argv;
  const r = await countUnapproved({ check: { 부터: from, 까지: to } });
  console.log('unapproved on the approval screen: ' + r.list.length + (r.err ? ' · ERROR ' + r.err : ''));
  for (const [who, o] of Object.entries(r.minus.check || {})) if (o.all || o.press) console.log(who + ' | in period: all ' + o.all + ' · press ' + o.press);
}
