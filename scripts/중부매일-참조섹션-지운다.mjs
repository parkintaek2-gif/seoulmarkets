#!/usr/bin/env node
/**
 * 중부매일-참조섹션-지운다.mjs — 기사 수정 화면의 «참조섹션»(추가 섹션) 줄만 지우고 저장한다.
 *
 * 사장님 2026-12-01 — 「추가 섹션이 걸린 3건>>추가 섹션 삭제해」 (1512171 · 1514184 · 1513963)
 * ⛔ 주 섹션·기자·제목·본문·사진·노출시간은 건드리지 않는다. 승인 기사만 다룬다(미승인이면 멈춘다).
 * ⛔ 웹출판은 누르지 않는다.
 * 노출시각이 같은 날짜 안에서 1~2분 달라지는 것은 괜찮다(사장님 2026-11-28) — 번호만 적는다.
 *
 *   node scripts/중부매일-참조섹션-지운다.mjs 1512171 1514184 1513963
 *   node scripts/중부매일-참조섹션-지운다.mjs --읽기만 1512171
 */
import fs from 'node:fs';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
import { 서식주소, 상태글, 승인고르기글, 저장누르기글 } from './중부매일-기자와분류-바꾼다.mjs';

const 쉰다 = (밀리) => new Promise((끝) => setTimeout(끝, 밀리));
const 일지곳 = 'docs/자국/중부매일-참조섹션-지운다-일지.json';
const 읽기만 = process.argv.includes('--읽기만');
const 번호들 = process.argv.slice(2).filter((x) => /^\d{6,8}$/.test(x));
if (!번호들.length) { console.log('번호를 주십시오'); process.exit(1); }

const 참조읽는글 = `(() => JSON.stringify([...document.querySelectorAll('#refer-section-list-div .refer-section-div')].map((d) => [...d.querySelectorAll('select')].map((s) => ((s.selectedOptions[0] || {}).text || '').trim()).join(' > '))))()`;
const 참조지우는글 = `(() => {
  let n = 0;
  for (let i = 0; i < 10; i++) {
    const b = document.querySelector('#refer-section-list-div .refer-section-div .refer-section-del-button');
    if (!b) break;
    b.click(); n++;
  }
  return String(n);
})()`;

const 일지 = fs.existsSync(일지곳) ? JSON.parse(fs.readFileSync(일지곳, 'utf8')) : [];
let 탈 = 0;
for (const 번호 of 번호들) {
  const r = await 새탭에서(서식주소(번호), async (붙음) => {
    붙음.듣기('Page.javascriptDialogOpening', () => { 붙음.보내기('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); });
    await 자리잡기(붙음, { 최대: 45000 });
    await 쉰다(3500);
    let 전 = null; let 참조전 = null;
    try { 전 = JSON.parse(String(await 재기(붙음, 상태글, 25000))); 참조전 = JSON.parse(String(await 재기(붙음, 참조읽는글, 25000))); } catch { 전 = null; }
    if (!전 || !참조전) return { 된것: false, 말: '🔴 기사를 못 읽었다' };
    if (읽기만) return { 된것: true, 전, 참조전, 말: '읽기만 — 참조섹션 ' + (참조전.join(' / ') || '없음') };
    if (!전.승인) return { 된것: false, 전, 참조전, 말: '🔴 승인 기사가 아니다 — 저장하지 않았다' };
    if (!참조전.length) return { 된것: true, 전, 참조전, 참조뒤: [], 말: '참조섹션이 원래 없다 — 저장하지 않았다' };

    const 지운수 = String(await 재기(붙음, 참조지우는글, 25000));
    await 쉰다(1200);
    const 남은 = JSON.parse(String(await 재기(붙음, 참조읽는글, 25000)));
    if (남은.length) return { 된것: false, 전, 참조전, 말: '🔴 화면에서 참조섹션 줄이 안 지워졌다(' + 지운수 + '번 누름) — 저장하지 않았다' };

    await 재기(붙음, 승인고르기글, 25000);
    const 저장 = String(await 재기(붙음, 저장누르기글, 25000));
    if (저장 !== '눌렀다') return { 된것: false, 전, 참조전, 말: '🔴 저장을 못 눌렀다 — ' + 저장 };
    await 쉰다(9000);
    await 자리잡기(붙음, { 최대: 30000 });

    let 뒤 = null; let 참조뒤 = null;
    try {
      await 붙음.보내기('Page.navigate', { url: 서식주소(번호) });
      await 자리잡기(붙음, { 최대: 45000 });
      await 쉰다(3500);
      뒤 = JSON.parse(String(await 재기(붙음, 상태글, 25000)));
      참조뒤 = JSON.parse(String(await 재기(붙음, 참조읽는글, 25000)));
    } catch { 뒤 = null; }
    if (!뒤 || !참조뒤) return { 된것: false, 전, 참조전, 말: '🔴 되읽기를 못 했다 (저장은 눌렀다)' };

    const 어긋남 = [];
    if (참조뒤.length) 어긋남.push('🔴 참조섹션이 남았다 ' + 참조뒤.join(' / '));
    for (const k of ['섹션1', '섹션2', '연재', '기자명', '기자메일', '기자id', '제목', '노출날']) if (뒤[k] !== 전[k]) 어긋남.push('🔴 ' + k + ' 가 ' + 전[k] + ' → ' + 뒤[k]);
    if (!뒤.승인) 어긋남.push('🔴 미승인으로 떨어졌다');
    const 시각달라짐 = 뒤.노출시각 !== 전.노출시각 ? 전.노출시각 + ' -> ' + 뒤.노출시각 : '';
    return { 된것: 어긋남.length === 0, 전, 뒤, 참조전, 참조뒤, 시각달라짐,
      말: 어긋남.length ? 어긋남.join(' · ') : '됐다 · 참조섹션 ' + 참조전.join(' / ') + ' 삭제 · 주 섹션 ' + 뒤.섹션1글 + ' > ' + 뒤.섹션2글 + ' > ' + 뒤.연재글 + (시각달라짐 ? ' · 노출시각 ' + 시각달라짐 : '') };
  }).catch((e) => ({ 된것: false, 말: '🔴 ' + String(e.message).slice(0, 100) }));
  console.log((r.된것 ? '✅ ' : '🔴 ') + 번호 + ' — ' + r.말);
  if (!읽기만) { 일지.push({ 번호, ...r }); fs.writeFileSync(일지곳, JSON.stringify(일지, null, 1)); }
  if (!r.된것) { 탈++; console.log('🔴 어긋났다 — 여기서 멈춘다'); break; }
}
process.exit(탈 ? 1 : 0);
