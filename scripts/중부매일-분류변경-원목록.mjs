#!/usr/bin/env node
/**
 * 중부매일-분류변경-원목록.mjs — 기자·월별 CMS 기사 목록(번호·제목·섹션·날짜)을 받아 저장한다.
 *   ⛔ 읽기만 한다. 아무것도 저장하지 않는다.
 *
 * 사장님 2026-12-04 지시(월 70건 초과분 분류 변경 707건)의 대상 기사를 고르기 위한 원목록이다.
 *   node scripts/중부매일-분류변경-원목록.mjs 박상철 2026-01 2026-02 ...
 *   → docs/자국/중부매일-분류변경-원목록/<기자>-<월>.json
 */
import fs from 'node:fs';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
import { 검색화면, 서식채우기글, 검색누르기글 } from './중부매일-기사검색.mjs';

const [, , 기자, ...월들] = process.argv;
const 폴더 = 'docs/자국/중부매일-분류변경-원목록';
fs.mkdirSync(폴더, { recursive: true });
const 쉰다 = (ms) => new Promise((r) => setTimeout(r, ms));
const 말일 = (월) => { const [y, m] = 월.split('-').map(Number); return 월 + '-' + String(new Date(y, m, 0).getDate()).padStart(2, '0'); };

const 받는글 = (부터, 까지) => '(async () => { const 것 = []; let 건수글 = ""; for (let p = 1; p <= 12; p++) {'
  + ' const u = "./articleList.html?sc_section_code=&sc_sub_section_code=&sc_serial_code=&sc_area=A&sc_level=&sc_article_type=&sc_view_level=&sc_sdate=' + 부터 + '&sc_edate=' + 까지
  + '&sc_serial_number=&sc_word=&sc_word2=&sc_andor=OR&sc_order_by=E&view_type=sm&box_idxno=&sc_multi_code=&sc_is_image=&sc_is_movie=&sc_user_name=" + encodeURIComponent(' + JSON.stringify(기자) + ') + "&sc_article_source=&sc_send_id=&page=" + p;'
  + ' const r = await fetch(u, { credentials: "include" }); if (!r.ok) return JSON.stringify({ 탈: "HTTP " + r.status });'
  + ' const d = new DOMParser().parseFromString(await r.text(), "text/html");'
  + ' if (!건수글) { const t = d.body ? d.body.textContent : ""; const m = t.match(/전체\\s*([0-9,]+)/); 건수글 = m ? m[1] : ""; }'
  + ' const 줄 = [...d.querySelectorAll("ul.type2 > li")].filter((li) => li.querySelector("a[href*=idxno]"));'
  + ' if (!줄.length) break;'
  + ' for (const li of 줄) { const a = li.querySelector("a[href*=idxno]"); const 번호 = (a.getAttribute("href").split("idxno=")[1] || "").split("&")[0];'
  + '   const h = li.querySelector("h4,h3,.titles"); const by = li.querySelector(".byline");'
  + '   const 쪼갠것 = by ? [...by.children].map((e) => (e.textContent || "").trim()).filter(Boolean) : [];'
  + '   것.push({ 번호, 제목: h ? h.textContent.trim() : "", 섹션: 쪼갠것[0] || "", 기자: 쪼갠것[1] || "", 날짜: 쪼갠것[2] || "" }); }'
  + ' if (줄.length < 20) break; await new Promise((z) => setTimeout(z, 800)); }'
  + ' return JSON.stringify({ 건수글, 것 }); })()';

await 새탭에서(검색화면, async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await 쉰다(3000);
  await 재기(c, 서식채우기글({ 기자, 부터: 월들[0] + '-01', 까지: 말일(월들[0]) }), 25000);
  const 눌렀나 = String(await 재기(c, 검색누르기글, 25000));
  if (눌렀나 !== '눌렀다') { console.log('🔴 검색 단추를 못 눌렀다: ' + 눌렀나); return; }
  await 쉰다(6000); await 자리잡기(c, { 최대: 40000 });
  for (const 월 of 월들) {
    const r = JSON.parse(String(await 재기(c, 받는글(월 + '-01', 말일(월)), 90000)));
    if (r.탈) { console.log('🔴 ' + 기자 + ' ' + 월 + ' ' + r.탈); continue; }
    fs.writeFileSync(폴더 + '/' + 기자 + '-' + 월 + '.json', JSON.stringify(r.것, null, 1), 'utf8');
    console.log(기자 + ' ' + 월 + ' · 전체 ' + r.건수글 + ' · 받은 줄 ' + r.것.length + (String(r.것.length) === String(r.건수글).replace(/,/g, '') ? '' : ' 🔴 건수 어긋남'));
    await 쉰다(1500);
  }
});
