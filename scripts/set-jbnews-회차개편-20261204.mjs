#!/usr/bin/env node
/**
 * set-jbnews-회차개편-20261204.mjs — 중부매일 계정 예약 작업을 사장님 표대로 바꾼다(시각·이름·맡은 일).
 *
 * 🔴 사장님 2026-12-04 밤 —
 *   스포츠 (전날 경기 종합)  매일 오전 9시
 *   날씨 10시 회차           매일 오전 9시
 *   로또 당첨번호            토요일 밤 9시 30분
 *   e스포츠(전날 경기)        매일 오전 10시
 *   스토브리그               12시, 17시, 21시에 서치 후 기사꺼리 있으면 씀
 *   「>>>이렇게 수정해」
 *
 * 있던 예약 7개를 그대로 쓴다(새로 만들지 않는다 — 대화 기록·연결이 그대로 남는다).
 *   09시 → 스포츠 전날 경기 종합 · 매일 09:00
 *   날씨 → 매일 09:00
 *   11시 → e스포츠 전날 경기 · 매일 10:00
 *   14시 → 스토브리그 12시 · 매일 12:00
 *   15시 → 스토브리그 17시 · 매일 17:00
 *   16시 → 스토브리그 21시 · 매일 21:00
 *   로또 → 그대로(토 21:30)
 * 각 지시문 맨 앞에 「이 회차가 맡은 일」 칸을 넣는다. 두 번 돌려도 안전하다.
 *
 *   node scripts/set-jbnews-회차개편-20261204.mjs            바뀔 것만 본다
 *   node scripts/set-jbnews-회차개편-20261204.mjs --적는다
 *   CDP_ROOT=http://127.0.0.1:9222 (중부매일 계정 크롬)
 */
import fs from 'node:fs';
import path from 'node:path';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';

const 조직 = '953d4e54-f96e-4d6d-b33e-33311fbd09ad';
const 표시 = '[회차개편 2026-12-04]';
const 머리 = (제목, 줄들) => ['## 🔴🔴🔴 ' + 표시 + ' ' + 제목 + ' — 이 칸이 아래 모든 것보다 먼저다', '',
  '사장님 2026-12-04 회차 개편: 스포츠 전날 경기 종합 매일 9시 · 날씨 매일 9시 · e스포츠 전날 경기 매일 10시 · 스토브리그 12시·17시·21시 · 로또 토요일 21시 30분.', '',
  ...줄들, '', '---', ''].join('\n');
const 스토브 = (시) => 머리('이 회차는 «스토브리그» ' + 시 + '시 회차다', [
  '- 맡은 일: 야구(KBO)와 e스포츠(LCK) 스토브리그만 검색한다. 지난 스토브리그 회차(12시·17시·21시) 뒤에 나온 구단·팀 «공식 발표»(FA 계약, 트레이드, 외국인 선수, 비FA 다년 계약, 포스팅, 감독 선임, LCK 주전 이적·재계약)를 찾는다.',
  '- 기사거리가 있으면 그 소식 기사를 쓴다(소식 하나에 한 건, 같은 팀 여러 발표는 한 건으로 묶는다). 없으면 쓰지 않는다.',
  '- 경기 결과 기사(여자배구·프로농구·축구·e스포츠 경기)는 이 회차에서 쓰지 않는다. 그것은 9시·10시 회차 몫이다.',
  '- 이미 쓴 소식은 다시 쓰지 않는다(jbnews.com 과 보낸 편지함에서 확인). 소문(협상 중·관심·유력)은 쓰지 않는다.',
  '- 쓸 거리가 없으면 아무 메일도 보내지 않는다.',
]);
export const 개편 = [
  { 옛이름: /^스포츠 09시/, 새이름: '스포츠 09시 — 전날 경기 종합 (매일)', cron: 'CRON_TZ=Asia/Seoul 0 9 * * *', 칸: 머리('이 회차는 «스포츠 전날 경기 종합» 9시 회차다', [
    '- 맡은 일: 어제 열린 경기(여자배구·프로농구·프로야구 시즌 중·축구 대표팀·국제대회 등) 결과 기사. 일정표로 어제 경기를 먼저 확인한다.',
    '- e스포츠 경기는 10시 회차, 스토브리그(FA·이적 소식)는 12시·17시·21시 회차가 쓴다. 이 회차에서는 쓰지 않는다.',
  ]) },
  { 옛이름: /^날씨 10시/, 새이름: '날씨 10시 — 충청권 중심 (매일 9시 실행)', cron: 'CRON_TZ=Asia/Seoul 0 9 * * *', 칸: null },
  { 옛이름: /^스포츠 11시/, 새이름: 'e스포츠 10시 — 전날 경기 (매일)', cron: 'CRON_TZ=Asia/Seoul 0 10 * * *', 칸: 머리('이 회차는 «e스포츠 전날 경기» 10시 회차다', [
    '- 맡은 일: 어제 열린 e스포츠 경기(LCK·LoL 국제대회·오버워치·배틀그라운드 등 한국 팀·선수가 나온 주요 경기) 결과 기사. 일정표로 어제 경기를 먼저 확인한다.',
    '- 국내 프로스포츠 경기 기사는 이 회차에서 쓰지 않는다(9시 회차 몫). 스토브리그 소식도 쓰지 않는다(12시·17시·21시 회차 몫).',
    '- 어제 주요 경기가 없으면 쓰지 않는다. 그때는 아무 메일도 보내지 않는다.',
  ]) },
  { 옛이름: /^스포츠 14시/, 새이름: '스토브리그 12시 (매일)', cron: 'CRON_TZ=Asia/Seoul 0 12 * * *', 칸: 스토브(12) },
  { 옛이름: /^스포츠 15시/, 새이름: '스토브리그 17시 (매일)', cron: 'CRON_TZ=Asia/Seoul 0 17 * * *', 칸: 스토브(17) },
  { 옛이름: /^스포츠 16시/, 새이름: '스토브리그 21시 (매일)', cron: 'CRON_TZ=Asia/Seoul 0 21 * * *', 칸: 스토브(21) },
];

