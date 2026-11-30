#!/usr/bin/env node
/**
 * 중부매일-일정3-문화칼럼으로.mjs — 일정 ③(2026-12-01 06시)의 문화 33건을
 *   오피니언 > 외부칼럼 > 문화칼럼(S1N7 · S2N149 · SRN552)으로 바꾼다.
 *
 * 일정 문서: docs/중부매일-작업일정-20261127-1204.md 「③」 과 2026-11-30 지시
 *   (사장님 「1일엔 문화 33건만 해」 — 시민기자 24건은 하지 않는다).
 * 대상: docs/자국/중부매일-문화칼럼-대상-20261125.json 의 찾음 32건 + 1499701.
 * ⛔ 분류만 바꾼다. 기자 이름·제목·본문·사진·노출시간은 건드리지 않는다.
 * ⛔ «승인» 이고 «아직 문화칼럼이 아닌» 것만 바꾼다. 미승인 기사는 바꾸지 않는다.
 * ⛔ 웹출판은 여기서 누르지 않는다.
 *
 *   node scripts/중부매일-일정3-문화칼럼으로.mjs --읽기만     (상태만 읽어 적는다)
 *   node scripts/중부매일-일정3-문화칼럼으로.mjs --몇건 1
 *   node scripts/중부매일-일정3-문화칼럼으로.mjs
 */
import fs from 'node:fs';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
import { 한건바꾸기, 서식주소, 상태글, 오피니언, 외부칼럼, 문화칼럼 } from './중부매일-기자와분류-바꾼다.mjs';

const 목록곳 = 'docs/자국/중부매일-문화칼럼-대상-20261125.json';
const 상태곳 = 'docs/자국/중부매일-일정3-상태-20261201.json';
const 일지곳 = 'docs/자국/중부매일-일정3-일지-20261201.json';
const 쉰다 = (밀리) => new Promise((끝) => setTimeout(끝, 밀리));

const 대상 = JSON.parse(fs.readFileSync(목록곳, 'utf8')).찾음.map((x) => ({ 번호: String(x.번호), 제목: x.제목 }));
대상.push({ 번호: '1499701', 제목: '멍석 김문태의 동심화 - 큰일날 뻔' });
if (대상.length !== 33) { console.log('🔴 대상이 33건이 아니다 — ' + 대상.length + '건. 멈춘다'); process.exit(1); }

async function 한건읽기(번호) {
  return 새탭에서(서식주소(번호), async (붙음) => {
    await 자리잡기(붙음, { 최대: 45000 });
    await 쉰다(3000);
    try { return JSON.parse(String(await 재기(붙음, 상태글, 25000))); } catch { return null; }
  });
}
const 이미된것 = (s) => s && s.섹션1 === 오피니언 && s.섹션2 === 외부칼럼 && s.연재 === 문화칼럼;

/* 1) 상태를 읽는다 (읽기만) */
const 상태들 = [];
for (const 줄 of 대상) {
  let s = null;
  try { s = await 한건읽기(줄.번호); } catch { s = null; }
  상태들.push({ ...줄, 상태: s });
  console.log([줄.번호, s ? (s.섹션1글 + ' > ' + s.섹션2글 + ' > ' + (s.연재글 || '-')) : '🔴 못 읽음', s ? (s.승인 ? '승인' : (s.미승인 ? '미승인' : '?')) : '',
    s ? ((s.노출날 || '') + ' ' + (s.노출시각 || '')) : '', s ? s.기자명 : '', String((s && s.제목) || 줄.제목).slice(0, 26)].join(' | '));
}
fs.writeFileSync(상태곳, JSON.stringify(상태들, null, 1));
const 못읽음 = 상태들.filter((x) => !x.상태);
const 일지 = fs.existsSync(일지곳) ? JSON.parse(fs.readFileSync(일지곳, 'utf8')) : [];
const 끝난번호 = new Set(일지.filter((x) => x.된것).map((x) => x.번호));
const 할것 = 상태들.filter((x) => x.상태 && x.상태.승인 && !이미된것(x.상태) && !끝난번호.has(x.번호));
console.log('대상 ' + 상태들.length + '건 · 이미 문화칼럼 ' + 상태들.filter((x) => 이미된것(x.상태)).length + '건 · 못 읽은 것 ' + 못읽음.length
  + '건 · 승인이 아니라 건너뛰는 것 ' + 상태들.filter((x) => x.상태 && !x.상태.승인).length + '건 · 이번에 할 것 ' + 할것.length + '건');
if (process.argv.includes('--읽기만')) process.exit(0);
if (못읽음.length) { console.log('🔴 못 읽은 기사가 있다 — 바꾸지 않고 멈춘다: ' + 못읽음.map((x) => x.번호).join(', ')); process.exit(1); }

/* 2) 바꾼다 */
const 몇건자리 = process.argv.indexOf('--몇건');
const 몇건 = 몇건자리 > 0 ? Number(process.argv[몇건자리 + 1]) : 할것.length;
for (const 줄 of 할것.slice(0, 몇건)) {
  let r;
  try { r = await 한건바꾸기(줄.번호, { 섹션1: 오피니언, 섹션2: 외부칼럼, 연재: 문화칼럼 }); }
  catch (e) { r = { 된것: false, 말: '🔴 ' + String(e.message).slice(0, 80) }; }
  /* 사장님 2026-11-28 「노출시각이 2분 달라짐>>>괜찮음」 — 같은 날짜에 시각만 달라지고 나머지가 그대로면 멈추지 않고 번호만 적는다 */
  const b = 줄.상태, v = r && r.뒤;
  if (r && !r.된것 && b && v && 이미된것(v) && v.노출날 === b.노출날 && v.노출시각 !== b.노출시각 && v.승인 === b.승인 && v.제목 === b.제목 && v.기자명 === b.기자명 && v.기자id === b.기자id) {
    r.된것 = true; r.시각달라짐 = b.노출시각 + ' -> ' + v.노출시각;
  }
  일지.push({ 번호: 줄.번호, 제목: 줄.제목, 전: 줄.상태, 된것: !!(r && r.된것), 말: r && r.말, 시각달라짐: r && r.시각달라짐, 뒤: r && r.뒤 });
  fs.writeFileSync(일지곳, JSON.stringify(일지, null, 1));
  console.log((r && r.된것 ? '✅ ' : '🔴 ') + 줄.번호 + ' ' + String(줄.제목).slice(0, 30) + ' — ' + String(r && r.말).slice(0, 150));
  if (!(r && r.된것)) { console.log('🔴 한 건이 어긋났다 — 여기서 멈춘다'); process.exit(1); }
}
console.log('끝 — 일지 ' + 일지곳);
