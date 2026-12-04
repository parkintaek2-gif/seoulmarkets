#!/usr/bin/env node
/**
 * 중부매일-분류변경-한다.mjs — 월 70건 초과분 기사의 분류를 바꾼다(그날 할당분만).
 * ─────────────────────────────────────────────────────────────────────────────
 * 🔴 사장님 2026-12-04 — 「707건을 16일에 나눠서 하루 44건씩 바꿔」→「45건씩 15일, 나머지는 22일에 바꿔」
 *   「7~9일 빼고 다시 계산해」 「기사분류 변경 관련해 7, 8일엔 네가 작업을 하면 안됨」
 *   일정 정본: docs/중부매일-작업일정-20261127-1204.md 맨 아래 「45건씩 15일」 절.
 *   허락 원문: 「중부매일 CMS 기자명·분류 변경 저장 허용」(사장님 2026-12-04)
 *
 * 바꾸는 것은 분류(1차·2차 섹션) 하나다. 제목·본문·기자·노출시간은 건드리지 않는다.
 * ⛔ 미승인 기사는 저장하지 않는다(저장하면 승인으로 나간다).
 * ⛔ 웹출판·삭제를 누르지 않는다.
 *
 *   node scripts/중부매일-분류변경-한다.mjs --날 2026-12-05        (그날 할당분을 바꾼다)
 *   node scripts/중부매일-분류변경-한다.mjs --날 2026-12-05 --확인  (그날 할당분을 다시 열어 센다. 읽기만)
 *   node scripts/중부매일-분류변경-한다.mjs --누계                  (전체 누계. 기록 파일만 읽는다)
 */
import fs from 'node:fs';
import { 한건바꾸기, 서식주소, 상태글 } from './중부매일-기자와분류-바꾼다.mjs';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';

export const 대상파일 = 'docs/자국/중부매일-분류변경-대상-20261204.json';
export const 기록파일 = (날) => 'docs/자국/중부매일-분류변경-기록-' + 날 + '.json';
/** 분류 이름 → CMS 섹션 값. 2차가 없는 분류는 1차만 넣는다(2026-12-04 서식에서 읽음) */
export const 분류값 = {
  보도자료: { 섹션1: 'S1N31' },                 /* 보도자료에는 2차 섹션이 없다 */
  사람들: { 섹션1: 'S1N30' },                   /* 2차는 제목 머리로 정한다 — 아래 사람들2차 */
  오피니언: { 섹션1: 'S1N7', 섹션2: 'S2N148' },   /* 기자가 쓴 신년특집이라 내부칼럼 */
};
/** 사람들 2차 — [인사] S2N192 · [부음] S2N193 · [오신손님] S2N194 */
export function 사람들2차(제목) {
  if (/^\[인사\]/.test(제목)) return 'S2N192';
  if (/^\[부음\]/.test(제목)) return 'S2N193';
  if (/^\[오신손님\]/.test(제목)) return 'S2N194';
  return null;
}
function 바랄것(x) {
  const 값 = 분류값[x.분류];
  if (!값) return null;
  if (x.분류 === '사람들') { const s2 = 사람들2차(x.제목); return s2 ? { ...값, 섹션2: s2 } : null; }
  return 값;
}
const 쉰다 = (ms) => new Promise((r) => setTimeout(r, ms));
const 인자 = (이름) => { const i = process.argv.indexOf(이름); return i > 0 ? process.argv[i + 1] : null; };

const 대상 = JSON.parse(fs.readFileSync(대상파일, 'utf8'));

if (process.argv.includes('--누계')) {
  const 날들 = [...new Set(대상.map((x) => x.날))].sort();
  let 합 = 0;
  for (const 날 of 날들) {
    const 할 = 대상.filter((x) => x.날 === 날).length;
    let 된 = 0;
    try { 된 = JSON.parse(fs.readFileSync(기록파일(날), 'utf8')).filter((x) => x.된것).length; } catch { 된 = 0; }
    합 += 된;
    console.log(날 + ' · 할당 ' + 할 + ' · 바꾼 것 ' + 된);
  }
  console.log('누계 ' + 합 + ' / ' + 대상.length);
  process.exit(0);
}

const 날 = 인자('--날');
if (!날) { console.log('--날 YYYY-MM-DD 가 필요하다'); process.exit(1); }
const 오늘것 = 대상.filter((x) => x.날 === 날);
console.log('■ ' + 날 + ' 할당 ' + 오늘것.length + '건');

if (process.argv.includes('--확인')) {
  let 맞다 = 0; const 틀림 = [];
  for (const x of 오늘것) {
    const s = await 새탭에서(서식주소(x.번호), async (c) => {
      await 자리잡기(c, { 최대: 45000 }); await 쉰다(3500);
      try { return JSON.parse(String(await 재기(c, 상태글, 25000))); } catch { return null; }
    });
    const 바랄 = 분류값[x.분류];
    if (s && s.섹션1 === 바랄.섹션1) 맞다 += 1; else 틀림.push(x.번호 + ' ' + (s ? s.섹션1글 : '못 읽음') + ' ' + x.제목.slice(0, 24));
  }
  console.log('■ 확인 — 바뀐 것 ' + 맞다 + ' / ' + 오늘것.length);
  for (const t of 틀림) console.log('  🔴 ' + t);
  process.exit(틀림.length ? 2 : 0);
}

let 기록 = [];
try { 기록 = JSON.parse(fs.readFileSync(기록파일(날), 'utf8')); } catch { 기록 = []; }
const 이미 = new Set(기록.filter((x) => x.된것).map((x) => String(x.번호)));
let 됐다 = 0; let 안됐다 = 0;
for (const x of 오늘것) {
  if (이미.has(String(x.번호))) continue;
  const 바랄 = 바랄것(x);
  if (!바랄) { console.log('🔴 정하지 못한 분류 ' + x.분류 + ' ' + x.번호 + ' ' + x.제목); 안됐다 += 1; continue; }
  let r = null;
  for (let k = 0; k < 2 && !(r && r.된것); k += 1) {
    try { r = await 한건바꾸기(x.번호, { ...바랄, 승인일때만: true }); }
    catch (탈) { r = { 된것: false, 말: '🔴 ' + String(탈.message).slice(0, 90) }; }
    if (!r.된것 && /못 읽었다/.test(r.말)) await 쉰다(8000); else break;
  }
  console.log('■ ' + x.번호 + ' — ' + (r.된것 ? '🟢 ' : '') + r.말 + '  ' + x.기자 + ' ' + x.월 + ' ' + String(x.제목).slice(0, 24));
  기록 = 기록.filter((y) => String(y.번호) !== String(x.번호));
  기록.push({ 번호: x.번호, 제목: x.제목, 기자: x.기자, 월: x.월, 분류: x.분류, 된것: r.된것, 말: r.말,
    전: r.전 || null, 뒤: r.뒤 || null, 시각: new Date().toLocaleString('ko-KR') });
  fs.writeFileSync(기록파일(날), JSON.stringify(기록, null, 1), 'utf8');
  if (r.된것) 됐다 += 1; else 안됐다 += 1;
  await 쉰다(4000);
}
console.log('■ ' + 날 + ' 바꾼 것 ' + 됐다 + '건 · 안 된 것 ' + 안됐다 + '건 · 이미 된 것 ' + 이미.size + '건');
