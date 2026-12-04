#!/usr/bin/env node
/**
 * set-jbnews-전날경기-일정표칸.mjs — 중부매일 계정 09시·11시 회차 지시문 맨 앞에
 * 「전날 경기는 일정표로 먼저 확인한다」 칸을 넣는다. 두 번 돌려도 안전하다(표시로 가린다).
 *
 * 🔴 사장님 2026-12-04 — 「여자배구는 어제 안 했어?」 「우리 기사 안썼던 것 같은데...뭐하냐?
 *    예약 잘 걸려있는 지 재확인 후 제대로 예약 기능 작동하게 만들어」
 *   예약은 켜져 있었고 12-04 08:25 에 돌았다. 그런데 09시 회차가
 *   「여자배구는 직전 경기(도로공사-정관장)가 12/3에 이미 발송됨」이라며 12-03 GS칼텍스-IBK기업은행
 *   경기를 찾지도 않았고, KBL 12-03 경기는 지난 시즌 기사와 섞인다며 확정하지 못했다.
 *   ⇒ 「이미 보낸 기사」를 「어제 경기가 없다」로 읽지 않게 일정표 확인을 먼저 시킨다.
 *
 *   node scripts/set-jbnews-전날경기-일정표칸.mjs            무엇이 바뀌는지만 본다
 *   node scripts/set-jbnews-전날경기-일정표칸.mjs --적는다   실제로 써넣고 다시 읽어 맞춘다
 *   CDP_ROOT=http://127.0.0.1:9222 (중부매일 계정 크롬)
 */
import fs from 'node:fs';
import path from 'node:path';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';

export const 조직 = '953d4e54-f96e-4d6d-b33e-33311fbd09ad';
export const 대상 = [['09', 'trig_01GeyrdjqmGjtu3cCt6ynZHm'], ['11', 'trig_01UW2RtJac77hBVz1tkgCQxN']];
export const 표시 = '[전날경기-일정표칸 2026-12-04]';
export const 칸 = [
  '## 🔴🔴🔴 ' + 표시 + ' 전날 경기는 «일정표»로 먼저 확인한다 — 이 칸이 아래 모든 것보다 먼저다',
  '',
  '사장님 2026-12-04 — 「여자배구는 어제 안 했어?」 「우리 기사 안썼던 것 같은데...뭐하냐?」',
  '12월 4일 09시 회차가 12월 3일 여자배구 GS칼텍스-IBK기업은행(3-2) 경기를 찾지도 않고',
  '「직전 경기 기사를 이미 보냈다」며 건너뛰었다. 같은 날 KBL 경기는 지난 시즌 기사와 섞인다며 확정하지 못했다.',
  '',
  '1. 쓰기 전에 네이버 스포츠 일정(또는 KOVO·KBL·KBO 공식 일정)에서 «어제 날짜»에 열린',
  '   여자배구(V리그 여자부)·남자프로농구(KBL)·프로야구(시즌 중일 때) 경기를 모두 적는다.',
  '2. 어제 여자배구 경기가 있었으면 그 경기 기사를 반드시 쓴다(여자배구가 먼저다).',
  '3. 이미 보낸 기사는 «같은 경기»일 때만 중복이다. 같은 팀의 다른 날 경기, 다른 두 팀의 경기는 중복이 아니다.',
  '4. 날짜는 기사 주소의 날짜(예: /2026/12/03/, 20261203), 「2026-2027 시즌」 문구, 송고 시각으로 가른다.',
  '   지난 시즌 기사와 섞여 나오면 이 셋으로 걸러 확정한다. 「섞여서 확정하지 못했다」로 회차를 비우지 않는다.',
  '5. 일정표에서 확인한 어제 경기 목록과 쓴 기사·안 쓴 이유를 답 맨 끝 「회차 결과」에 적는다.',
  '6. 남자배구·여자농구는 쓰지 않는다(사장님 2026-11-29). K리그는 승강·강등 확정·우승 확정 등 중요 경기만이다.',
  '',
  '---',
  '',
].join('\n');

const 적는다 = process.argv.includes('--적는다');
const 되돌릴방 = path.join('archive', 'raw', 'jbnews-sports-prompt', new Date().toLocaleDateString('sv-SE'));
fs.mkdirSync(되돌릴방, { recursive: true });
const 쉰다 = (ms) => new Promise((r) => setTimeout(r, ms));

await 새탭에서('https://claude.ai/scheduled-task/' + 대상[0][1], async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await 쉰다(4000);
  for (const [시, trig] of 대상) {
    const 받은 = JSON.parse(String(await 재기(c, '(async () => { const r = await fetch("/api/organizations/' + 조직 + '/cowork/scheduled_tasks/' + trig + '", { headers: { accept: "application/json" } }); return JSON.stringify({ s: r.status, t: await r.text() }); })()', 60000)));
    if (받은.s !== 200) { console.log('🔴 ' + 시 + '시 — 못 읽었다 ' + 받은.s); continue; }
    fs.writeFileSync(path.join(되돌릴방, 시 + '시-일정표칸전.json'), 받은.t, 'utf8');
    const 트 = JSON.parse(받은.t).trigger;
    const 옛 = 트.derived_state?.prompt || '';
    console.log('■ ' + 시 + '시 「' + 트.name + '」 켜짐=' + 트.enabled + ' · 지시문 ' + 옛.length + '자');
    if (옛.includes(표시)) { console.log('⬜ ' + 시 + '시 — 이미 들어 있다'); continue; }
    const 새 = 칸 + 옛;
    if (!적는다) { console.log('🟡 ' + 시 + '시 — 넣을 것이 있다 (' + 옛.length + ' → ' + 새.length + '자). --적는다'); continue; }
    const 답 = JSON.parse(String(await 재기(c, '(async () => { const r = await fetch("/api/organizations/' + 조직 + '/cowork/scheduled_tasks/' + trig + '", { method: "PATCH", headers: { accept: "application/json", "content-type": "application/json" }, body: JSON.stringify({ prompt: ' + JSON.stringify(새) + ' }) }); return JSON.stringify({ s: r.status, t: (await r.text()).slice(0, 200) }); })()', 60000)));
    if (답.s !== 200) { console.log('🔴 ' + 시 + '시 — 못 썼다 ' + 답.s + ' ' + 답.t); continue; }
    const 다시 = JSON.parse(JSON.parse(String(await 재기(c, '(async () => { const r = await fetch("/api/organizations/' + 조직 + '/cowork/scheduled_tasks/' + trig + '", { headers: { accept: "application/json" } }); return JSON.stringify(await r.text()); })()', 60000)))).trigger;
    const 세자리 = [다시.derived_state?.prompt, 다시.session_request?.events?.[1]?.payload?.internal_anthropic_catchall?.message?.content, 다시.job_config?.ccr?.events?.[1]?.data?.message?.content];
    const 같다 = 세자리.every((s) => String(s || '') === 새);
    console.log((같다 ? '✅ ' : '🔴 ') + 시 + '시 — ' + (같다 ? '들어갔다(세 곳 글자 그대로 같다)' : '다시 읽은 글이 다르다 ' + 세자리.map((s) => String(s || '').length).join('/')) + ' · 켜짐=' + 다시.enabled);
  }
});
