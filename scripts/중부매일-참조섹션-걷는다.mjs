#!/usr/bin/env node
/**
 * 중부매일-참조섹션-걷는다.mjs — 기사 수정 화면의 「참조섹션」을 모두 지운다(주 분류는 그대로).
 *   🔴 사장님 2026-12-05 「외부칼럼 외 다른 분류도 돼 있으면 빼야 해」
 *   문화칼럼으로 옮긴 기사가 참조섹션(예: 기획·특집 > 역사따라 걷는 성곽길 S2N189)으로
 *   기획·특집 목록에 계속 나왔다. 평가 대상 분류에 걸리지 않게 참조섹션을 걷어 낸다.
 *   ⛔ 승인된 기사만 저장한다(미승인을 저장하면 승인으로 나간다).
 *   ⛔ 저장 뒤 다시 열어 주 분류·승인·노출시간이 그대로이고 참조섹션이 0인지 본다.
 *
 *   node scripts/중부매일-참조섹션-걷는다.mjs <기사번호…>            (읽기만)
 *   node scripts/중부매일-참조섹션-걷는다.mjs --걷는다 <기사번호…>
 */
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
import { 서식주소, 상태글, 승인고르기글, 저장누르기글 } from './중부매일-기자와분류-바꾼다.mjs';

const 쉰다 = (ms) => new Promise((r) => setTimeout(r, ms));
const 걷는다 = process.argv.includes('--걷는다');
const 번호들 = process.argv.slice(2).filter((x) => /^\d+$/.test(x));
const 참조글 = `JSON.stringify([...document.querySelectorAll(".refer-section-div")].map((d) => { const ss = [...d.querySelectorAll("select")]; return { c: ss[0] ? ss[0].value : "", t: ss.map((s) => (s.options[s.selectedIndex]?.text || "").trim()).filter((t) => t && !/^(1차섹션|2차섹션|연재)$/.test(t)).join(" > ") }; }).filter((x) => x.c))`;
/* 🔴 사장님 2026-12-05 「평가대상인 참조섹션 지정된 건 참조섹션 지우고」 — --평가대상만: 오피니언·사람들·보도자료가 아닌 참조섹션만 지운다 */
const 평가대상만 = process.argv.includes("--평가대상만");
const 제외 = ["S1N7", "S1N30", "S1N31"];
const 지울것인가 = (r) => !평가대상만 || !제외.includes(r.c);
const 지우는글 = `(() => { const 제외 = ${JSON.stringify(["S1N7", "S1N30", "S1N31"])}; const 만 = ${"__만__"}; let n = 0; for (const d of [...document.querySelectorAll(".refer-section-div")]) { const s = d.querySelector("select"); if (!s || !s.value) continue; if (만 && 제외.includes(s.value)) continue; const b = d.querySelector(".refer-section-del-button"); if (b) { b.click(); n += 1; } } return String(n); })()`.replace("__만__", 평가대상만 ? "true" : "false");

async function 읽기(n) {
  let 것 = null;
  await 새탭에서(서식주소(n), async (b) => {
    await 자리잡기(b, { 최대: 45000 }); await 쉰다(3000);
    try { 것 = { 상태: JSON.parse(String(await 재기(b, 상태글, 20000))), 참조: JSON.parse(String(await 재기(b, 참조글, 20000))) }; } catch { 것 = null; }
  });
  return 것;
}

let 탈 = 0;
for (const n of 번호들) {
  if (!process.argv.includes('--쉬지않는다')) await 쉰다(3000);
  const 앞 = await 읽기(n);
  if (!앞 || !앞.상태 || !앞.상태.제목) { console.log(n, '🔴 못 읽었다'); 탈 += 1; continue; }
  const 머리 = n + ' ' + 앞.상태.섹션1글 + '>' + 앞.상태.섹션2글 + '>' + 앞.상태.연재글 + ' · 참조 ' + (앞.참조.map((r) => r.t).join(' / ') || '없음');
  if (!앞.참조.filter(지울것인가).length) { console.log(머리 + ' · 그대로'); continue; }
  if (!걷는다) { console.log(머리); continue; }
  if (!앞.상태.승인) { console.log(머리 + ' · ⏸ 미승인이라 저장 안 함'); continue; }
  let 단계 = '';
  await 새탭에서(서식주소(n), async (b) => {
    b.듣기('Page.javascriptDialogOpening', () => { b.보내기('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); });
    await 자리잡기(b, { 최대: 45000 }); await 쉰다(3000);
    단계 = '지움 ' + String(await 재기(b, 지우는글, 20000)); await 쉰다(1500);
    단계 += ' · 승인 ' + String(await 재기(b, 승인고르기글, 20000));
    단계 += ' · 저장 ' + String(await 재기(b, 저장누르기글, 20000));
    await 쉰다(6000);
  });
  const 뒤 = await 읽기(n);
  const 틀 = [];
  if (!뒤) 틀.push('되읽기 못 함');
  else {
    if (뒤.참조.filter(지울것인가).length) 틀.push('참조 남음 ' + 뒤.참조.filter(지울것인가).map((r) => r.t).join(' / '));
    if (뒤.상태.섹션1 !== 앞.상태.섹션1 || 뒤.상태.섹션2 !== 앞.상태.섹션2 || 뒤.상태.연재 !== 앞.상태.연재) 틀.push('주 분류가 바뀌었다');
    if (뒤.상태.노출날 !== 앞.상태.노출날 || 뒤.상태.노출시각 !== 앞.상태.노출시각) 틀.push('노출시간이 바뀌었다');
    if (!뒤.상태.승인) 틀.push('미승인으로 떨어졌다');
  }
  if (틀.length) 탈 += 1;
  console.log(머리 + ' → ' + 단계 + ' · ' + (틀.length ? '🔴 ' + 틀.join(' · ') : '🟢 참조섹션 지웠다'));
}
process.exit(탈 ? 1 : 0);
