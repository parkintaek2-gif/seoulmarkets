#!/usr/bin/env node
/**
 * 중부매일-운세박스-더보기-바꾼다.mjs — 기사보기 화면 「오늘의 운세」 박스(PC·모바일)의 더보기 주소를 바꾼다.
 *   🔴 사장님 2026-12-05 「4단계. 오늘의 운세 박스 더보기 주소 변경해」 「박스는 모바일,pc 두 개」
 *      「월요일 오후 2시에 분류 자동생성으로 바꿔」 → 12-07 14:00 작업이 운세를 S1N33 으로 옮긴 «뒤에» 부른다.
 *   편집 > 기사뷰(PCVIEW) 박스 385 · 모바일 기사뷰(MOBILEVIEW) 박스 387 — 박스 수정 창의 「링크」 칸만 바꾼다.
 *   ⛔ 박스 안 기사 출처(자동박스 158)는 이 창에서 못 바꾼다 — 엔디소프트 요청서(docs/중부매일-운세박스/업무요청서-…).
 *
 *   node scripts/중부매일-운세박스-더보기-바꾼다.mjs            (읽기만)
 *   node scripts/중부매일-운세박스-더보기-바꾼다.mjs --바꾼다
 */
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';

export const 새주소 = '/news/articleList.html?sc_section_code=S1N33&view_type=sm';
const 박스 = [{ 화면: 'PCVIEW', 번호: '385' }, { 화면: 'MOBILEVIEW', 번호: '387' }];
const 쉰다 = (ms) => new Promise((r) => setTimeout(r, ms));
const 바꾼다 = process.argv.includes('--바꾼다');

const 머리주소글 = (번호) => `(() => { const p = document.querySelector('[data-edit_idxno="${번호}"]'); if (!p) return "박스 없음";
  let e = p; for (let k = 0; k < 6 && e; k += 1) { const a = e.querySelector && e.querySelector("header.header a"); if (a) return a.getAttribute("href"); e = e.parentElement; } return "머리 없음"; })()`;

let 탈 = 0;
for (const b of 박스) {
  await 새탭에서('https://cms.jbnews.com/edit/adminSection.html?type=' + b.화면, async (c) => {
    c.듣기('Page.javascriptDialogOpening', () => { c.보내기('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); });
    await 자리잡기(c, { 최대: 45000 }); await 쉰다(4000);
    const 앞 = String(await 재기(c, 머리주소글(b.번호), 20000));
    const 눌 = String(await 재기(c, `(() => { const x = document.querySelector('button[data-idxno="${b.번호}"][data-mode="modify"]'); if (!x) return "단추 없음"; x.click(); return "눌렀다"; })()`, 20000));
    await 쉰다(4500);
    const 칸 = String(await 재기(c, `(() => { const f = [...document.querySelectorAll("iframe")].find((x) => /adminAutoBoxSkinList/.test(x.src)); if (!f) return "창 없음";
      const d = f.contentDocument; const i = d && d.querySelector("input[name=link_url]"); return i ? i.value : "링크 칸 없음"; })()`, 20000));
    console.log(b.화면 + ' 박스 ' + b.번호 + ' · 머리 링크 ' + 앞 + ' · 수정창 ' + 눌 + ' · 링크 칸 ' + 칸);
    if (!바꾼다) return;
    if (칸 === 새주소) { console.log('   이미 새 주소다'); return; }
    const 넣 = String(await 재기(c, `(() => { const f = [...document.querySelectorAll("iframe")].find((x) => /adminAutoBoxSkinList/.test(x.src)); const d = f.contentDocument;
      const i = d.querySelector("input[name=link_url]"); i.value = ${JSON.stringify(새주소)}; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true }));
      const ok = [...d.querySelectorAll("button, input[type=submit], input[type=button]")].find((x) => (x.innerText || x.value || "").trim() === "확인"); if (!ok) return "확인 단추 없음"; ok.click(); return "눌렀다"; })()`, 20000));
    await 쉰다(6000);
    await c.보내기('Page.navigate', { url: 'https://cms.jbnews.com/edit/adminSection.html?type=' + b.화면 }); await 자리잡기(c, { 최대: 45000 }); await 쉰다(4000);
    const 뒤 = String(await 재기(c, 머리주소글(b.번호), 20000)).replace(/&amp;/g, '&');
    const 맞다 = 뒤 === 새주소;
    if (!맞다) 탈 += 1;
    console.log('   확인 ' + 넣 + ' → 다시 읽은 머리 링크 ' + 뒤 + ' ' + (맞다 ? '✅' : '🔴'));
  });
}
process.exit(탈 ? 1 : 0);