const 적는다 = process.argv.includes('--적는다');
const 되돌릴방 = path.join('archive', 'raw', 'jbnews-sports-prompt', new Date().toLocaleDateString('sv-SE'));
fs.mkdirSync(되돌릴방, { recursive: true });
const 쉰다 = (ms) => new Promise((r) => setTimeout(r, ms));
const 가져온다 = (trig) => '(async () => { const r = await fetch("/api/organizations/' + 조직 + '/cowork/scheduled_tasks/' + trig + '", { headers: { accept: "application/json" } }); return JSON.stringify({ s: r.status, t: await r.text() }); })()';

await 새탭에서('https://claude.ai/scheduled-task/trig_01GeyrdjqmGjtu3cCt6ynZHm', async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await 쉰다(4000);
  const 목록 = JSON.parse(String(await 재기(c, '(async () => { const r = await fetch("/api/organizations/' + 조직 + '/cowork/scheduled_tasks", { headers: { accept: "application/json" } }); const j = await r.json(); const a = Array.isArray(j) ? j : (j.data || j.scheduled_tasks || j.items || []); return JSON.stringify(a.map((t) => ({ id: t.id || t.uuid, 이름: t.name || "", cron: t.cron_expression || "" }))); })()', 60000)));
  for (const 할 of 개편) {
    const t = 목록.find((x) => 할.옛이름.test(x.이름) || x.이름 === 할.새이름);
    if (!t) { console.log('🔴 못 찾았다 — ' + 할.새이름); continue; }
    const 받은 = JSON.parse(String(await 재기(c, 가져온다(t.id), 60000)));
    fs.writeFileSync(path.join(되돌릴방, t.id + '-회차개편전.json'), 받은.t, 'utf8');
    const 트 = JSON.parse(받은.t).trigger;
    const 옛글 = 트.derived_state?.prompt || '';
    const 몸 = {};
    if (트.name !== 할.새이름) 몸.name = 할.새이름;
    if (트.cron_expression !== 할.cron) 몸.cron_expression = 할.cron;
    if (할.칸 && !옛글.includes(표시)) 몸.prompt = 할.칸 + 옛글;
    if (!Object.keys(몸).length) { console.log('⬜ ' + 할.새이름 + ' — 이미 맞다'); continue; }
    console.log('🟡 ' + 트.name + ' → ' + 할.새이름 + ' · ' + 트.cron_expression + ' → ' + 할.cron + (몸.prompt ? ' · 맡은 일 칸' : ''));
    if (!적는다) continue;
    const 답 = JSON.parse(String(await 재기(c, '(async () => { const r = await fetch("/api/organizations/' + 조직 + '/cowork/scheduled_tasks/' + t.id + '", { method: "PATCH", headers: { accept: "application/json", "content-type": "application/json" }, body: ' + JSON.stringify(JSON.stringify(몸)) + ' }); return JSON.stringify({ s: r.status, t: (await r.text()).slice(0, 200) }); })()', 60000)));
    if (답.s !== 200) { console.log('   🔴 못 썼다 ' + 답.s + ' ' + 답.t); continue; }
    const 뒤 = JSON.parse(JSON.parse(String(await 재기(c, 가져온다(t.id), 60000))).t).trigger;
    const 맞다 = 뒤.name === 할.새이름 && 뒤.cron_expression === 할.cron && (!할.칸 || String(뒤.derived_state?.prompt || '').startsWith(할.칸.trim().slice(0, 40)));
    console.log('   ' + (맞다 ? '✅' : '🔴') + ' 이름 「' + 뒤.name + '」 · ' + 뒤.cron_expression + ' · 다음 ' + String(뒤.next_run_at || '').slice(0, 16) + ' · 켜짐=' + 뒤.enabled);
    await 쉰다(1500);
  }
});
