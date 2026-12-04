#!/usr/bin/env node
/**
 * set-jbnews-원고받는곳-사장님칸.mjs — 중부매일 계정의 모든 예약 작업(스포츠·날씨·로또) 지시문 맨 앞에
 * 「다 쓴 원고는 사장님(parkintaek2@gmail.com)과 admin 두 곳에 보낸다」 칸을 넣는다. 두 번 돌려도 안전하다.
 *
 * 🔴 사장님 2026-12-04 — 「중부매일계정에 기사 다 쓰면 나한테 메일 보내라고 해.
 *    내가 그럼 너한테 말하면 그때 cms에 올려」
 *   ⇒ 2026-11-29 「중부매일계정이 자꾸 이메일 보낸다」로 막았던 «사장님께 원고 보내기»를 원고에 한해 다시 연다.
 *     진행 보고·실패 알림·질문은 여전히 사장님께 보내지 않는다. 네이버 주소로는 보내지 않는다.
 *   ⇒ 5번은 원고가 와도 스스로 CMS에 올리지 않는다. 사장님이 말씀하시면 그때 올린다.
 *
 *   node scripts/set-jbnews-원고받는곳-사장님칸.mjs            무엇이 바뀌는지만 본다
 *   node scripts/set-jbnews-원고받는곳-사장님칸.mjs --적는다   써넣고 다시 읽어 맞춘다
 *   CDP_ROOT=http://127.0.0.1:9222 (중부매일 계정 크롬)
 */
import fs from 'node:fs';
import path from 'node:path';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';

const 조직 = '953d4e54-f96e-4d6d-b33e-33311fbd09ad';
export const 표시 = '[원고받는곳-사장님칸 2026-12-04]';
export const 칸 = [
  '## 🔴🔴🔴 ' + 표시 + ' 다 쓴 원고는 사장님께도 메일로 보낸다 — 이 칸이 아래 모든 것보다 먼저다',
  '',
  '사장님 2026-12-04 — 「중부매일계정에 기사 다 쓰면 나한테 메일 보내라고 해. 내가 그럼 너한테 말하면 그때 cms에 올려」',
  '',
  '- 데스킹까지 마친 최종 원고는 Gmail로 parkintaek2@gmail.com(사장님)과 admin@klifedesign.net 두 곳에 한 통으로 보낸다(받는 사람 두 명).',
  '- 메일 제목 맨 앞은 [중부매일 원고] 그대로다. 기사 한 건에 메일 한 통이다.',
  '- 원고만 보낸다. 진행 보고·실패 알림·「쓸 기사 없음」·질문은 사장님께 보내지 않는다.',
  '- 네이버 주소(parkintaek@naver.com)로는 보내지 않는다.',
  '- 아래 본문의 「사장님 주소로는 어떤 메일도 보내지 않는다」「admin@klifedesign.net 한 곳에만」은 «원고»에 한해 이 칸이 이긴다.',
  '',
  '---',
  '',
].join('\n');

const 적는다 = process.argv.includes('--적는다');
const 되돌릴방 = path.join('archive', 'raw', 'jbnews-sports-prompt', new Date().toLocaleDateString('sv-SE'));
fs.mkdirSync(되돌릴방, { recursive: true });
const 쉰다 = (ms) => new Promise((r) => setTimeout(r, ms));
const 가져온다 = (trig) => '(async () => { const r = await fetch("/api/organizations/' + 조직 + '/cowork/scheduled_tasks/' + trig + '", { headers: { accept: "application/json" } }); return JSON.stringify({ s: r.status, t: await r.text() }); })()';

await 새탭에서('https://claude.ai/scheduled-task/trig_01GeyrdjqmGjtu3cCt6ynZHm', async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await 쉰다(4000);
  const 목록 = JSON.parse(String(await 재기(c, '(async () => { const r = await fetch("/api/organizations/' + 조직 + '/cowork/scheduled_tasks", { headers: { accept: "application/json" } }); const j = await r.json(); const a = Array.isArray(j) ? j : (j.data || j.scheduled_tasks || j.items || []); return JSON.stringify(a.map((t) => ({ id: t.id || t.uuid, 이름: t.name || "" }))); })()', 60000)));
  const 대상 = 목록.filter((t) => /^(스포츠|날씨|로또)/.test(t.이름));
  console.log('■ 대상 ' + 대상.length + '개 — ' + 대상.map((t) => t.이름.slice(0, 12)).join(' · '));
  for (const { id: trig, 이름 } of 대상) {
    const 받은 = JSON.parse(String(await 재기(c, 가져온다(trig), 60000)));
    if (받은.s !== 200) { console.log('🔴 ' + 이름 + ' — 못 읽었다 ' + 받은.s); continue; }
    fs.writeFileSync(path.join(되돌릴방, trig + '-받는곳칸전.json'), 받은.t, 'utf8');
    const 옛 = JSON.parse(받은.t).trigger.derived_state?.prompt || '';
    if (옛.includes(표시)) { console.log('⬜ ' + 이름 + ' — 이미 들어 있다'); continue; }
    const 새 = 칸 + 옛;
    if (!적는다) { console.log('🟡 ' + 이름 + ' — 넣을 것이 있다. --적는다'); continue; }
    const 답 = JSON.parse(String(await 재기(c, '(async () => { const r = await fetch("/api/organizations/' + 조직 + '/cowork/scheduled_tasks/' + trig + '", { method: "PATCH", headers: { accept: "application/json", "content-type": "application/json" }, body: JSON.stringify({ prompt: ' + JSON.stringify(새) + ' }) }); return JSON.stringify({ s: r.status, t: (await r.text()).slice(0, 200) }); })()', 60000)));
    if (답.s !== 200) { console.log('🔴 ' + 이름 + ' — 못 썼다 ' + 답.s + ' ' + 답.t); continue; }
    const 다시 = JSON.parse(JSON.parse(String(await 재기(c, 가져온다(trig), 60000))).t).trigger;
    const 세자리 = [다시.derived_state?.prompt, 다시.session_request?.events?.[1]?.payload?.internal_anthropic_catchall?.message?.content, 다시.job_config?.ccr?.events?.[1]?.data?.message?.content];
    const 같다 = 세자리.every((s) => String(s || '') === 새);
    console.log((같다 ? '✅ ' : '🔴 ') + 이름 + ' — ' + (같다 ? '들어갔다' : '다시 읽은 글이 다르다') + ' · 켜짐=' + 다시.enabled);
  }
});
